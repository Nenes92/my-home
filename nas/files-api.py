"""Private NAS file API. Run only inside the dedicated disk-mounted container."""
import itertools, os, re, json, hmac, ctypes, errno, secrets, time, threading, shutil, stat, mimetypes, subprocess, tempfile
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs, quote

ROOT = Path(os.environ.get("MY_FILES_ROOT", "/disk")).resolve()
TOKEN = os.environ.get("MY_FILES_TOKEN", "")
ORIGIN = "https://nenes92.github.io"
LOCK = threading.RLock()
TICKETS = {}
TRASH = "Cestino"
MEDIA_JOB = threading.BoundedSemaphore(1)
RAW = {".raw",".dng",".cr2",".cr3",".crw",".nef",".nrw",".arw",".srf",".sr2",".raf",".rw2",".orf",".pef",".rwl",".3fr",".erf",".kdc",".dcr",".mrw",".mos",".iiq",".x3f"}
MAX_TEXT = 2 * 1024 * 1024
MEDIA = {".jpg":"image/jpeg",".jpeg":"image/jpeg",".png":"image/png",".gif":"image/gif",".webp":"image/webp",".avif":"image/avif",".mp3":"audio/mpeg",".m4a":"audio/mp4",".aac":"audio/aac",".wav":"audio/wav",".ogg":"audio/ogg",".flac":"audio/flac",".mp4":"video/mp4",".webm":"video/webm",".mov":"video/quicktime"}
MEDIA.update({".m4v":"video/mp4",".mkv":"video/x-matroska",".avi":"video/x-msvideo",".mpeg":"video/mpeg",".mpg":"video/mpeg",".mpe":"video/mpeg",".3gp":"video/3gpp",".mts":"video/mp2t",".m2ts":"video/mp2t",".ts":"video/mp2t",".wmv":"video/x-ms-wmv",".ogv":"video/ogg",".asf":"video/x-ms-asf",".flv":"video/x-flv"})
TEXT = {".txt",".md",".csv",".json",".log",".xml",".yaml",".yml",".ini",".srt"}
class Error(Exception):
    def __init__(self, msg, code=400): self.msg,self.code=msg,code
def name(s):
    if not isinstance(s,str) or not s or s in (".","..") or "/" in s or "\\" in s or any(ord(c)<32 for c in s) or len(s.encode())>255 or s.startswith(".myhome-"):
        raise Error("Nome non valido")
    return s
def path(s="", missing=False):
    if not isinstance(s,str) or len(s)>4096: raise Error("Percorso non valido")
    p=ROOT
    for part in s.split("/") if s else []:
        p=p/name(part)
        if p.is_symlink(): raise Error("Collegamento simbolico non supportato",403)
        if p.exists() and not (p.is_dir() or p.is_file()): raise Error("Tipo di file non supportato",403)
    if not missing and not p.exists(): raise Error("File non trovato",404)
    return p
def rel(p): return str(p.relative_to(ROOT)) if p!=ROOT else ""
def directory(s):
    p=path(s)
    if not p.is_dir(): raise Error("Cartella non valida")
    return p
def newdest(parent,n):
    p=directory(parent)/name(n)
    if p.exists() or p.is_symlink(): raise Error("Esiste già un elemento con quel nome",409)
    return p
def kind(p):
    e=p.suffix.lower()
    return "folder" if p.is_dir() else "pdf" if e==".pdf" else "raw" if e in RAW else MEDIA[e].split("/")[0] if e in MEDIA else "text" if e in TEXT else "file"
def technical(p): return p.name.startswith((".myhome-", "._")) or p.name == ".DS_Store"
def listdir(s):
    p=directory(s); out=[]
    for f in p.iterdir():
        try:
            if f.is_symlink() or technical(f): continue
            st=f.stat()
            if not (stat.S_ISDIR(st.st_mode) or stat.S_ISREG(st.st_mode)): continue
            out.append(dict(name=f.name,path=rel(f),kind=kind(f),size=st.st_size,modified=int(st.st_mtime)))
        except OSError: continue
    return sorted(out,key=lambda a:(a["kind"]!="folder",a["name"].casefold()))
def file(s):
    p=path(s)
    if not p.is_file(): raise Error("Non è un file")
    return p
def openfile(p):
    fd=os.open(p,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
    if not stat.S_ISREG(os.fstat(fd).st_mode): os.close(fd); raise Error("File non valido")
    return os.fdopen(fd,"rb")
def pdf(p, page=None):
    with openfile(p) as f:
        fd=f.fileno(); target=f"/proc/self/fd/{fd}"
        if page is None:
            out=subprocess.run(["pdfinfo",target],pass_fds=(fd,),capture_output=True,timeout=20,check=True)
            match=re.search(rb"^Pages:\s+(\d+)",out.stdout,re.M)
            if not match: raise Error("PDF non leggibile")
            return int(match.group(1))
        if not 1<=page<=100000: raise Error("Pagina non valida")
        out=subprocess.run(["pdftoppm","-f",str(page),"-l",str(page),"-scale-to","1700","-jpeg","-singlefile",target],pass_fds=(fd,),capture_output=True,timeout=35,check=True)
        if not out.stdout.startswith(b"\xff\xd8"): raise Error("Pagina non disponibile")
        return out.stdout
def rename_new(src,dst):
    libc=ctypes.CDLL(None,use_errno=True)
    if libc.renameat2(-100,os.fsencode(src),-100,os.fsencode(dst),1)!=0:
        code=ctypes.get_errno()
        if code==errno.EEXIST: raise Error("Esiste già un elemento con quel nome",409)
        raise OSError(code,os.strerror(code))
def copy_new(src,dst):
    fd,tmp=tempfile.mkstemp(prefix=".myhome-",dir=dst.parent)
    try:
        with os.fdopen(fd,"wb") as target, openfile(src) as source:
            shutil.copyfileobj(source,target,1024*1024)
        os.chmod(tmp,0o644); os.link(tmp,dst)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)
def raw_preview(p):
    if p.suffix.lower() not in RAW: raise Error("Non è una foto RAW")
    if not MEDIA_JOB.acquire(blocking=False): raise Error("Anteprima in elaborazione: riprova tra poco",429)
    try:
        with openfile(p) as f:
            if os.fstat(f.fileno()).st_size>512*1024**2: raise Error("RAW troppo grande per l’anteprima")
            fd=f.fileno();target=f"/proc/self/fd/{fd}"
            for tag in ("JpgFromRaw","PreviewImage","OtherImage"):
                out=subprocess.run(["exiftool","-b","-"+tag,target],pass_fds=(fd,),capture_output=True,timeout=15)
                if out.stdout.startswith(b"\xff\xd8") and len(out.stdout)<40*1024**2: return out.stdout
            # Decode half-size using LibRaw only when no embedded JPEG is available.
            out=subprocess.run(["dcraw_emu","-h","-w","-Z","-",target],pass_fds=(fd,),capture_output=True,timeout=40,env={**os.environ,"OMP_NUM_THREADS":"2"})
            if out.returncode or not out.stdout.startswith(b"P6"): raise Error("Anteprima RAW non disponibile per questo modello")
            jpg=subprocess.run(["ffmpeg","-v","error","-threads","2","-f","image2pipe","-i","pipe:0","-frames:v","1","-vf","scale=2048:2048:force_original_aspect_ratio=decrease","-c:v","mjpeg","-q:v","3","-f","image2pipe","pipe:1"],input=out.stdout,capture_output=True,timeout=30)
            if jpg.returncode or not jpg.stdout.startswith(b"\xff\xd8"): raise Error("Anteprima RAW non disponibile")
            return jpg.stdout
    finally: MEDIA_JOB.release()
COVER_JOB = threading.BoundedSemaphore(1)
def cover_candidates(root):
    queue=[(root,0)]; budget=240
    while queue and budget>0:
        parent, depth=queue.pop(0)
        try:
            with os.scandir(parent) as entries:
                children=list(itertools.islice(entries,min(budget,120)))
            budget-=len(children)
            for e in sorted(children,key=lambda e:e.name.casefold()):
                if technical(Path(e.name)) or e.is_symlink(): continue
                p=Path(e.path)
                if e.is_file(follow_symlinks=False) and p.suffix.lower() in {".jpg",".jpeg",".png",".webp",".gif",".avif"}: yield p
                elif depth<2 and e.is_dir(follow_symlinks=False) and p.name!=TRASH: queue.append((p,depth+1))
        except OSError: continue
def folder_cover(s, preferred=None):
    root=directory(s)
    candidates=[]
    if preferred:
        try:
            p=file(preferred)
            if root in p.parents and not technical(p) and kind(p) in ("image","raw"): candidates.append(p)
        except Error: pass
    if not COVER_JOB.acquire(timeout=3): raise Error("Copertina in elaborazione",429)
    try:
        for p in itertools.islice(itertools.chain(candidates,cover_candidates(root)),5):
            try:
                p=file(rel(p))
                with openfile(p) as f:
                    if os.fstat(f.fileno()).st_size>100*1024**2: continue
                    fd=f.fileno()
                    args=["ffmpeg","-nostdin","-v","error","-protocol_whitelist","file,pipe","-threads","1"]
                    if kind(p)=="raw":
                        raw=raw_preview(p)
                        out=subprocess.run(args+["-i","pipe:0","-frames:v","1","-vf","scale=320:320:force_original_aspect_ratio=decrease","-filter_threads","1","-c:v","mjpeg","-threads","1","-f","image2pipe","pipe:1"],input=raw,capture_output=True,timeout=10)
                    else:
                        out=subprocess.run(args+["-i",f"/proc/self/fd/{fd}","-frames:v","1","-vf","scale=320:320:force_original_aspect_ratio=decrease","-filter_threads","1","-c:v","mjpeg","-threads","1","-f","image2pipe","pipe:1"],pass_fds=(fd,),capture_output=True,timeout=10)
                    if out.returncode==0 and out.stdout.startswith(b"\xff\xd8"): return out.stdout
            except (Error,OSError,subprocess.SubprocessError): continue
        raise Error("Nessuna copertina disponibile",404)
    finally: COVER_JOB.release()
def file_info(s):
    p=path(s); st=p.stat(); k=kind(p)
    result={"name":p.name,"path":rel(p),"kind":k,"size":st.st_size,"modified":int(st.st_mtime),"extension":p.suffix.lower()}
    if k in ("video","audio","image"):
        try:
            with openfile(p) as f:
                fd=f.fileno()
                out=subprocess.run(["ffprobe","-v","error","-protocol_whitelist","file,pipe","-show_entries","format=duration:stream=codec_type,codec_name,width,height","-of","json",f"/proc/self/fd/{fd}"],pass_fds=(fd,),capture_output=True,timeout=8,check=True)
            data=json.loads(out.stdout); result["duration"]=data.get("format",{}).get("duration");result["streams"]=data.get("streams",[])[:5]
        except (OSError,ValueError,subprocess.SubprocessError): pass
    return result
def video_preview(p):
    if kind(p)!="video": raise Error("Non è un video")
    if not MEDIA_JOB.acquire(blocking=False): raise Error("Anteprima in elaborazione: riprova tra poco",429)
    try:
        with openfile(p) as f, tempfile.TemporaryDirectory() as tmp:
            fd=f.fileno(); output=Path(tmp)/"preview.mp4"
            cmd=["ffmpeg","-nostdin","-v","error","-protocol_whitelist","file,pipe","-threads","2","-fflags","+genpts","-i",f"/proc/self/fd/{fd}","-map","0:V:0","-map","0:a:0?","-sn","-dn","-t","60","-vf","scale=w='min(1280,iw)':h='min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2","-filter_threads","1","-c:v","libx264","-preset","veryfast","-crf","25","-maxrate","2000k","-bufsize","4000k","-threads","2","-pix_fmt","yuv420p","-c:a","aac","-ac","2","-ar","48000","-b:a","128k","-movflags","+faststart","-fs","28M",str(output)]
            result=subprocess.run(cmd,pass_fds=(fd,),stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=100)
            if result.returncode or not output.is_file(): raise Error("Anteprima video non disponibile")
            data=output.read_bytes()
            if len(data)<12 or data[4:8]!=b"ftyp": raise Error("Anteprima video non disponibile")
            return data
    finally: MEDIA_JOB.release()
def action(x):
    op=x.get("op")
    if op=="mkdir": newdest(x.get("parent",""),x.get("name")).mkdir(); return
    p=path(x.get("path"))
    if p==ROOT: raise Error("La radice non è modificabile")
    if op=="rename":
        d=newdest(rel(p.parent),x.get("name"))
        if p==ROOT/TRASH: raise Error("Il cestino non si rinomina")
        rename_new(p,d)
    elif op in ("move","copy"):
        d=newdest(x.get("parent",""),p.name)
        if p==ROOT/TRASH or p==d or p in d.parents: raise Error("Destinazione non valida")
        if op=="move": rename_new(p,d)
        elif p.is_file():
            copy_new(p,d)
        else: raise Error("Copia cartelle non ancora disponibile")
    elif op=="trash":
        trash=ROOT/TRASH
        if p==trash or trash in p.parents: raise Error("Il cestino non viene svuotato da questa app")
        if not trash.exists(): trash.mkdir()
        directory(TRASH)
        d=trash/p.name
        while d.exists() or d.is_symlink(): d=trash/(secrets.token_hex(4)+"-"+p.name)
        rename_new(p,d)
    elif op=="text":
        if kind(p)!="text" or not p.is_file(): raise Error("Formato non modificabile")
        data=x.get("text")
        if not isinstance(data,str) or len(data.encode())>MAX_TEXT: raise Error("Testo troppo grande")
        if p.stat().st_mtime_ns!=x.get("revision"): raise Error("Il file è cambiato: riaprilo",409)
        fd,tmp=tempfile.mkstemp(prefix=".myhome-",dir=p.parent)
        try:
            with os.fdopen(fd,"wb") as f: f.write(data.encode())
            os.chmod(tmp,stat.S_IMODE(p.stat().st_mode)); os.replace(tmp,p)
        finally:
            if os.path.exists(tmp): os.unlink(tmp)
    else: raise Error("Operazione non supportata")

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def headers_common(self):
        if self.headers.get("Origin")==ORIGIN:
            self.send_header("Access-Control-Allow-Origin",ORIGIN)
            self.send_header("Vary","Origin")
            self.send_header("Access-Control-Expose-Headers","Content-Length, Content-Range")
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Referrer-Policy","no-referrer")
    def reply(self,status,data,mime="application/json"):
        if not isinstance(data,bytes): data=json.dumps(data,ensure_ascii=False).encode()
        self.send_response(status); self.headers_common()
        self.send_header("Content-Type",mime);self.send_header("Content-Length",str(len(data)));self.end_headers()
        if data: self.wfile.write(data)
    def route(self):
        u=urlsplit(self.path); r=u.path.removeprefix("/myhome-api")
        return r, {k:v[0] for k,v in parse_qs(u.query,keep_blank_values=True).items()}
    def authorized(self):
        if self.headers.get("Origin") not in (None,ORIGIN): raise Error("Origine non autorizzata",403)
        if not TOKEN or not hmac.compare_digest(self.headers.get("Authorization",""),"Bearer "+TOKEN): raise Error("Chiave non valida",401)
    def do_OPTIONS(self):
        if self.headers.get("Origin")!=ORIGIN: return self.reply(403,{})
        self.send_response(204);self.headers_common()
        self.send_header("Access-Control-Allow-Methods","GET, POST, PUT, OPTIONS")
        self.send_header("Access-Control-Allow-Headers","Authorization, Content-Type")
        self.send_header("Access-Control-Allow-Private-Network","true")
        self.end_headers()
    def guarded(self,fn):
        try: fn()
        except Error as e: self.reply(e.code,{"error":e.msg})
        except (BrokenPipeError,ConnectionResetError): pass
        except (OSError,ValueError,TypeError,subprocess.SubprocessError): self.reply(400,{"error":"Operazione non riuscita"})
    def do_GET(self): self.guarded(self.get)
    def get(self):
        route,q=self.route()
        if route=="/health": return self.reply(200,{"ok":True})
        if route=="/content":
            if self.headers.get("Origin") not in (None,ORIGIN): raise Error("Origine non valida",403)
            with LOCK:
                t=TICKETS.get(q.get("ticket"))
                if not t or t[0]<time.time(): raise Error("Link scaduto",403)
                p=file(t[1]); f=openfile(p)
            with f: self.stream(p,f,t[2])
            return
        self.authorized()
        if route=="/list":
            with LOCK: items=listdir(q.get("path",""))
            return self.reply(200,{"items":items})
        if route=="/info": return self.reply(200,file_info(q.get("path","")))
        if route=="/folder-cover": return self.reply(200,folder_cover(q.get("path",""),q.get("preferred")),"image/jpeg")
        with LOCK: p=file(q.get("path"))
        if route=="/raw-preview": return self.reply(200,raw_preview(p),"image/jpeg")
        if route=="/video-preview": return self.reply(200,video_preview(p),"video/mp4")
        if route=="/pdf":
            page=q.get("page")
            if page is None: return self.reply(200,{"pages":pdf(p)})
            return self.reply(200,pdf(p,int(page)),"image/jpeg")
        if route=="/text":
            if kind(p)!="text": raise Error("Formato non supportato")
            with openfile(p) as f:
                data=f.read(MAX_TEXT+1); revision=os.fstat(f.fileno()).st_mtime_ns
            if len(data)>MAX_TEXT: raise Error("File troppo grande")
            return self.reply(200,{"text":data.decode("utf-8"),"revision":str(revision)})
        if route=="/ticket":
            download=q.get("download")=="1"
            if not download and p.suffix.lower() not in MEDIA: raise Error("Anteprima non supportata")
            with LOCK:
                for k,v in list(TICKETS.items()):
                    if v[0]<time.time(): del TICKETS[k]
                if len(TICKETS)>=512: raise Error("Troppi link attivi, riprova dopo",429)
                ticket=secrets.token_urlsafe(32);TICKETS[ticket]=(time.time()+7200,rel(p),download)
            return self.reply(200,{"ticket":ticket})
        raise Error("Non trovato",404)
    def stream(self,p,f,download):
        size=os.fstat(f.fileno()).st_size; a,b=0,size-1; status=200
        r=self.headers.get("Range")
        if r:
            m=re.fullmatch(r"bytes=(\d*)-(\d*)",r)
            if not m or not size or not (m[1] or m[2]): raise Error("Intervallo non valido",416)
            if m[1]: a=int(m[1]);b=min(int(m[2]),size-1) if m[2] else size-1
            else: a=max(0,size-int(m[2]))
            if a>b or a>=size: raise Error("Intervallo non valido",416)
            status=206
        mime="application/octet-stream" if download else MEDIA.get(p.suffix.lower(),"application/octet-stream")
        self.send_response(status);self.headers_common()
        self.send_header("Content-Type",mime);self.send_header("Accept-Ranges","bytes")
        self.send_header("Content-Disposition",("attachment" if download else "inline")+"; filename*=UTF-8''"+quote(p.name,safe=""))
        self.send_header("Content-Security-Policy","sandbox; default-src 'none'")
        self.send_header("Content-Length",str(max(0,b-a+1)))
        if status==206:self.send_header("Content-Range",f"bytes {a}-{b}/{size}")
        self.end_headers();f.seek(a);remain=b-a+1
        while remain>0:
            chunk=f.read(min(remain,1024*1024))
            if not chunk: break
            self.wfile.write(chunk);remain-=len(chunk)
    def length(self,limit):
        n=int(self.headers.get("Content-Length","-1"))
        if not 0<=n<=limit: raise Error("Dimensione non valida",413)
        return n
    def do_POST(self): self.guarded(self.post)
    def post(self):
        self.authorized();route,_=self.route()
        if route!="/action": raise Error("Non trovato",404)
        x=json.loads(self.rfile.read(self.length(MAX_TEXT*6)))
        if not isinstance(x,dict): raise Error("Dati non validi")
        if x.get("op")=="text": x["revision"]=int(x.get("revision"))
        with LOCK: action(x)
        self.reply(200,{"ok":True})
    def do_PUT(self): self.guarded(self.put)
    def put(self):
        self.authorized();route,q=self.route()
        if route!="/upload": raise Error("Non trovato",404)
        remain=self.length(100*1024**3)
        with LOCK:
            dest=newdest(q.get("parent",""),q.get("name"))
            fd,tmp=tempfile.mkstemp(prefix=".myhome-",dir=dest.parent)
        try:
            with os.fdopen(fd,"wb") as f:
                while remain:
                    data=self.rfile.read(min(remain,1024*1024))
                    if not data: raise Error("Trasferimento interrotto")
                    f.write(data);remain-=len(data)
                f.flush();os.fsync(f.fileno())
            with LOCK:
                newdest(q.get("parent",""),q.get("name"))
                os.link(tmp,dest);os.chmod(dest,0o644)
            self.reply(201,{"ok":True})
        finally:
            if os.path.exists(tmp): os.unlink(tmp)
if __name__=="__main__":
    if len(TOKEN)<32 or not TOKEN.isascii(): raise SystemExit("Set MY_FILES_TOKEN")
    ThreadingHTTPServer(("0.0.0.0",18766),Handler).serve_forever()


