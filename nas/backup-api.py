#!/usr/bin/env python3
"""Private backup collector with two-file rotation. Expose via Tailscale Serve, never Funnel."""
import datetime, hashlib, hmac, json, os, re, secrets, shutil, tempfile, threading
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

CURRENT="Backup attuale.json"
PREVIOUS="Backup precedente.json"
POLICY="rolling-v2"

def regular(path):
    if path.is_symlink() or (path.exists() and not path.is_file()): raise ValueError("File di backup non valido")
    return path.exists()

def load_backup(app,path):
    if not regular(path) or not 0<path.stat().st_size<=MAX: raise ValueError("Copia non valida")
    with path.open(encoding="utf-8") as file: value=json.load(file)
    if not valid(app,value): raise ValueError("Formato non valido")
    return value

def clean_generated(x):
    y={k:v for k,v in x.items() if k not in ("createdAt",)}
    if y.get("format")=="amara-diary":
        y["profile"]={k:v for k,v in y["profile"].items() if k!="lastBackupAt"}
    return y

def footprint(app,x):
    """Only detect omissions, never blindly merge or delete user records."""
    found=set()
    def rows(kind,items):
        for i,row in enumerate(items):
            if not isinstance(row,dict): continue
            ident=str(row.get("id",i));found.add((kind,ident))
            if row.get("photo"): found.add((kind,ident,"photo"))
            for j,item in enumerate(row.get("undatedPhotos") or []):
                if item: found.add((kind,ident,"undated",str(j)))
            for j,item in enumerate(row.get("media") or []):
                if isinstance(item,dict) and item.get("blob"):
                    found.add((kind,ident,"media",str(item.get("id",j))))
    if app=="amara":
        rows("events",x["events"]);rows("plans",x["plans"])
        if x["profile"].get("photo"): found.add(("profile","photo"))
    elif app=="my-plants":
        rows("plants",x["plants"]);rows("events",x["events"])
    elif app=="smart-home":
        rows("rooms",x["inventory"]["rooms"]);rows("devices",x["inventory"]["devices"])
        if x.get("haVault"): found.add(("haVault",))
    else: rows("entries",x["entries"])
    return found

def version(path):
    if not regular(path): return "none"
    st=path.stat()
    return hashlib.sha256(f"{st.st_ino}:{st.st_size}:{st.st_mtime_ns}:{st.st_ctime_ns}".encode()).hexdigest()

def sync_dir(folder):
    fd=os.open(folder,os.O_RDONLY|os.O_DIRECTORY)
    try: os.fsync(fd)
    finally: os.close(fd)

def copy_replace(source,dest):
    regular(dest)
    tmp=dest.parent/(".in-corso-"+secrets.token_hex(12))
    try:
        with source.open("rb") as src, tmp.open("xb") as dst:
            shutil.copyfileobj(src,dst,1024*1024)
            dst.flush();os.fsync(dst.fileno())
        os.replace(tmp,dest)
    finally:
        if tmp.exists(): tmp.unlink()

def rotate(folder,tmp):
    current=folder/CURRENT;previous=folder/PREVIOUS
    if regular(current):
        copy_replace(current,previous)
        sync_dir(folder)
    os.replace(tmp,current)
    sync_dir(folder)

def migrate_legacy():
    """Seed visible files once, keep every old immutable copy in an initial archive."""
    for app,(name,_) in APPS.items():
        folder=safe_dir(ROOT,name)
        sources=[p for p in folder.iterdir() if re.fullmatch(r"[a-f0-9]{32}",p.name) and p.is_dir() and not p.is_symlink()]
        if not sources: continue
        candidates=[]
        for source in sources:
            for path in source.glob("*.json"):
                try:
                    value=load_backup(app,path)
                    candidates.append((len(footprint(app,value)),path.stat().st_mtime_ns,path))
                except (ValueError,OSError,UnicodeError): continue
        candidates.sort(reverse=True)
        if not regular(folder/CURRENT) and candidates:
            copy_replace(candidates[0][2],folder/CURRENT)
        if not regular(folder/PREVIOUS) and len(candidates)>1:
            copy_replace(candidates[1][2],folder/PREVIOUS)
        # Keep every original intact, even malformed files. Moving stays on the same NAS filesystem.
        archive=safe_dir(ROOT,"Archivio iniziale",name)
        for source in sources:
            target=archive/source.name
            if target.exists() or target.is_symlink(): target=archive/(source.name+"-"+secrets.token_hex(4))
            source.rename(target)
        sync_dir(folder);sync_dir(archive)

class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args): pass
    def reply(self, status, value):
        body = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(status)
        origin = self.headers.get("Origin")
        if origin in (GITHUB, BUDGET):
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type, X-Backup-App, X-Backup-Source, X-Backup-Policy, X-Backup-Version, X-Backup-Confirm")
            if self.headers.get("Access-Control-Request-Private-Network") == "true":
                self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers(); self.wfile.write(body)
    def do_OPTIONS(self):
        self.reply(200 if self.headers.get("Origin") in (GITHUB, BUDGET) else 403, {})
    def authorized(self):
        app=self.headers.get("X-Backup-App","")
        if app not in APPS or self.headers.get("Origin") != APPS[app][1]:
            self.reply(403,{"error":"Origine non consentita"});return None
        actual=self.headers.get("Authorization","")
        if len(TOKEN)<32 or not hmac.compare_digest(actual.encode(),("Bearer "+TOKEN).encode()):
            self.reply(401,{"error":"Chiave backup non valida"});return None
        return app
    def do_GET(self):
        route=urlsplit(self.path).path
        if route in ("/health","/myhome-backups/health"):return self.reply(200,{"ok":True,"policy":POLICY})
        if route not in ("/status","/myhome-backups/status"):return self.reply(404,{"error":"Non trovato"})
        app=self.authorized()
        if not app:return
        try:
            folder=safe_dir(ROOT,APPS[app][0]);current=folder/CURRENT
            with LOCK:
                v=version(current)
                at=datetime.datetime.fromtimestamp(current.stat().st_mtime,ZoneInfo("Europe/Rome")).isoformat() if v!="none" else None
            self.reply(200,{"ok":True,"policy":POLICY,"version":v,"at":at})
        except (OSError,ValueError):self.reply(507,{"error":"Archivio NAS non disponibile"})
    def do_POST(self):
        if urlsplit(self.path).path not in ("/backup","/myhome-backups/backup"):
            return self.reply(404,{"error":"Non trovato"})
        app=self.authorized()
        if not app:return
        if self.headers.get("X-Backup-Policy")!=POLICY:
            return self.reply(409,{"error":"Aggiorna l’app per il backup condiviso"})
        source=self.headers.get("X-Backup-Source","")
        if not re.fullmatch(r"[a-f0-9]{32}",source):
            return self.reply(400,{"error":"Identificatore non valido"})
        expected=self.headers.get("X-Backup-Version","")
        if not re.fullmatch(r"(none|[a-f0-9]{64})",expected):
            return self.reply(400,{"error":"Versione backup mancante"})
        try:size=int(self.headers.get("Content-Length","0"))
        except ValueError:size=0
        if not 0<size<=MAX:return self.reply(413,{"error":"Backup troppo grande (massimo 256 MiB)"})
        if not LOCK.acquire(blocking=False):return self.reply(429,{"error":"Altro backup in corso: riprova"})
        tmp=None
        try:
            self.connection.settimeout(120)
            folder=safe_dir(ROOT,APPS[app][0]);current=folder/CURRENT
            if version(current)!=expected:
                return self.reply(409,{"error":"Backup aggiornato da un altro dispositivo: riprova"})
            fd,tmp=tempfile.mkstemp(prefix=".in-corso-",dir=folder)
            with os.fdopen(fd,"wb") as file:
                remain=size
                while remain:
                    b=self.rfile.read(min(remain,1024*1024))
                    if not b:raise ValueError("Trasferimento interrotto")
                    file.write(b);remain-=len(b)
                file.flush();os.fsync(file.fileno())
            candidate=load_backup(app,Path(tmp))
            if regular(current):
                previous_data=load_backup(app,current)
                if app=="smart-home" and candidate.get("uid")!=previous_data.get("uid"):
                    return self.reply(409,{"error":"Il backup appartiene a un altro account"})
                missing=footprint(app,previous_data)-footprint(app,candidate)
                if missing and self.headers.get("X-Backup-Confirm")!="yes":
                    return self.reply(409,{"error":"La nuova copia contiene meno dati o allegati. Verifica prima la sincronizzazione; il backup valido non è stato sostituito.","confirm":True})
                if clean_generated(previous_data)==clean_generated(candidate):
                    at=datetime.datetime.now(ZoneInfo("Europe/Rome")).isoformat()
                    return self.reply(200,{"ok":True,"at":at,"bytes":size,"file":CURRENT,"unchanged":True})
            if version(current)!=expected:
                return self.reply(409,{"error":"Backup aggiornato durante il trasferimento: riprova"})
            rotate(folder,Path(tmp))
            at=datetime.datetime.now(ZoneInfo("Europe/Rome")).isoformat()
            self.reply(201,{"ok":True,"at":at,"bytes":size,"file":CURRENT})
        except (ValueError,UnicodeError,TypeError):
            self.reply(400,{"error":"Backup incompleto o formato non valido; nessuna copia precedente alterata"})
        except (OSError,MemoryError):
            self.reply(507,{"error":"Salvataggio non riuscito; controlla le copie sul NAS"})
        finally:
            if tmp:
                try:os.unlink(tmp)
                except OSError:pass
            LOCK.release()

if __name__ == "__main__":
    if len(TOKEN)<32 or not TOKEN.isascii() or not ROOT.is_dir() or ROOT.is_symlink():
        raise SystemExit("Configurare token e cartella NAS")
    migrate_legacy()
    ThreadingHTTPServer(("127.0.0.1", 18767), Handler).serve_forever()
