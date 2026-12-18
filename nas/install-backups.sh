#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
[[ $EUID -eq 0 ]] || { echo "Eseguire con sudo"; exit 1; }
mountpoint -q /mnt/myhome || { echo "Disco NAS non montato"; exit 1; }
test -d /mnt/myhome/Archivio && test ! -L /mnt/myhome/Archivio
user=${MY_NAS_USER:-${SUDO_USER:-nenes}}
[[ "$(id -u "$user")" != 0 ]]
group=$(id -gn "$user")
root="/mnt/myhome/Archivio/Backup app"
if [[ ! -e "$root" ]]; then install -d -o "$user" -g "$group" -m 700 "$root"; fi
test -d "$root" && test ! -L "$root"
sudo -u "$user" test -w "$root"
install -d -m 755 /opt/myhome-backups
install -m 644 backup-api.py /opt/myhome-backups/backup-api.py
if [[ ! -e /etc/myhome-backups.env ]]; then
 (umask 077; printf 'MY_BACKUP_TOKEN=%s\n' "$(openssl rand -hex 32)" > /etc/myhome-backups.env)
fi
cat > /etc/systemd/system/myhome-backups.service <<UNIT
[Unit]
Description=My Home backup privati
After=network.target mnt-myhome.mount
BindsTo=mnt-myhome.mount
ConditionPathIsMountPoint=/mnt/myhome
[Service]
User=$user
Group=$group
EnvironmentFile=/etc/myhome-backups.env
ExecStart=/usr/bin/python3 /opt/myhome-backups/backup-api.py
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths="$root"
UMask=0077
Restart=on-failure
MemoryMax=1G
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now myhome-backups.service
systemctl restart myhome-backups.service
for i in {1..15}; do
 if curl -fsS http://127.0.0.1:18767/health; then break; fi
 sleep 1
done
curl -fsS http://127.0.0.1:18767/health >/dev/null
tailscale serve --bg --https=8443 --set-path=/myhome-backups http://127.0.0.1:18767
tailscale serve status
echo "Chiave dedicata: sudo cat /etc/myhome-backups.env (non inviarla in chat)"
