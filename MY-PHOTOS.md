# My Photos — archivio fotografico privato

My Photos v151 sostituisce il vecchio collegamento a Immich con una galleria in sola lettura. Usa lo stesso monitor My NAS già configurato (HTTPS privato Tailscale, chiave NAS). Nessun account aggiuntivo, nessuna sincronizzazione, database o indicizzazione. Le immagini visualizzate sono anteprime JPEG create al volo in RAM; i file originali non vengono riscritti, copiati, eliminati o pubblicati. Il browser non salva le foto nella cache PWA. Formati: JPEG, PNG, GIF (primo fotogramma), WebP, BMP, TIFF; RAW/HEIC non supportati in questa prima versione. Anteprima a schermo intero fino a 3000 px. La chiave My NAS già autorizzata ora consente anche la lettura delle foto **solo quando viene configurata esplicitamente la cartella**.

## Abilitazione sullo ZenBook (installazione My NAS esistente)

1. Verificare che il disco esterno sia montato: `findmnt /mnt/myhome`. Individuare la cartella esatta `Fotografia`, senza scegliere la radice del disco, ad esempio con `find /mnt/myhome -maxdepth 4 -type d -iname fotografia -print`. Verificare che il percorso corrisponda effettivamente all'archivio desiderato.
2. Installare il supporto immagini se non presente: `sudo apt install python3-pil`. Non installare Immich. Da una copia fidata del repository, nella cartella `nas`, eseguire `sudo bash enable-photos.sh '/mnt/myhome/percorso/Fotografia'` sostituendo il percorso reale. Lo script verifica mount, root, dipendenza e servizio, salva i file di configurazione precedenti e ripristina automaticamente il monitor se il test locale non riesce. Non cambia la chiave, la porta, Tailscale Serve, Home Assistant o i gruppi audio. Se il servizio non ha accesso in lettura alla cartella, verificare i permessi mirati dell'archivio, senza rendere pubblico il disco o applicare permessi ricorsivi indiscriminati. Non usare Funnel.
3. Aprire My Home v151 → My Photos su un dispositivo con My NAS già configurato. Si aprirà direttamente Fotografia. Le sottocartelle si aprono con un tocco; le foto si aprono singolarmente a schermo intero, con frecce o swipe. Per tornare alla dashboard usare la freccia in alto; Indietro risale un livello.

## Ripristino

Per disabilitare My Photos, rimuovere soltanto la riga `MY_PHOTOS_ROOT=` dal file `/etc/my-nas-monitor.env` con `sudoedit` e riavviare `my-nas-monitor.service`. Le statistiche del NAS restano disponibili. Non eliminare foto o altri servizi. I backup di monitor/configurazione creati dallo script sono accessibili solo a root.
