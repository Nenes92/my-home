# Backup app su My Home NAS
Installazione da checkout aggiornato, sullo ZenBook: 
    sudo bash nas/install-backups.sh
Verificare che /mnt/myhome sia montato e che le route esistenti di Tailscale restino attive. Il servizio separato non usa Funnel. Copiare localmente la chiave dedicata:
    sudo cat /etc/myhome-backups.env
Non inviarla in chat. Attivare Backup automatico sul NAS nelle impostazioni di sincronizzazione di Amara/My Plants/Smart Home sul telefono (stessa origine, una sola configurazione), poi aprire ciascuna app e controllare la data. Budgeting → Impostazioni → Backup e dati richiede la stessa configurazione una volta separatamente. Ripetere sul tablet dopo il recupero dei dati. Non sostituire i dati sul telefono con un archivio vuoto. 
Copia giornaliera alla prima apertura utile, se l’app e il NAS sono online. Backup ora aggiorna manualmente il backup condiviso. Copie attive: Backup app/<app>/Backup attuale.json e Backup precedente.json. Scaricare dal NAS e usare le funzioni native di importazione. Smart Home richiede lo stesso account Google e la frase segreta per ripristinare il vault HA; non sovrascrive un vault differente. Budgeting non include i PDF esterni, Amara/My Plants includono media già nei loro archivi JSON. Nessun rinnovo automatico di password, login Google, sessioni o autorizzazioni. Non è un backup di Home Assistant OS né del disco fisico; conservare anche copie esterne.


### Rotazione condivisa v2
Ogni app usa `Backup attuale.json` e `Backup precedente.json`, non più cartelle per dispositivo. Il servizio mantiene l’archivio iniziale delle vecchie copie senza cancellazioni. Le app devono aggiornarsi; la chiave resta invariata. Il protocollo richiede una versione del backup attuale (CAS), non sostituisce copie identiche e richiede conferma esplicita per perdite di record o allegati. Aggiornare eseguendo nuovamente `sudo bash nas/install-backups.sh`.
