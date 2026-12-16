#!/usr/bin/env python3
"""Read-only, private Linux host statistics. No external Python dependencies."""
import os
import time
import json
import hmac
from pathlib import Path
from urllib.parse import urlsplit
import photos
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ORIGIN = "https://nenes92.github.io"
TOKEN = os.environ.get("MY_NAS_TOKEN", "")
MOUNT = "/mnt/myhome"


def cpu_times():
    v = [int(x) for x in Path("/proc/stat").read_text().splitlines()[0].split()[1:9]]
    return sum(v), v[3] + v[4]


def temp():
    values = []
    for label in Path("/sys/class/hwmon").glob("hwmon*/temp*_label"):
        try:
            if label.read_text().startswith("Package id "):
                values.append(int(label.with_name(label.name.replace("_label", "_input")).read_text()) / 1000)
        except (OSError, ValueError):
            pass
    return max(values) if values else None


def collect():
    total_a, idle_a = cpu_times()
    time.sleep(.25)
    total_b, idle_b = cpu_times()
    cpu = round(100 * (1 - (idle_b - idle_a) / (total_b - total_a)), 1) if total_b > total_a else None
    ram = {line.split(":")[0]: int(line.split()[1]) * 1024 for line in Path("/proc/meminfo").read_text().splitlines() if line.startswith(("MemTotal:", "MemAvailable:"))}
    disk = None
    if os.path.ismount(MOUNT):
        d = os.statvfs(MOUNT)
        disk = {"total": d.f_blocks * d.f_frsize, "available": d.f_bavail * d.f_frsize, "used": (d.f_blocks - d.f_bfree) * d.f_frsize}
    return {"version": 1, "sampledAt": int(time.time()), "cpu": cpu, "temperature": temp(),
            "ram": {"total": ram["MemTotal"], "used": ram["MemTotal"] - ram["MemAvailable"]},
            "disk": disk, "uptime": int(float(Path("/proc/uptime").read_text().split()[0])),
            "load": list(os.getloadavg())}


class Handler(BaseHTTPRequestHandler):
    def send_json(self, status, payload):
        self.send_bytes(status, json.dumps(payload).encode(), "application/json")

    def send_bytes(self, status, data, content_type):
        self.send_response(status)
        if self.headers.get("Origin") == ORIGIN:
            self.send_header("Access-Control-Allow-Origin", ORIGIN)
            self.send_header("Vary", "Origin")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Type", content_type)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if data:
            self.wfile.write(data)

    def do_OPTIONS(self):
        if urlsplit(self.path).path not in ("/metrics", "/photos/list", "/photos/thumb", "/photos/image") or self.headers.get("Origin") != ORIGIN:
            self.send_json(403, {})
            return
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", ORIGIN)
        self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Authorization")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()

    def do_GET(self):
        if urlsplit(self.path).path not in ("/metrics", "/photos/list", "/photos/thumb", "/photos/image"):
            self.send_json(404, {})
        elif self.headers.get("Origin") not in (None, ORIGIN):
            self.send_json(403, {})
        elif not hmac.compare_digest(self.headers.get("Authorization", "").encode(), ("Bearer " + TOKEN).encode()):
            self.send_json(401, {})
        elif urlsplit(self.path).path.startswith("/photos/"):
            photos.handle(self, MOUNT)
        else:
            try:
                self.send_json(200, collect())
            except (OSError, ValueError, KeyError):
                self.send_json(503, {"error": "metrics_unavailable"})

    def log_message(self, fmt, *args):
        pass


if __name__ == "__main__":
    if len(TOKEN) < 32 or not TOKEN.isascii():
        raise SystemExit("Set a random MY_NAS_TOKEN (at least 32 ASCII characters).")
    ThreadingHTTPServer(("127.0.0.1", 8765), Handler).serve_forever()

