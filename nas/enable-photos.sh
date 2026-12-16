#!/usr/bin/env bash
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo 'Eseguire con sudo.'; exit 1; }
[[ $# -eq 1 ]] || { echo 'Uso: sudo bash enable-photos.sh /mnt/myhome/percorso/Fotografia'; exit 1; }
cd -- "$(dirname -- "$0")"
mountpoint -q /mnt/myhome || { echo 'Disco /mnt/myhome non montato.'; exit 1; }
root=$(realpath -e -- "$1")
[[ -d "$root" && "$root" == /mnt/myhome/* && "$root" != *$'\n'* && "$root" != *'"'* && "$root" != *'\'* && "$root" != *'$'* ]] || { echo 'Scegliere una cartella reale specifica del disco; caratteri speciali non ammessi.'; exit 1; }
/usr/bin/python3 -c 'from PIL import Image' || { echo 'Installare python3-pil prima di proseguire.'; exit 1; }
[[ -f /etc/my-nas-monitor.env && -f /opt/my-nas/monitor.py ]] || { echo 'My NAS non risulta installato.'; exit 1; }
systemctl is-active --quiet my-nas-monitor.service || { echo 'My NAS non è in esecuzione.'; exit 1; }
/usr/bin/python3 -m py_compile monitor.py photos.py
backup=$(mktemp -d /root/my-nas-photos-backup.XXXXXXXX)
chmod 700 "$backup"
cp -p /etc/my-nas-monitor.env "$backup/env"
cp -p /opt/my-nas/monitor.py "$backup/monitor.py"
if [[ -f /opt/my-nas/photos.py ]]; then cp -p /opt/my-nas/photos.py "$backup/photos.py"; fi
rollback(){ cp -p "$backup/env" /etc/my-nas-monitor.env; cp -p "$backup/monitor.py" /opt/my-nas/monitor.py; if [[ -f "$backup/photos.py" ]]; then cp -p "$backup/photos.py" /opt/my-nas/photos.py; else rm -f /opt/my-nas/photos.py; fi; systemctl restart my-nas-monitor.service || true; echo 'Ripristinato il monitor precedente.'; }
trap rollback ERR
install -m 644 monitor.py photos.py /opt/my-nas/
# Keep every other line (especially the NAS token) unchanged; never print its value.
/usr/bin/python3 - "$root" <<'PY'
import os,sys,pathlib,tempfile
p=pathlib.Path('/etc/my-nas-monitor.env')
s=p.read_text();lines=[x for x in s.splitlines() if not x.strip().startswith('MY_PHOTOS_ROOT=')]
fd,name=tempfile.mkstemp(dir=p.parent,prefix='.my-nas-')
with os.fdopen(fd,'w') as f:f.write('\n'.join(lines)+'\nMY_PHOTOS_ROOT="'+sys.argv[1]+'"\n')
os.replace(name,p)
PY
systemctl restart my-nas-monitor.service
# Retrieve the existing token only in-process; verify both endpoints without exposing names or keys.
/usr/bin/python3 - <<'PY'
import json,pathlib,time,urllib.request
p=pathlib.Path('/etc/my-nas-monitor.env'); token=next(x.split('=',1)[1].strip().strip('"\'') for x in p.read_text().splitlines() if x.strip().startswith('MY_NAS_TOKEN='))
for attempt in range(10):
 try:
  for route in ('metrics','photos/list'):
   req=urllib.request.Request('http://127.0.0.1:8765/'+route,headers={'Authorization':'Bearer '+token})
   with urllib.request.urlopen(req,timeout=3) as r: assert json.load(r)['version']==1
  break
 except Exception:
  if attempt==9: raise SystemExit('Verifica locale non riuscita; controllare accesso in lettura alla cartella.')
  time.sleep(1)
PY
trap - ERR
echo 'My Photos attivo. My NAS verificato. Backup in:' "$backup"
