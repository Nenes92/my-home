# My NAS — monitor privato dello ZenBook

Il widget My Home e la pagina My NAS leggono CPU, temperatura Package Intel, RAM, spazio sul disco montato in /mnt/myhome, uptime e carico. Nessuna metrica viene inventata o salvata nel cloud. Il collegamento è di sola lettura.
  
Installazione sullo ZenBook (da copia locale fidata dei tre file presenti in questa cartella):
  
1. Copiare monitor.py, photos.py e monitor.service sul server. Verificare che il disco esterno sia montato in /mnt/myhome con findmnt.
2. Installare il servizio e generare una chiave dedicata senza pubblicarla:
   
       sudo install -d -m 755 /opt/my-nas
       sudo install -m 644 monitor.py photos.py /opt/my-nas/
       sudo install -m 644 monitor.service /etc/systemd/system/my-nas-monitor.service
       sudo sh -c 'umask 077; test -e /etc/my-nas-monitor.env || printf "MY_NAS_TOKEN=%s\n" "$(openssl rand -hex 32)" > /etc/my-nas-monitor.env'
       sudo systemctl daemon-reload
       sudo systemctl enable --now my-nas-monitor.service
       sudo systemctl status my-nas-monitor.service --no-pager
  
3. Verificare prima `tailscale serve status`. Se la porta HTTPS 8443 non è già utilizzata, configurarla separatamente: `sudo tailscale serve --bg --https=8443 http://127.0.0.1:8765`. Non usare Funnel, non resettare Serve e non toccare le porte di Home Assistant o Immich. Se occupata, scegliere una porta HTTPS privata supportata e libera. Verificare l'indirizzo restituito, i permessi tailnet e l'accesso HTTPS; nessun port forwarding.
4. Leggere la chiave solo localmente sul terminale fidato (`sudo cat /etc/my-nas-monitor.env`), non inviarla in chat. Inserire nel collegamento privato (ingranaggio di My Photos) l'origine HTTPS restituita da Tailscale (inclusa porta), e la chiave dopo il segno uguale. Ripetere sul proprio telefono/tablet. Se il browser richiede accesso rete locale, concederlo soltanto per My Home.
5. Verificare la risposta reale in dashboard, sia su LAN sia via Tailscale. L'assenza di risposta non dimostra lo spegnimento del server. I dati non vengono mantenuti come se fossero attuali se il monitor non risponde. Il monitor non modifica Immich, Home Assistant, la protezione termica o la configurazione dei dischi.


My Photos è opzionale e disabilitato finché non viene impostata la cartella specifica `MY_PHOTOS_ROOT`; vedere `../MY-PHOTOS.md`.
