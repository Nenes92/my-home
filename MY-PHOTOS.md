# My Photos — installazione privata sullo ZenBook

## Architettura
Linux + Docker Compose, Immich ufficiale, Tailscale Serve privato, Samba autenticato. Nessuna apertura porte Internet. Nessun file o credenziale su GitHub/Firebase. Home Assistant resta sull'iMac fino a migrazione separata.

## Prima di installare
- Verificare salute disco 5 TB, filesystem, spazio libero, mount persistente tramite UUID; non formattare, non spostare le foto esistenti. Individuare il percorso reale con lsblk -f e findmnt. Conservare copia indipendente prima di importare.
- SSD interno: database PostgreSQL e sistema; disco 5 TB: UPLOAD_LOCATION dedicato, libreria esterna separata. Verificare che il mount sia presente prima di avviare Docker; predisporre dipendenza systemd RequiresMountsFor e non avviare se disco assente.
- Scaricare i file Compose e ambiente ufficiali da https://docs.immich.app/install/docker-compose/ in una nuova cartella sul SSD, senza sovrascrivere installazioni esistenti. Impostare UPLOAD_LOCATION su una nuova cartella del disco montato e DB_DATA_LOCATION su SSD locale, non SMB. Generare DB_PASSWORD casuale localmente e proteggere .env; non committarlo. Verificare docker compose config.
- Nel compose ufficiale sostituire il mapping della porta server con 127.0.0.1:2283:2283; non pubblicare altre porte. Aggiungere un mount della cartella archivio esterna in immich-server, ad esempio /percorso/reale/Archivio:/archivio:ro. Non montare la cartella gestita da Immich come libreria esterna.
- Avviare con docker compose up -d soltanto dopo verifica mount, configurazione e spazio libero. Verificare docker compose ps e log. Eseguire tailscale serve status per accertarsi di non sovrascrivere un servizio esistente; sul nuovo server dedicato, se libero, tailscale serve --bg 2283. Non usare Funnel. Verificare URL HTTPS e autorizzazioni tailnet; creare account admin Immich e password locale. Nessuna password in chat o repository.

## Archivio Mac
Creare cartelle distinte sul disco: Immich (gestita dal server, esclusa da SMB in scrittura), Archivio/Viaggi, Archivio/Fotografia/Originali, Archivio/Fotografia/Elaborate, Archivio/Storico. Conservare struttura originale durante importazione. Esportare fotografie elaborate dal Mac tramite SMB autenticato: Finder > Vai > Connetti al server. Share limitata ad Archivio, solo LAN privata o tailnet, firewall limitato alle interfacce/reti fidate, no accesso guest, nessun port forwarding. Definire utente Samba locale senza riusare password. Non esporre database o cartella upload gestita. Creare libreria esterna Immich /archivio in sola lettura e avviare scansione; impostare scansione periodica.

## Telefono e Google Foto
- Installa client ufficiale Immich, URL HTTPS Tailscale, login; seleziona DCIM/Camera e album desiderati; Wi-Fi inizialmente, sincronizzazione album se desiderata. Attiva template cronologico anno/data in amministrazione prima dei caricamenti. Verifica che una foto e un video di prova siano visibili da altro dispositivo. Configura Smart Search e volti, evita di saturare CPU durante importazione iniziale.
- Google Takeout: esportare in una cartella temporanea separata, non cancellare il cloud. Verificare metadati JSON, duplicati e date su un campione prima di importare con un metodo compatibile. Album eventi curati manualmente; ricerca per luogo/data/contenuto, non promettere riconoscimento affidabile del singolo animale.
- Conservare seconda copia indipendente dei file (gestiti ed esterni) e dump database; test di ripristino prima di disattivare Google Foto. Un singolo HDD non è backup. Non cancellare originali dal telefono o Google prima di verifica.
- Dashboard My Home > My Photos: inserire URL HTTPS esatto stampato da Serve; viene salvato solo localmente. Accedere alla galleria nativa, senza token in dashboard.

## Stato
Predisposto collegamento e piano; server, disco, SMB, backup e migrazione non installati/verificati. Requisiti: https://docs.immich.app/install/requirements/ ; librerie esterne: https://docs.immich.app/guides/external-library/ ; backup: https://docs.immich.app/administration/backup-and-restore/ .
