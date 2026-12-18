#!/usr/bin/env python3
"""Private write-only backup collector. Expose via Tailscale Serve, never Funnel."""
import datetime, hmac, json, os, re, secrets, tempfile, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from zoneinfo import ZoneInfo
from urllib.parse import urlsplit

ROOT = Path(os.environ.get("MY_BACKUP_ROOT", "/mnt/myhome/Archivio/Backup app"))
TOKEN = os.environ.get("MY_BACKUP_TOKEN", "")
GITHUB = "https://nenes92.github.io"
BUDGET = "https://budgeting-mobile-longheu.cheerfulaccordion.chatgpt.site"
APPS = {"amara": ("Vita di Amara", GITHUB), "my-plants": ("My Plants", GITHUB),
        "smart-home": ("Smart Home", GITHUB), "budgeting": ("Budgeting", BUDGET)}
MAX = 256 * 1024 * 1024
LOCK = threading.BoundedSemaphore(1)

def valid(app, x):
    if not isinstance(x, dict): return False
    if app == "amara":
        return x.get("format") == "amara-diary" and x.get("version") == 1 and isinstance(x.get("profile"), dict) and all(isinstance(x.get(k), list) for k in ("events", "plans"))
    if app == "my-plants":
        return x.get("format") == "my-plants" and x.get("version") == 2 and isinstance(x.get("settings"), dict) and all(isinstance(x.get(k), list) for k in ("plants", "events"))
    if app == "smart-home":
        inv = x.get("inventory")
        return x.get("format") == "my-home-smart-backup" and x.get("version") == 1 and isinstance(inv, dict) and all(isinstance(inv.get(k), list) for k in ("rooms", "devices"))
    return isinstance(x.get("profile"), dict) and isinstance(x.get("entries"), list) and isinstance(x.get("version"), int)

def safe_dir(root, *parts):
    p = root
    if p.is_symlink() or not p.is_dir(): raise ValueError("Archivio non disponibile")
    for part in parts:
        p = p / part
        try: p.mkdir(mode=0o700)
        except FileExistsError: pass
        if p.is_symlink() or not p.is_dir(): raise ValueError("Cartella non valida")
    return p

class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args): pass
    def reply(self, status, value):
        body = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(status)
        origin = self.headers.get("Origin")
        if origin in (GITHUB, BUDGET):
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type, X-Backup-App, X-Backup-Source")
            if self.headers.get("Access-Control-Request-Private-Network") == "true":
                self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers(); self.wfile.write(body)
    def do_OPTIONS(self):
        self.reply(200 if self.headers.get("Origin") in (GITHUB, BUDGET) else 403, {})
    def do_GET(self):
        if urlsplit(self.path).path in ("/health", "/myhome-backups/health"):
            self.reply(200, {"ok": True})
        else: self.reply(404, {"error":"Non trovato"})
    def do_POST(self):
        if urlsplit(self.path).path not in ("/backup", "/myhome-backups/backup"):
            return self.reply(404, {"error":"Non trovato"})
        app, source = self.headers.get("X-Backup-App", ""), self.headers.get("X-Backup-Source", "")
        if app not in APPS or self.headers.get("Origin") != APPS[app][1]:
            return self.reply(403, {"error":"Origine non consentita"})
        actual = self.headers.get("Authorization", "")
        if len(TOKEN) < 32 or not hmac.compare_digest(actual.encode(), ("Bearer "+TOKEN).encode()):
            return self.reply(401, {"error":"Chiave backup non valida"})
        if not re.fullmatch(r"[a-f0-9]{32}", source):
            return self.reply(400, {"error":"Identificatore non valido"})
        try: size = int(self.headers.get("Content-Length", "0"))
        except ValueError: size = 0
        if not 0 < size <= MAX:
            return self.reply(413, {"error":"Backup troppo grande (massimo 256 MiB)"})
        if not LOCK.acquire(blocking=False):
            return self.reply(429, {"error":"Altro backup in corso: riprova"})
        tmp = None
        try:
            self.connection.settimeout(120)
            folder = safe_dir(ROOT, APPS[app][0], source)
            fd, tmp = tempfile.mkstemp(prefix=".in-corso-", dir=folder)
            with os.fdopen(fd, "wb") as file:
                remain = size
                while remain:
                    b = self.rfile.read(min(remain, 1024*1024))
                    if not b: raise ValueError("Trasferimento interrotto")
                    file.write(b); remain -= len(b)
                file.flush(); os.fsync(file.fileno())
            with open(tmp, "r", encoding="utf-8") as file:
                if not valid(app, json.load(file)): raise ValueError("Formato non valido")
            at = datetime.datetime.now(ZoneInfo("Europe/Rome"))
            name = at.strftime("%Y-%m-%d_%H-%M-%S")+"_"+secrets.token_hex(4)+".json"
            dest = folder / name
            os.link(tmp, dest)
            dirfd = os.open(folder, os.O_RDONLY | os.O_DIRECTORY)
            try: os.fsync(dirfd)
            finally: os.close(dirfd)
            self.reply(201, {"ok":True, "at":at.isoformat(), "bytes":size, "file":name})
        except (ValueError, UnicodeError, json.JSONDecodeError):
            self.reply(400, {"error":"Backup incompleto o formato non valido; nessuna copia precedente alterata"})
        except (OSError, MemoryError):
            self.reply(507, {"error":"Salvataggio non riuscito; nessuna copia precedente alterata"})
        finally:
            if tmp:
                try: os.unlink(tmp)
                except OSError: pass
            LOCK.release()

if __name__ == "__main__":
    if len(TOKEN)<32 or not TOKEN.isascii() or not ROOT.is_dir() or ROOT.is_symlink():
        raise SystemExit("Configurare token e cartella NAS")
    ThreadingHTTPServer(("127.0.0.1", 18767), Handler).serve_forever()
