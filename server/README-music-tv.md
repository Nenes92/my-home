# My Home — schermata musicale TV

Servizio indipendente, Python standard library, da installare sul server domestico. Non modifica l'installazione di Home Assistant, la configurazione audio, il proxy esistente, Tailscale, né l'app My Home.

1. Scaricare `music-tv-screensaver.py` e `install-music-tv-screensaver.sh` dalla stessa revisione in una cartella temporanea.
2. In Home Assistant, dalla pagina Profilo → Sicurezza, creare un token di accesso a lunga durata dedicato (preferibilmente associato a un account non amministratore). Non inviare il token in chat, non inserirlo nel repository o in un URL.
3. Avviare `sudo bash install-music-tv-screensaver.sh IP_LAN SUBNET_LAN`, sostituendo l'indirizzo e la subnet del server; incollare il token solo quando richiesto. Viene verificato attraverso il proxy locale preesistente `127.0.0.1:18123` e salvato in `/etc/myhome-tv-music.token` con permessi 0600. Il processo non gira come root.
4. In Smart Home v150 → Altoparlanti → Copertina sulla TV, salvare `http://IP_LAN:18124`. La pagina usa lo stesso percorso della prima variante, `/my-home-tv-musica/ascolto`, per mantenere la sequenza TV → Spotify già provata. Non occorre aggiornare il programma né autenticare il browser TV. Se il browser mostra la sua barra, usare il comando Schermo intero della TV oppure il pulsante che appare muovendo il puntatore. Il display si oscura in assenza di musica.

La porta 18124 è in ascolto solo sull'indirizzo LAN esplicitamente selezionato e il servizio rifiuta client fuori dalla subnet configurata. Non effettuare port forwarding sul router. Le risposte espongono solo i dati della musica riprodotta, non token o URL autenticati; il servizio non è un proxy arbitrario e non può inviare comandi HA. HTTP non è cifrato: il contenuto è visibile agli altri dispositivi autorizzati sulla rete locale. La copertina viene servita come immagine, non come URL di Home Assistant. La frequenza degli aggiornamenti dipende dai tempi di refresh della relativa integrazione.

Stato: `systemctl status myhome-tv-music.service`. Disinstallazione: `sudo systemctl disable --now myhome-tv-music.service`, poi rimuovere i file specifici e revocare il token dedicato da Home Assistant. Il servizio HA LAN originale non è modificato; per tornare alla schermata nativa si può reinserire il precedente indirizzo/porta nell'app.
