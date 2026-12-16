#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ $EUID -ne 0 ]]; then echo "Eseguire con sudo"; exit 1; fi
mountpoint -q /mnt/myhome || { echo "Disco NAS non montato"; exit 1; }
command -v docker >/dev/null
command -v tailscale >/dev/null
echo "Creo il servizio separato My NAS Files API."
docker build -t myhome-files-api:local -f Dockerfile.files .
if [[ ! -e /etc/myhome-files-api.env ]]; then
  (umask 077; printf 'MY_FILES_TOKEN=%s\n' "$(openssl rand -hex 32)" > /etc/myhome-files-api.env)
fi
cat > /etc/systemd/system/myhome-files-api.service <<'UNIT'
[Unit]
Description=My NAS internal file API
After=docker.service mnt-myhome.mount
Requires=docker.service
BindsTo=mnt-myhome.mount
ConditionPathIsMountPoint=/mnt/myhome
[Service]
ExecStart=/usr/bin/docker run --rm --name myhome-files-api --user 0:0 --cap-drop=ALL --cap-add=DAC_OVERRIDE --cap-add=FOWNER --security-opt=no-new-privileges --read-only --tmpfs /tmp:rw,noexec,nosuid,size=64m --pids-limit=128 --memory=768m -p 127.0.0.1:18766:18766 --env-file=/etc/myhome-files-api.env --mount type=bind,src=/mnt/myhome,dst=/disk,bind-recursive=disabled myhome-files-api:local
ExecStop=/usr/bin/docker stop myhome-files-api
Restart=on-failure
RestartSec=5
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable myhome-files-api.service
systemctl restart myhome-files-api.service
for i in {1..15}; do
  if curl -fsS http://127.0.0.1:18766/health; then break; fi
  sleep 1
done
curl -fsS http://127.0.0.1:18766/health >/dev/null
# Add only a path to the established private endpoint. Leave /, 10000 and 443 unchanged.
tailscale serve --bg --https=8443 --set-path=/myhome-api http://127.0.0.1:18766
tailscale serve status
echo "Servizio attivo. Leggi la chiave localmente: sudo cat /etc/myhome-files-api.env"
