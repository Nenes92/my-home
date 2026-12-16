#!/usr/bin/env bash
set -euo pipefail
# Install only the read-only music display; don't touch the existing HA or Tailscale proxy.
if [[ $(id -u) != 0 || -z ${SUDO_USER:-} || $SUDO_USER == root ]]; then
  echo 'Esegui con sudo dal tuo account utente.' >&2; exit 1
fi
if [[ $# != 2 ]]; then echo 'Uso: sudo bash install-music-tv-screensaver.sh IP_LAN SUBNET_LAN' >&2; exit 1; fi
IP=$1; SUBNET=$2; RUN_AS=$SUDO_USER
SRC=$(cd -- "$(dirname -- "$0")" && pwd)/music-tv-screensaver.py
[[ -r $SRC ]] || { echo 'Manca music-tv-screensaver.py nella stessa cartella.' >&2; exit 1; }
python3 - "$IP" "$SUBNET" <<'PY'
import ipaddress,sys
ip=ipaddress.IPv4Address(sys.argv[1]); net=ipaddress.IPv4Network(sys.argv[2],strict=False)
if not net.is_private or ip not in net: raise SystemExit('Indirizzo/rete privata non validi.')
PY
if ! ip -4 -o addr show | awk '{print $4}' | cut -d/ -f1 | grep -Fxq "$IP"; then echo 'Questo IP non appartiene al server.' >&2; exit 1; fi
umask 077
TEMP=$(mktemp)
trap 'rm -f -- "$TEMP"' EXIT
printf '%s\n' 'Incolla il token Home Assistant (NON verrà visualizzato).'
IFS= read -rs TOKEN </dev/tty
printf '\n'
[[ -n $TOKEN ]] || { echo 'Token mancante.' >&2; exit 1; }
printf '%s\n' "$TOKEN" > "$TEMP"
unset TOKEN
# Verify authentication through the existing loopback proxy without printing the secret.
python3 - "$TEMP" <<'PY'
import sys, urllib.request
try:
    token=open(sys.argv[1]).read().strip()
    req=urllib.request.Request('http://127.0.0.1:18123/api/',headers={'Authorization':'Bearer '+token})
    with urllib.request.urlopen(req,timeout=8) as response:
        if response.status!=200: raise Exception()
except Exception:
    raise SystemExit('Home Assistant non raggiungibile o token non valido: nessun servizio modificato.')
print('Collegamento Home Assistant verificato.')
PY
install -d -m 0755 /opt/myhome-tv-music
install -m 0755 "$SRC" /opt/myhome-tv-music/music-tv-screensaver.py
install -o "$RUN_AS" -m 0600 "$TEMP" /etc/myhome-tv-music.token
cat > /etc/systemd/system/myhome-tv-music.service <<EOF
[Unit]
Description=My Home - schermata musicale TV
After=network-online.target myhome-ha-proxy.service
Wants=network-online.target myhome-ha-proxy.service

[Service]
User=$RUN_AS
ExecStart=/usr/bin/python3 /opt/myhome-tv-music/music-tv-screensaver.py --bind $IP --subnet $SUBNET --port 18124 --token-file /etc/myhome-tv-music.token
Restart=on-failure
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
UMask=0077

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable myhome-tv-music.service
systemctl restart myhome-tv-music.service
sleep 1
systemctl is-active --quiet myhome-tv-music.service || { systemctl --no-pager status myhome-tv-music.service; exit 1; }
printf '\nSchermata attiva: http://%s:18124/my-home-tv-musica/ascolto\n' "$IP"
