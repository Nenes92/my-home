# My Home
Dashboard indipendente per Emanuele, progettata come PWA statica senza backend.
- Vita di Amara: Nenes92/amara; URL Pages già noto.
- My Plants: Nenes92/my-plants; URL Pages previsto da verificare dopo pubblicazione.
- Budgeting Mobile: Nenes92/budgeting-mobile (privato); collegamento a https://budgeting-mobile-longheu.cheerfulaccordion.chatgpt.site/; hosting Sites e database Cloudflare D1 indipendenti, nessuna migrazione dati. Smart Home: inventario locale implementato; controllo reale non ancora collegato. Esclusi elettrodomestici e serrature.
- Non modificare gli altri repository né copiare dati personali. Conservare scope e storage delle app.
- Repository previsto: Nenes92/my-home, ramo main. GitHub Pages dalla radice.
- Chat ChatGPT previste: Generale, Grafica e interfaccia, Integrazioni, Smart Home, Bug e manutenzione.
- Prima della consegna online verificare entrambi i link e installazione Android. Le app si aprono come URL e non è garantito che Android le apra nella PWA già installata.

## Smart Home
- Prima versione: stanze e dispositivi modificabili, spostabili e salvati localmente; integrazioni future tramite adattatori per produttore.
- Google Home resta indipendente; nessun comando simulato o credenziale nel repository. Il controllo effettivo richiede verifica di API, permessi e compatibilità dei singoli modelli.

## Standard delle app My Home
- Sincronizzazione automatica, stato e account collegato visibili, senza operazioni quotidiane manuali.
- Nelle impostazioni di sincronizzazione, indicatore 💾 del peso del backup completo scaricabile, con un solo comando di export per emergenza. Mantenere possibilità di ripristino e non confondere la dimensione del file con il consumo cloud.

- Architettura cloud condivisa: stesso progetto Firebase e account Google, archivi separati per app sotto /users/{uid}; ciascuna app si sincronizza autonomamente senza richiedere la dashboard aperta. Smart Home sincronizza inventario e gerarchia, non credenziali o stati reali dei dispositivi. Future app adottano lo stesso standard; test su due dispositivi richiesto.

- Logo Budgeting: copia dell’SVG ufficiale inclinato, aggiornare insieme alla PWA.

## Piano integrazioni Smart Home
- 06/12/2026: Luce Studio (Meross) configurata sulla rete Nenes IoT; accensione, spegnimento, luminosità e colore verificati da SmartThings.
- Primo test di controllo reale tramite SmartThings con token temporaneo (24 ore); nessun token nel repository o in Firebase. Escludere forno, frigorifero e serrature.
- Soluzione permanente da sperimentare: Home Assistant in macchina virtuale sul Mac, utilizzato provvisoriamente come server sempre acceso. Preferire controllo locale e assenza di abbonamenti.
- Non modificare il router finché la rete IoT funziona. Il test SmartThings non sostituisce il piano Home Assistant.

- 06/12/2026: test SmartThings dalla PWA Smart Home v9 riuscito su telefono: lettura stato reale, accensione/spegnimento, luminosità e colore di Luce Studio confermati dall'utente. Token temporaneo solo in memoria; nessun server Mac necessario per il test. Prossimo obiettivo: Home Assistant in VM sul Mac per controllo permanente gratuito e collegamento delle figurine ai dispositivi reali.

- 07/12/2026: test Home Assistant via HTTPS/Tailscale e CORS riuscito: lettura e accensione/spegnimento Luce Studio confermati dall'utente. Versione 11: stati reali delle luci, associazione per nome univoco o manuale, comandi RGB/luminosità secondo capacità, spegnimento delle luci associate. Token solo in memoria; inventario e associazioni sincronizzabili, stati reali esclusi. Verifica sul telefono ancora richiesta per la versione 11.

- 07/12/2026: v12, autorizzato dall'utente archivio separato del collegamento Home Assistant in Firebase (`ha-vault`), esclusivamente cifrato lato client AES-GCM con chiave PBKDF2 derivata da frase segreta separata; chiave non esportabile ricordabile in IndexedDB per account/dispositivo. Nessun token in chiaro nel cloud/repository/backup inventario. Ripristino automatico sui dispositivi ricordati; verifica regole Firestore e test reale su due dispositivi ancora necessari.

## My Calendar
- Modulo statico per tablet, con viste mese/settimana/giorno, tema e schermo intero. Google Calendar API in sola lettura via OAuth browser; nessun dato personale o token persistito. Modifica e creazione tramite Google Calendar. Richiede Client ID OAuth e origine autorizzata; rinnovo sessione manuale alla scadenza. Migrazione futura verso ZenBook possibile per sincronizzazione continuativa.

- Modalità provvisoria: accesso diretto a Google Calendar con la sessione Google normale; incorporamento privato opzionale con ID salvato esclusivamente sul dispositivo. Il browser può bloccare cookie di terze parti; in tal caso usare il link diretto. Nessuna condivisione pubblica.

- Decisione utente: usare Google Calendar originale, non una replica o un client API. La quinta icona apre direttamente Google Calendar; calendar.html conserva un reindirizzamento per vecchi collegamenti. Nessuna autorizzazione OAuth personalizzata richiesta.

## Modalità unica finestra
- Vita di Amara e My Plants in frame same-origin, uno solo montato per volta, ritorno alla dashboard rimuove il frame. Dati, URL e repository originali invariati; pulsante apertura separata di sicurezza. Smart Home rimane navigazione nello scope My Home. Budgeting mantiene apertura indipendente (cookie SameSite=Strict); Google Calendar originale vieta frame cross-origin. Non indebolire autenticazione né pubblicare calendari. Verifica Android con account reale necessaria.

- Rimossa la barra del contenitore: si usano le frecce originali delle app e il tasto Indietro. Calendar tenta apertura nativa Android con intent e fallback web; compatibilità da verificare sul dispositivo.

## Dashboard v58–59 (08/12/2026)
- Contatori e animazioni basati su stati HA, scenari luce con conferma esplicita, viste audio e telecamere. Meteo e presenza se HA espone entità, temperatura se esiste un solo climate con misura; appuntamento se calendario HA disponibile. Nessuna supposizione sui dati mancanti.
- Ricerca Music Assistant via azioni REST HA, scelta esplicita del lettore, verifica servizio. Test con rete reale da fare dopo configurazione Spotify/UTM. Gruppi dipendono dalla compatibilità degli altoparlanti.
- Amara e Plants inviano riepiloghi minimi solo alla finestra My Home same-origin quando aperte nel frame; cache sessione con data e scadenza 24 ore. Nessun archivio copiato. Home Assistant: ultima rilevazione in sessione, scadenza 1 ora. Budgeting cross-origin con cookie separato, integrazione autenticata ancora da progettare; Calendar originale resta accessibile e riepilogo HA opzionale.

## My Photos v65
- Archivio Immich indipendente, collegamento HTTPS Tailscale salvato solo sul dispositivo; nessuna foto o credenziale nella dashboard. Piano installazione e migrazione non distruttiva in MY-PHOTOS.md. Server ancora da installare e verificare.

## Plastico v67 — vincoli di non regressione
- Figurine libere senza riquadro, anche in modalità Dispositivi; area di tocco invisibile. Conservare feedback animato, zoom e rotazione.
- Non alterare zone, pareti, porte o posizioni salvate senza esplicita correzione. Modificare arredo e superfici di aggancio insieme, usando il filmato di riferimento privato (non nel repository). Studio: scrivania a L in fondo a destra entrando, con terrazzo a sinistra; cucina: spazio libero dopo il forno. Misure illustrative, non rilevate.

## Plastico v68 — revisione spaziale del filmato
- Riferimento privato 00:00–01:38, ispezione a intervalli di 0,5 s, con fotogrammi di dettaglio. Non archiviare il filmato nel repo. Coordinate illustrative: non sono misure edilizie.
- 00:00–00:16 ingresso e salotto: porta sul lato ovest, termosifone sul lato soggiorno della paretina trasversale che separa la cucina; divano a L verso parete verde, TV e soundbar a parete, nessun mobile TV a terra. Tavolo interno quadrato.
- 00:16–00:30 cucina: ritorno a L con frigorifero alla fine del tratto corto; forno alla fine del tratto lungo; ciotole su tappetino nel vano adiacente al forno e vicino alla parete, non nel passaggio.
- 00:30–00:48 terrazzo: lavatoio e sedie impilate all'estremità cucina; tavolo rettangolare verso salotto; scaffale lato casa vicino alla portafinestra del soggiorno.
- 00:48–01:13 zona notte: bagno grande con vasca a sinistra, lavabo a destra entrando e sanitari verso finestra; bagnetto con lavabo davanti e doccia a destra entrando dalla camera, finestra a sinistra. Camera: conservare testata, armadio e cabina già previsti; non inferire misure o interventi successivi dal video.
- 01:13–01:38 studio, balcone e ritorno: scrivania a L in fondo a destra, portafinestra a sinistra; poltrona sotto mappa, stendino a lato sul terrazzino. Controllo ingombri con pianta derivata dallo stesso modello. Preservare le posizioni salvate, marker senza riquadri e gesti della v67. Test sintattico eseguito, test WebGL sul dispositivo ancora necessario.


## Plastico v69 — arredamento modificabile
- Modalità Arredamento separata da Organizza: pianta 2D, 21 gruppi di mobili selezionabili, trascinamento, spostamento di precisione, rotazione a scatti di 90°, mostra/nascondi e ripristino per singolo mobile. Libreria del terrazzo nascosta come impostazione iniziale e recuperabile dall'editor. Gli arredi mobili sono salvati nell'inventario locale e nella sincronizzazione Firebase esistente quando collegata; merge per ID, nessuna modifica automatica alle coordinate dei dispositivi.
- Superfici di appoggio coerenti con il mobile ruotato/spostato e non disponibili se il mobile è nascosto. Pareti, porte e impianti fissi invariati. Ingombri illustrativi: armadio da 110 unità a 55 unità/m (2 m), posizione stimata; frigorifero con ante e maniglie, senza dissolvenza individuale.
- Vista Dispositivi: arredi attenuati, nomi stanze discreti, monitor dello studio più neutri, riferimenti tratteggiati a terra per TV/soundbar e limite visivo alla dimensione dei due marker in zoom. Figurine senza riquadri, controlli e connessioni preesistenti invariati.
- Verificati sintassi degli script e trasformazioni geometriche di traslazione/rotazione e recupero libreria; collaudo visivo e gesti su telefono da effettuare.


## Plastico v70 — pareti dinamiche e gesti
- Cucina: aggiunto modulo/ripiano da 60 cm (33 unità), frigorifero spostato al termine del lato corto, spalletta e apertura adiacente riallineate di 33 unità per non ostruire l'ingresso (misure illustrative, non rilevate). Altri ambienti e coordinate dei dispositivi invariati. Superficie per aggancio dispositivi inclusa.
- Solo viste 2D e nuovo WebGL 3D. In caso di WebGL non disponibile, ripiego 2D. Eliminati pulsanti rotazione, zoom, reset e vecchio motore; gesti a una/due dita, doppio tocco sul vuoto per ripristino, selezione stanza opzionale.
- Pareti/infissi/porte su mesh separate: altezza e opacità in funzione di orientamento e centro visuale, riduzione progressiva delle stanze circostanti a zoom ravvicinato. Specchi e decorazioni murali seguono la rispettiva parete. Arredi ulteriormente attenuati, indicatori dei dispositivi invariati.
- Arredamento: nessun mobile selezionato all'apertura; trascinare su un mobile non selezionato sposta la vista. Tocco breve seleziona, trascinamento successivo muove solo il selezionato; secondo dito annulla anteprima del mobile e consente navigazione. Persistenza e sincronizzazione preesistenti invariate.
- Verificata sintassi JS, geometria cucina, simulazione mesh/dissolvenza e gesti. Test visivo e WebGL reale su telefono ancora da effettuare.


## Plastico v71 — inclinazione continua e occlusione
- Il gesto parallelo verticale con due dita modifica l'elevazione della camera ortografica da 12° a 90°; a 90° passa in pianta 2D, il gesto inverso ripristina progressivamente il 3D. Pinch/rotazione e pan a un dito preservati. I pulsanti 2D/3D restano scorciatoie; editor arredi vincolato alla pianta.
- Proiezione comune per mesh WebGL, marker e ancoraggi; coordinate e scala del plastico preservate. La vista predefinita resta obliqua e il punto sotto le dita rimane ancorato durante l'inclinazione.
- Visibilità figurine: intersezione del raggio ortografico con i segmenti delle pareti, considerando elevazione della camera, altezza dispositivo e sezionamento dinamico. Le lampade restano visibili; vetri e aperture non bloccano; in Organizza e in pianta tutti i device sono accessibili. Marker nascosti non sono cliccabili e riemergono quando la visuale è libera. Nessun cambiamento a dati, geometria in pianta o integrazioni domotiche.
- Verificate sintassi, proiezione e simulazione WebGL; casi di occlusione, apertura, luce e inclinazione vs pinch/rotazione. Collaudo tattile e grafico reale Android ancora necessario.


## Plastico v72 — manipolazione simultanea
- Eliminato il blocco per tipo di gesto: spostamento verticale del centro delle due dita (inclinazione), angolo reciproco (rotazione) e distanza reciproca (zoom) sono applicati insieme, preservando l'ancoraggio. Verso invertito: gesto verso l'alto abbassa l'elevazione; verso il basso alza fino alla planimetria. Limiti responsivi anche invertendo immediatamente il gesto. Editor arredi e ripiego 2D mantengono il pan a due dita senza inclinazione. Nessuna variazione ad arredi, dispositivi o pareti.
- Test sintattico e simulazione simultanea di zoom/rotazione/inclinazione, inversione al limite e pan in editor riusciti; test tattile su Android da confermare.

## Standard zoom My Home (08/12/2026)
- Niente pinch-to-zoom globale nelle schermate controllate dall'app; mantenere scroll, navigazione e gesti del sistema. Zoom contestuale solo nei contenuti dedicati (Ricordi e foto Amara, foto My Plants, mappa 2D/3D Smart Home); Budgeting, My Home e Calendar non prevedono zoom globale. Calendar esterno Google non è controllabile da My Home. Future app devono rispettare lo standard; verificare su Android e iOS, preservando le impostazioni di accessibilità del sistema.


## Smart Home v74 — controlli LG webOS
- Pairing LG webOS confermato dall'utente a TV accesa. Accensione remota ancora da configurare e collaudare in Home Assistant (Wake-on-LAN o HDMI-CEC); nessun comando di accensione simulato.
- Con TV spenta/standby, app, sorgenti e volume non sono azionabili; messaggio esplicito quando HA non espone turn_on. Le scorciatoie verificano nuovamente stato e sorgente effettiva prima dell'invio; aggiornamento del pannello al cambio della lista sorgenti. Nessuna modifica al plastico, inventario o altri dispositivi.
- Sintassi degli script e quattro casi di test del comando sorgente verificati; distribuzione Pages e comandi reali da collaudare su telefono.


## Smart Home v75 — TV e Wake-on-LAN
- L'utente ha confermato con schermata l'esistenza del dispositivo Wake-on-LAN della TV, già associato al dispositivo LG webOS in Home Assistant. La PWA rileva a runtime un solo pulsante HA di nome esatto «TV wake on lan» (oppure equivalente entity ID), senza MAC, IP o credenziali nel repo; in caso di assenza/ambiguità non invia magic packet. Fallback a media_player.turn_on solo se HA ne espone la capacità.
- Accensione/spegnimento distinti e confermati dal nuovo stato HA quando disponibile. Le scorciatoie app a TV spenta inviano una richiesta di accensione, attendono stato operativo e sorgenti effettive prima di invocare select_source; timeout e messaggi distinti, nessuna ripetizione automatica del magic packet. Se già accesa, nessuna richiesta di accensione. Verifica del target a ogni fase, blocco di comandi simultanei sulla stessa TV.
- Telecomando LG con navigazione, canale, numeri, menu, info, uscita, play/pausa, volume e mute; sorgenti HDMI e app effettive. Nessuna modifica al plastico, agli altri dispositivi o alla sincronizzazione.
- Verificati sintassi JS e simulazioni del flusso HA; da collaudare sulla TV reale e sulla rete da remoto (il fatto che il pulsante sia presente non prova la consegna del magic packet).


## Smart Home v76 — video e schermo LG
- Confermati dall'utente da remoto: accensione via Wake-on-LAN, apertura YouTube, volume. Rimosse scorciatoie Apple TV e DAZN dalla TV; Spotify abilitato solo se presente nelle sorgenti effettive (accettato anche Spotify Music).
- Sezione video YouTube: convalida ID/link ufficiale, accensione se necessaria e invio deep link webOS tramite system.launcher/launch; compatibilità con LG C4 e riproduzione effettiva non ancora confermate. Nessun invio a speaker o Cast di altri dispositivi.
- Schermo TV: predisposta anteprima manuale autenticata da un'unica entità camera riconosciuta come TV Screen/Schermo TV. Nessuna pubblicazione, archiviazione o acquisizione automatica; URL blob revocati alla chiusura o cambio sorgente. Integrazione opzionale LG TV Capture da installare separatamente su HA (snapshot limitati, non streaming, contenuto protetto eventualmente nero); non effettuata installazione sul server. Test di sintassi, parsing URL e riconoscimento camera riusciti. Collaudo reale ancora necessario.


## Smart Home v77 — chiusura popup
- Confermata dall'utente l'anteprima LG TV Capture su TV reale (acquisizione manuale ogni 60 secondi). I quattro dialoghi Smart Home si chiudono con un tocco sullo sfondo esterno, mantenendo la X e il normale cleanup; trascinamenti e tocchi interni non chiudono. L'editor chiede conferma se contiene modifiche non salvate. Nessuna modifica a plastico, sincronizzazione o controlli dispositivi. Sintassi e sei simulazioni di interazione verificate; collaudo Android da effettuare.


## Smart Home v78 — Spotify LG
- Riconoscimento della sorgente Spotify effettiva anche con nome «Spotify - Music and Podcasts» (documentazione LG webOS HA) o equivalente italiano; stesso rilevatore per scorciatoia e nota. Mantiene controllo di univocità e invia il nome esatto restituito da HA. Sette test di corrispondenza e sintassi riusciti; disponibilità reale dell'app da verificare sulla TV.


## Plastico v79 — scorciatoie stanze e occlusione
- Sostituita tendina con nove pulsanti visibili e accessibili, animazione centrata sulle coordinate del locale (520 ms, disattivata con preferenza movimento ridotto). Gesti manuali interrompono il viaggio, panoramica con doppio tocco mantenuta; nessuna modifica alle coordinate di stanze, dispositivi e arredi.
- Raggi ortografici contro lo spessore dei muri, inclusi quelli fuori dal locale inquadrato; a bassa elevazione le pareti ancora in piedi occludono anche se semi-trasparenti. Valutazione della sagoma per figurine grandi; occultamento di figurina, testo, interazione e ancoraggio insieme. Restano visibili luci, aperture e vetri, pianta 2D ed editor. Test sintattico, nove casi di occlusione, quattro centrature e cinque simulazioni di animazione passati; verifica visiva sul telefono ancora necessaria.


## Plastico v80 — inquadrature dagli angoli
- Ogni stanza ha una vista 3D dedicata: Open Space dal lato frigorifero (nord-ovest, -135°), Terrazzo dall'esterno verso casa (nord-est, +135°), Studio e Terrazzino dal sud-ovest (-45°), Camera e Bagnetto dal sud-est (+45°), Bagno da nord-est, Disimpegno da sud-ovest. Inclinazioni 45–50° per leggibilità; volo di 740 ms con centratura, rotazione nel verso più breve, inclinazione e zoom simultanei. Panoramica torna alla vista predefinita. Gesti manuali, movimento ridotto, 2D/editor e fallback WebGL invariati. Sintassi e 31 simulazioni riuscite; verifica visiva Android ancora necessaria. Nessuna modifica a geometria, dati, dispositivi o integrazioni.

## Plastico v81 — trascinamento dispositivi
- Un solo gestore dei puntatori SVG distingue selezione/trascinamento dei device e navigazione: in Organizza si trascina direttamente la figurina, sul vuoto si muove la casa. Due dita annullano l'anteprima e mantengono i gesti 3D; rilascio fuori stanza o annullamento ripristinano la posizione. Salvataggio solo al rilascio valido, con rollback se fallisce. Inquadrature v80, arredi e integrazioni invariati. Sintassi e dieci simulazioni riuscite; verifica fisica Android ancora necessaria.

## Navigazione uniforme v82 (09/12/2026)
- Amara v198 e My Plants v62: la freccia e il secondo Indietro confermano il ritorno esplicito al contenitore same-origin; il primo Indietro informa My Home. Il contenitore annulla l'avviso se si riprende a interagire, conserva il fallback per iframe e carica le versioni aggiornate.
- Smart Home e My Photos: freccia esplicita alla dashboard, guardia locale per il doppio Indietro entro 2,5 secondi, sessione aggiornata anche dopo ricarica. Funzionalità interne e archivi invariati. Sintassi e simulazioni verificate; prova Android con ciascuna app come prima app, dopo un'altra e con cronologia esaurita ancora aperta.
- Budgeting esterno: nel sorgente verificati link espliciti alla dashboard e guardia doppio Indietro dalla Home; comportamento della PWA/browsing cross-origin da verificare su Android. Google Calendar e Immich esterni non consentono il controllo della propria cronologia da My Home.

## Navigazione Amara v83 (09/12/2026)
- Segnalazione reale dopo v82/v198: il tasto Indietro da Vita di Amara può ancora chiudere My Home su Android. La sola cronologia hash/iframe non garantisce di trattenere il contenitore.
- Amara si apre ora con una navigazione nativa alla pagina `./?app=amara`, nello scope My Home: la dashboard è un documento precedente reale, distinto dalle voci sintetiche dell’iframe. La pagina modulo mantiene iframe, dati, riepiloghi e collegamenti same-origin; freccia e conferma esplicita tornano a `./` senza affidarsi alla pagina precedente. Guardia locale sul contenitore per due pressioni entro 2,5 s anche senza interazione nel frame; se il browser salta le voci sintetiche deve poter raggiungere la dashboard precedente. Il vecchio `#amara` viene reindirizzato; My Plants e le altre app restano invariate.
- Sintassi e sette percorsi con History API simulata verificati. Verificata anche la v83 pubblicata nel browser Chrome remoto: Amara prima app, primo Indietro mostra avviso, doppio Indietro ritorna alla dashboard, freccia interna ritorna alla dashboard. Prova svolta senza account nel frame; resta la verifica PWA Android reale con account, dopo altre app e dopo cronologia interna. Non segnare il bug come risolto prima della conferma su POCO.

## Navigazione unica v84 (09/12/2026)
- Dopo v83 l'utente segnala lo stesso problema su My Plants, rimasto sulla vecchia navigazione hash. Eliminata la biforcazione: entrambi i moduli iframe (`amara`, `plants`) si aprono con un link nativo `./?app=<modulo>` nello scope PWA; una sola guardia del contenitore e un'unica uscita esplicita a `./`. Anche i vecchi link `#amara` e `#plants` reindirizzano alla pagina modulo. Nessun cambiamento a dati, login, iframe, riepiloghi o navigazione interna.
- Smart Home e My Photos hanno già un documento autonomo nello stesso scope e la guardia locale; Budgeting ha un'origine esterna con freccia esplicita e guardia propria nel sorgente, Calendar/Immich sono esterni. Non incorporare app esterne indebolendo l'autenticazione. I test simulati della guardia comune sono passati (14 verifiche).
- Chrome remoto: confermata v84 pubblicata. Verificati ritorno a dashboard da Smart Home e My Photos con doppio Indietro, freccia Smart Home, primo Indietro da Plants con avviso, doppio Indietro Plants → dashboard → Amara → dashboard → Plants → dashboard, apertura Budgeting e ritorno nativo prima del login. Il link Calendar è corretto ma il contenuto privato non è stato aperto. Prove iframe senza account; freccia Plants e cronologia interna verificate nel sorgente, non nell'account reale. Resta la prova PWA Android installata su POCO.


## Anteprime persistenti e ingresso v85 (09/12/2026)
- My Home conserva gli ultimi riepiloghi Amara e My Plants in localStorage, separati per app; migra l'eventuale dato precedente da sessionStorage e non lo cancella all'apertura del modulo. Riceve ancora soltanto messaggi dal frame attivo e dalla stessa origine; il messaggio null cancella il riepilogo anche dopo il riavvio. I dati sono l'ultima rilevazione, non un aggiornamento in background: la data è visibile e, al cambio giorno, conteggi e annaffiature sono esplicitamente riferiti all'ultimo dato. Se non c'è ancora una rilevazione occorre aprire l'app una volta. Navigazione v84 invariata, nessuna modifica alle app autonome. 
- Smart Home: porta d'ingresso nell'apertura esistente della parete ovest (260,143 → 260,188), con telaio, pannello in legno e maniglia su entrambi i lati come geometria opaca 3D separata dalle pareti a scomparsa; rappresentazione 2D con etichetta Ingresso. Nessuna modifica a muri, stanze, dispositivi o automazioni.
- Cache My Home v85. Sintassi e test di persistenza/porta simulati; verifica WebGL sul dispositivo reale da fare.

## Smart Home v86 — telecamera ONVIF
- Home Assistant ha riconosciuto il dispositivo ONVIF, rinominato Camera dall'utente. La PWA associa a runtime l'entità camera rilevata, riconoscendo anche le denominazioni dei profili e del modello; esclusa la cattura dello schermo TV dall'importazione automatica. Se più profili sono indistinguibili, si richiede associazione manuale, senza indovinare il flusso. Nessun indirizzo o credenziale nel codice.
- Figurina compatta a parete in camera da letto, opposta alla testata, a 225 cm di altezza illustrativa; orientamento e posizione modificabili con Organizza. Le posizioni già salvate sono preservate. Il pannello esistente legge immagini autenticate ogni 1,5 s solo mentre aperto, con arresto alla chiusura o perdita del collegamento; video integrale in Home Assistant. Nessuna immagine salvata o sincronizzata.
- Sintassi e test simulati di scoperta, selezione del profilo, esclusione TV, idempotenza e coordinate verificati. Collaudo visivo WebGL e anteprima con il dispositivo reale ancora necessari.

## Smart Home v87 — seconda telecamera ONVIF
- Distinzione Open Space/Camera anche con nomi generici dei profili; selezione automatica solo quando il profilo non è ambiguo. Seconda figurina predefinita a parete nell'Open Space (posizione indicativa modificabile con Organizza), senza cambiare posizioni già salvate.
- Centro sicurezza mostra anche le telecamere HA rilevate ma non associate (escluse quelle dello schermo TV), con importazione esplicita e scelta della stanza nell'editor. Nessuno streaming avviato automaticamente; nessun indirizzo o credenziale aggiunto.

## Smart Home v88 — diretta e corridoio
- Tocco sulla figurina telecamera: video e audio in ricezione WebRTC mediante WebSocket HA autenticato; fallback HLS nativo ove disponibile, altrimenti anteprima esplicitamente non in diretta. Audio attivabile, nessuna richiesta microfono, nessuna registrazione o salvataggio dei flussi. Chiusura, cambio pagina e app in background liberano il lettore. Non sono state modificate porte o credenziali.
- Recupero delle telecamere importate senza stanza se il nome HA identifica la stanza. Luce corridoio: quando HA restituisce un'entità univoca, associa e sposta la vecchia Seconda luce camera nel corridoio, senza sovrascrivere una diversa associazione esplicita né duplicare una luce già associata.
- Test di sintassi e simulazioni locali; da verificare riproduzione effettiva/audio su POCO e compatibilità del profilo ONVIF attraverso Tailscale.

## Smart Home v89 — solo Plastico
- Rimossa la vista alternativa Stanze dal selettore; il plastico è sempre attivo. Restano disponibili la scelta rapida delle singole stanze, Organizza, Arredamento, le viste 2D/3D e i dispositivi. Nessuna modifica all’inventario, agli abbinamenti HA o alle posizioni salvate.

## Smart Home v90 — ripristino spostamenti e cucina
- Annulla nel plastico: ultimi 30 interventi della sessione su dispositivi (posizione, stanza, altezza, rotazione, dimensione e aggancio a superfici) e arredi; ripristino dei soli campi modificati, senza sovrascrivere valori cambiati altrove. Cronologia separata per account; nessun comando fisico HA.
- Cucina: ante verso l'interno, pensili a L e due elementi orizzontali, doppia anta lavello, lavastoviglie, cassetti, anta stretta e forno a mezza colonna; scorciatoia Cucina. Controllo conservativo delle figurine dietro pareti visibili in 3D.

## My Home v91 — My NAS
- Widget cliccabile e pagina di sola lettura con CPU, temperatura, RAM, disco esterno, uptime e load; polling solo ogni 30 secondi e stato non raggiungibile senza metriche fittizie.
- Monitor Linux in nas/ con servizio systemd, accesso privato HTTPS Tailscale e chiave dedicata locale; consultare nas/README.md. Installazione e connessione sullo ZenBook ancora da verificare.

## My Home v92 — riepiloghi persistenti
- Dashboard: ultimi riepiloghi conservati per sessione del profilo; rilevazione all’apertura/ripresa, senza aprire manualmente i moduli. Widgets con dati precedenti e data di aggiornamento.
- Smart Home: lettura riepilogo in iframe senza scene/comandi o modifiche all’inventario, con vault cifrato esistente; nessun nuovo token in chiaro. NAS: ultimo campione conservato anche se non raggiungibile, senza mostrare stato online falso.

## My Home / Smart Home v99 — posizionamento e porte
- Plastico: ogni modifica manuale della posizione, orientamento, altezza o dimensione registra una revisione; la sincronizzazione usa l’intero collocamento più recente e non interrompe il trascinamento. Il plastico si aggiornа anche quando cambia l’inventario, senza ricaricare la pagina. Le coordinate esistenti non vengono reinizializzate.
- Porte scorrevoli tra Open Space e corridoio e tra Camera e Bagnetto, rappresentate in 2D e 3D; passaggio libero verso la cabina armadio. Geometria delle stanze invariata.
- Telecamere ONVIF: mantenuto il pannello diretta WebRTC/HLS, audio su richiesta e anteprima esplicitamente non live quando la diretta non è disponibile. Verifica sui dispositivi reali ancora necessaria.

## My Home / Smart Home v100 — diretta compatibile e plastico pulito
- Proiezioni tratteggiate TV, soundbar e telecamere soltanto durante un trascinamento o modifica del dispositivo selezionato in Organizza; nessuna modifica alle coordinate, pareti o inventario.
- Telecamere: anteprima avviata subito all’apertura, negoziazione secondo capacità HA, timeout WebRTC ridotto quando HLS è disponibile. HLS tramite hls.js 1.6.13 fornito localmente (Apache-2.0, licenza in vendor), anche su Chrome Android; ripiego MJPEG senza audio, poi anteprima distinta dalla diretta. Diagnosi visibile, audio attivabile, chiusura del flusso quando si esce. URL camera-scoped temporanei e flussi solo sul server HA privato; nessun token persistito, nessuna registrazione, nessun CDN a runtime.
- Test simulati HLS-only, rifiuto WebRTC, errore HLS e fallback MJPEG, arresto del lettore; riproduzione effettiva da verificare sulle telecamere ONVIF reali.

## My Home / Smart Home v101 — ascolto Spotify
- Pannello audio con fumetti, figurine, controlli precedenti/successivi, casuale e ripetizione secondo le capacità HA, scorciatoie visive per ultimi ascolti, preferiti e playlist reali tramite media_player/browse_media della integrazione Spotify; comandi al lettore Music Assistant associato oppure a una sorgente Spotify Connect univoca compatibile. Le associazioni musicali sono separate per profilo e server, senza modificare inventario/posizioni o memorizzare token.
- La libreria Music Assistant è utilizzabile solo dopo aver confermato che Spotify è il suo unico provider; cronologia locale distinta dalla cronologia Spotify. Collegamenti tecnici raccolti in un pannello secondario. Nessun avvio automatico della musica.
- Selezione figurine per raggruppamento compatibile e gruppi Music Assistant già configurati; non si uniscono forzatamente lettori incompatibili. Google Cast richiede gruppi Google Home; i gruppi universali MA possono non essere in sincrono. Da verificare collegamento Spotify/MA e riproduzione effettiva sui dispositivi reali.

## My Home / Smart Home v102 — figurine interattive
- Scorciatoie stanza illustrate con disegni SVG locali (divano/TV, cucina, camera, studio, sanitari, terrazzi e corridoio), selezione riconoscibile senza bordi. Stesso artwork del plastico per i dispositivi nei pannelli e per camera, musica, luci e robot. Scenari e statistiche con icone; luci, audio, robot, offline e da collegare aprono un centro visivo, senza inviare comandi automaticamente.
- Pannelli audio e telecamere con figurine, stato puntuale, controlli alleggeriti e animazioni al tocco rispettando movimento ridotto e focus da tastiera. Nessuna modifica a mappa, posizioni, inventario, collegamenti HA, comandi Spotify, streaming o altre app.

## My Home / Smart Home v103 — raccolte e gruppo universale
- Tre raccolte visibili contemporaneamente, con copertine Spotify da host CDN consentiti, anteprime scorribili e pulsante Vedi tutti; cronologia locale distinta dalla cronologia Spotify. Libreria MA disponibile anche senza associazione del singolo lettore se esiste un solo server MA e l'utente conferma Spotify come unico provider.
- Gruppo Universale MA dedicato, nome Multiroom My Home e membri dinamici configurati dall'utente in MA: selezione delle figurine dei lettori individuali collegati allo stesso server, modifica solo su azione esplicita, verifica membership HA prima di indirizzare la riproduzione. Nessuna separazione automatica di altri gruppi. Lettori offline/non associati non vengono forzati. Sync tra marche diverse non garantita. Nessuna modifica alle posizioni, telecamere o altre app. Test sintattico, otto test di mapping/copertine e tre simulazioni del cambio membri riusciti; da verificare UI Android, OAuth, copertine e gruppo reale.

## My Home / Smart Home v104 — musica con un tocco
- Pannello quotidiano Spotify: ricerca, playlist, preferiti, ultimi ascolti e copertine; niente selettori di provider, configurazione o conferme di gruppo. Spotify unico provider musicale confermato dall'utente; raccolte MA usate automaticamente con preferenza per URI/mapping Spotify.
- Rilevamento automatico del gruppo Multiroom My Home e dei lettori fisici MA, esclusi gruppi e display (es. Nest Hub dashboard). Un tocco su ciascuna figurina aggiunge/rimuove il lettore durante l'ascolto, conserva la coda del gruppo anche con un solo membro e ferma l'audio all'ultimo; composizione verificata da HA. Prima dell'ascolto viene preparato solo l'altoparlante scelto salvo ulteriori selezioni esplicite. Il gruppo richiede Membri dinamici attivi in MA; non si promette sincronizzazione perfetta tra protocolli. Nessuna modifica alle altre app, mappa, posizioni, inventario o credenziali.
- Sintassi di tutti gli script e otto verifiche simulate della membership riuscite; streaming, libreria e gruppi reali da verificare sul server domestico.

## My Home / Smart Home v105 — pannello musicale responsive
- Contenitori del popup musicale con larghezza vincolata, nessuno scorrimento orizzontale del dialog, griglia delle figurine compatta e raccolte Spotify su quattro colonne con espansione tramite Vedi tutti. In verticale una colonna; in orizzontale da 740 px due colonne (lettore e altoparlanti / libreria); cinque figurine sulla stessa riga quando lo spazio lo consente. Pulsanti trasporto, volume e ricerca adattabili. Nessuna modifica alla logica musicale, alle altre finestre o alla mappa.
- Verifica sintattica e regressione della logica di membership; verifica visiva su Android/tablet da confermare (browser locale non disponibile).

## My Home / Smart Home v106 — ricerca Spotify e multiroom
- Cosa ascoltiamo prima di Dove ascoltiamo; pannello responsive con controlli in alto e libreria a sinistra su tablet orizzontale. Ricerca estesa a tutto il catalogo con URI Spotify anche per istanze provider, artisti e album; nessun provider aggiuntivo o cambiamento del resto dell'app.
- Comandi musicali con risposta WebSocket HA per distinguere i rifiuti. Riproduzione singola diretta, trasferimento della coda prima delle adesioni dinamiche; MA 2.10.15 ripristina i membri fissi all'avvio dello stream e non consente di rimuoverli singolarmente con unjoin. Il gruppo dedicato deve avere Membri dinamici attivi e lista dei membri fissi vuota. Nessuna modifica remota del gruppo effettuata dall'app. Test sintattico dei 5 script, 11 verifiche simulate; ricerca, streaming e gruppo reale da verificare sul server domestico.

## My Home / Smart Home v107 — multiroom da riproduzione già in corso
- Il popup rileva anche una riproduzione iniziata al di fuori della propria interfaccia. Un tocco aggiunge o rimuove un singolo altoparlante, senza richieste di avvio manuale; il gruppo dedicato mantiene la coda. Se la sorgente non ha una coda Music Assistant, si recupera il brano Spotify per URI o corrispondenza titolo/artista, prima di toccare il gruppo; si recupera la posizione solo quando disponibile. Le code di radio esterne non sono trasferibili come code Spotify. L'ultimo tocco arresta il gruppo e rimuove i membri dinamici residui. Nessun cambiamento grafico o alle altre sezioni.
- 14 verifiche simulate (URI, corrispondenza, posizione, aggiunta/rimozione e ultimo membro), sintassi dei 5 script. Verificata sul server la configurazione del gruppo (membri fissi vuoti e dinamici abilitati); test audio su dispositivi fisici da confermare.


## My Home / Smart Home v108 — audio e plastico mobile
- Rilevamento indipendente delle entità native e Music Assistant, priorità allo stato realmente in ascolto e associazione automatica dei lettori fisici senza duplicare figurine.
- Riproduzione Spotify tramite azione dedicata Music Assistant, identificativo Spotify e fallback URI quando il servizio segnala nessun elemento; verifica dello stato prima di registrare gli ascolti. Errori visibili vicino ai controlli.
- Plastico compatto in verticale, dispositivi della stanza selezionata sempre visibili; occlusione normale nella panoramica.
- Test reali audio da verificare sul server domestico.

## My Home / Smart Home v109 — identificativi Spotify
- Conserva gli identificativi originali restituiti da Music Assistant e gli ID delle mappature del provider Spotify; prova gli URI nativi prima del link pubblico. Riconosce il rifiuto `The requested media item could not be found`, applicando fallback limitati solo per errori di risoluzione e non per timeout, autenticazione o errore del lettore. Nessuna modifica al plastico, inventario, gruppo o altri moduli.
- Test simulati degli identificativi e dei rifiuti; riproduzione sul server domestico da verificare. Ricerca e autorizzazione alla riproduzione Spotify possono essere separate.


## Smart Home v121 — gruppo Google nativo e Sonos indipendente
- Google Home ha creato Multiroom My Home, rilevato da Home Assistant come Google Cast Group; non utilizzare i gruppi omonimi Music Assistant. Spotify ufficiale collegato e autenticato. Rilevamento runtime delle entità Google Cast e Spotify tramite integrazioni HA; due destinazioni distinte nel popup, trasferimento solo se il nome è univoco nella source_list Spotify e conferma tramite stato effettivo. Nessuna modifica alla coda, ai membri, ai volumi o alla riproduzione automatica.
- Verificata sul server la presenza del gruppo nativo; Spotify esponeva solo Soundbar. Sintassi e sei verifiche simulate di selezione e ambiguità riuscite. Cambio reale verso gruppo e Sonos non ancora verificabile; selettori disabilitati quando Spotify non li espone. Per modificare la composizione del gruppo usare Google Home.


## Smart Home v122 — audio individuale senza cambiare la riproduzione
- Le figurine distinguono telemetria di riproduzione e disponibilità del volume individuale (Soundbar compresa). Un tocco su un lettore con mute individuale e stato noto invia soltanto volume_mute, con verifica della risposta e nessun cambio di coda, sorgente o gruppo. Sonos resta indipendente. Destinazioni Spotify non esposte indicate come stato, non come pulsanti attivi.
- Silenziare non equivale a rimuovere un membro; l'aggiunta e la rimozione effettiva durante il playback sono supportate dal selettore Cast di Google Home, non dalla documentazione dell'integrazione Cast HA. Nessuna modifica remota al gruppo o a Spotify. Sei script validati, sette verifiche di stato e quattro simulazioni di comandi superate. Test live degli altoparlanti non eseguito: browser originario indisponibile.

## Smart Home v123 — trasferimento Spotify e raggruppamento dinamico
- Destinazioni Spotify individuali rilevate per nome univoco dalle sorgenti realmente esposte; selezione e verifica lato HA, senza riavviare la coda. Controllo volume separato dalla selezione.
- Aggiunta/rimozione e Solo qui disponibili esclusivamente su una sessione MA dedicata attiva che espone membership e raggruppamento; verifica dei membri a ogni comando, aggiunta prima della rimozione, nessun intervento su gruppi estranei. Google Cast nativo non viene modificato; nessun nuovo gruppo permanente, credenziale o configurazione server.
- Limite: per comandare più diffusori eterogenei occorre configurare e verificare sul server un gruppo dinamico MA compatibile con Spotify Connect. Non è garantito per le sessioni Spotify native. Test sintattico effettuato; test live non disponibile in questa sessione.

## Smart Home v124 — zoom telecamere
- Zoom digitale da 1× a 4× con due dita o pulsanti nel riquadro di ogni telecamera. Trascinamento durante lo zoom e ripristino a 1×. L'ingrandimento si applica al video, al flusso MJPEG e alle anteprime, e si azzera riaprendo il riquadro. Test tattile su Android da verificare.


## Smart Home v128 — controlli musicali e gruppi Cast
- Mantiene invariato il payload Spotcast v127 e il percorso Sonos già funzionante. Controlli precedente, pausa/riproduci, successivo e stop (pausa se non supportato) sulla destinazione effettiva, soltanto con funzioni HA disponibili. Priorità alla riproduzione fisica rispetto alla sorgente Spotify ritardata. Muto separato dal controllo volume, con fallback a volume zero e ripristino quando disponibile. Verifiche degli stati in parallelo e attese più brevi. Rilevamento dei gruppi Google Cast già configurati; non crea gruppi dinamici né modifica Home Assistant. Test reali da confermare.

## My Home v140 — dashboard più essenziale
- Rimossa la sezione «Casa in diretta» dalla dashboard, inclusi contatori, meteo, presenza e scorciatoie del riquadro. My NAS e tutte le schede app restano invariati. Conservati aggiornamento dei riepiloghi e appuntamento/turno del calendario; nessuna modifica a Smart Home o ai dati delle app.
- Cache PWA v140; verifica sintattica e simulazione dei riepiloghi, aggiornamento sul dispositivo Android da confermare.

## Smart Home v141 — scorciatoia TV
- Nella striscia di Smart Home, sostituito «Offline» con la figurina TV e lo stato reale quando disponibile. Tocco su TV usa lo stesso dispositivo fisso e lo stesso haOpen del plastico; nessuna duplicazione dei comandi, nessuna accensione automatica. Se non c’è un TV univoco, selettore dei televisori. Il riepilogo interno mantiene i dati esistenti per compatibilità. Cache PWA v141; test simulati di selezione e stato, sintassi verificata; prova sul telefono da confermare.

## Smart Home v142 — ordine scorciatoie e fallback Wake-on-LAN
- Barra: Luci, Audio, TV, Robot. Collegamenti e comandi invariati. Al mancato risveglio della TV dopo il primo pacchetto, usa la seconda interfaccia WoL configurata univocamente (Wi-Fi/Ethernet), se disponibile; altrimenti ripete il metodo precedente. Il primo tentativo Wi-Fi già verificato resta prioritario; nessuna accensione automatica, nessun cambio a HA, MAC o rete. Verifica stato effettivo prima di inviare sorgenti. Il fallback non può riattivare un adattatore che non riceve pacchetti in standby profondo; verificare impostazioni di rete, Always Ready e prova diretta dopo LED rosso. Test simulati e sintassi; verifica TV reale necessaria. Cache v142.

## Smart Home v143 — selettori del plastico su due righe
- Griglia a sinistra: Tutta la casa e Terrazzo / Open Space e Cucina; al centro, distanziati, Disimpegno e Bagno; a destra, Camera e Studio / Bagnetto e Terrazzino. Disimpegno, Bagno e Terrazzino hanno figurine più piccole senza ridurre l'accessibilità dei pulsanti. Nessuna modifica a inquadrature, comandi, dati, geometria o posizioni. Cache PWA v143. Verificati ordine, aree CSS, stato iniziale, script e test TV esistenti; browser locale non disponibile, collaudo visivo Android da confermare.

## Smart Home v144 — gruppi visivi delle stanze
- Le due quadruple sono gruppi indipendenti con sfumatura verde salvia a sinistra e azzurro-lavanda a destra; al centro, due separatori verticali leggeri delimitano Disimpegno e Bagno. Figurine di Disimpegno, Bagno e Terrazzino ridotte a 23×21 px su mobile e 26×24 px su schermi ampi, con pulsanti di almeno 44 px di altezza. Ordine, selezione, inquadrature, dati e controlli invariati; cache PWA v144. Verifica statica dei gruppi, selettori e navigazione completata; collaudo visivo Android da confermare.

## My Home v145 — navigazione ad albero
- La dashboard è un documento reale di radice. I collegamenti interni all'apertura registrano radice e profondità nella sessione della scheda; la freccia percorre la cronologia indietro fino a quella dashboard, non crea una Home sostitutiva. NAS, Photos e Smart Home condividono la regola; i link NAS del secondo livello sono compresi. Rimosse le guardie che aggiungevano voci duplicate e richiedevano doppio Indietro.
- Amara v201 e My Plants v68: quando nel frame visibile, i loro stati di navigazione appartengono alla cronologia del contenitore same-origin; popstate ripristina la vista del figlio. I frame nascosti di riepilogo non creano voci di cronologia. Aprire un nuovo ramo dopo Home elimina le voci future del precedente. Budgeting rimane esterno e collega la sua radice alla dashboard quando aperto da My Home; Google Calendar e Immich esterni non sono controllabili. Nessuna modifica ad account, backup, dati o comandi.
- Cache PWA v145, home-tree.js tra gli asset essenziali. Verifica sintattica e test Node reali del marcatore di radice, dei collegamenti NAS, del bridge e delle transizioni; prova PWA Android ancora necessaria. Chiudere e riaprire l'app dopo l'aggiornamento per non ereditare le voci create dal vecchio sistema.


## Smart Home v146 — scorciatoie Elettrodomestici e Mappa RoboJack
- Sostituiti gli scenari locali con cinque figurine (frigo, forno, cappa, lavastoviglie, lavatrice); nessuna integrazione o comando per questi elettrodomestici. Collegamenti configurabili sul singolo browser, senza credenziali, sincronizzazione o cambi all'inventario.
- SmartThings: apertura scheda da ID UUID locale tramite link scapp; occorre ottenere l'ID del dispositivo nel portale avanzato e verificare la compatibilità della versione dell'app Android. Altri produttori: link specifico se disponibile, altrimenti apertura della relativa app tramite comando Companion sul telefono/tablet scelto esplicitamente. Roborock: Mappa accanto ai comandi esistenti, apertura della relativa app; selezione automatica della mappa non documentata e non garantita, possibile configurare un link diretto se disponibile. Nessun recupero immagini o mappa e nessun comando al robot al tocco di Mappa. Il comando Companion può richiedere permesso sopra altre app al primo utilizzo.
- Cache PWA v146. Test Node e sintassi verificati; app installate e apertura sul dispositivo reale da confermare.

## Smart Home v147 — app dei produttori preimpostate
- Preimpostati SmartThings per frigo e forno, AEG per la lavatrice (pacchetto Android ufficiale com.electrolux.oneapp.android.aeg) e Roborock per Mappa. La lavastoviglie resta configurabile senza produttore presunto. Rimossa la cappa dalla sezione e dalla scelta, per ora; nessun dato esistente cancellato. Quattro figurine in una riga. I collegamenti già salvati mantengono priorità sui valori predefiniti.
- Per aprire la scheda Samsung specifica serve il suo ID SmartThings; per AEG e Roborock resta disponibile l'apertura app via dispositivo Companion esplicitamente selezionato e link diretto opzionale. Nessun comando agli elettrodomestici e nessuna modifica al plastico. Cache PWA v147. Verifica Android reale ancora necessaria.

## Smart Home v148 — solo elettrodomestici connessi
- Rimossa anche la lavastoviglie dalle scorciatoie e dal configuratore perché non smart. Rimangono frigo, forno e lavatrice su tre colonne; Mappa RoboJack invariata. Conservato il plastico, inclusa la rappresentazione fisica della lavastoviglie. Cache PWA v148.

## Smart Home v149 — accesso immediato al robot
- Con un solo robot nell'inventario, il tasto Robot apre direttamente il pannello già utilizzato dalla figurina RoboJack nel plastico; restano il selettore con più robot o nessuno e il comportamento di Organizza. Nessun comando inviato all'apertura. Pulsante Mappa e collegamenti esterni invariati.
- Collaudo Android v148 dell'utente: frigo e forno configurati, apertura AEG e Roborock riuscita dopo autorizzazione Companion Mostra sopra altre app. AEG e Roborock aprono la home della rispettiva app; non è stato trovato un link pubblico documentato per aprire direttamente la specifica scheda. Cache PWA v149.


## Smart Home v150 — copertina Spotify sulla TV
- Solo per i gruppi Cast Open Space Studio e Tutta la casa, attiva per impostazione iniziale la modalità Copertina sulla TV (disattivabile nel pannello Altoparlanti). Crea al primo utilizzo una dashboard Lovelace separata e autenticata con copertina, titolo, artista e album dall'entità del gruppo o Spotify; non modifica le dashboard esistenti, i gruppi Cast, le sorgenti di riproduzione, i volumi o WOW Orchestra. Associazioni e token rimangono nel collegamento HA già configurato; nessun token viene inviato nella URL della TV.
- Ordine: preparazione della dashboard, accensione TV mediante WoL già configurato, apertura browser tramite webOS, attesa HDMI/eARC, quindi trasferimento Spotcast originale. Se preparazione/accensione falliscono, esegue comunque il trasferimento audio e segnala il problema. Nessuna accensione per gli altoparlanti individuali. L'indirizzo LAN di HA è rilevato dalla configurazione o da homeassistant.local; modificabile localmente, senza credenziali. Il primo accesso nel browser TV richiede il normale login HA; l'interfaccia del browser/HA può restare visibile. Copertina nascosta in pausa. Nessun comando di spegnimento o cambio uscita audio.
- Validazione JS e simulazioni Node su gruppi, dashboard, collisioni, ordine, fallback, toggle e URL; test reale LG/WebOS, accessibilità LAN, template e resa della dashboard da confermare. Cache PWA v150.


## Schermata musicale TV — modalità screensaver
- Aggiunta vista autonoma Python/HTML servita sulla LAN, porta separata 18124, che riutilizza il percorso `/my-home-tv-musica/ascolto` e quindi la sequenza My Home v150 già collaudata su TV e gruppo audio. Nessun aggiornamento PWA richiesto: basta cambiare l'indirizzo della TV dopo l'installazione. Presentazione scura, copertina, titolo, artista, album e avanzamento quando disponibile, nero dopo 30 s di inattività; nessun controllo audio. Servizio locale in sola lettura, token HA dedicato conservato con permessi 0600 sul server, non inviato al browser né incluso nel repository. L'accesso LAN HTTP è limitato alla subnet configurata e non va pubblicato su Internet. Installazione e ripristino in `server/README-music-tv.md`.
- Test Python (cinque casi: dati del gruppo, fallback Spotify, inattività, proxy immagini, accesso HTTP limitato) e sintassi JS/shell passati; verifica della visualizzazione e dell'installazione effettiva sulla LG/server ancora necessaria. Non modifica HA, proxy, Tailscale, volume, gruppi audio né WOW Orchestra.


## My Home v151 — dashboard tablet e archivio Fotografia
- Titolo con simbolo del periodo/giornata, My NAS primo widget, saluto/orario/data sotto My NAS con fase lunare locale indicativa e meteo realmente disponibile dalla cache HA (massimo 1 ora). Nessun meteo fittizio o nuovo provider. Griglia compatta a tre colonne su tablet orizzontale, priorità a icone e riepiloghi Amara/My Plants; My Photos prima di Google Calendar. Rimossi prossimo appuntamento/turno, restante navigazione invariata. Smart Home v150 intatto.
- My Photos non usa più Immich. Galleria di sola lettura: cartelle, miniature, anteprime a schermo intero, swipe e Indietro ad albero. Riutilizza la connessione My NAS; estensione del monitor opzionale con root esplicitamente configurata e autenticazione già esistente. Nessun caricamento cloud, nessuna modifica alle foto. Per abilitare sul server vedere MY-PHOTOS.md e nas/enable-photos.sh; installazione reale da effettuare, non alterate le porte o i servizi esistenti. Cache PWA v151.

## My Home v152 — NAS in fondo e configurazione discreta
- My NAS spostato dopo tutte e sei le app, prima del piè di pagina. Saluto, data, orario, fase lunare e meteo rimangono in alto. Rimosso «I miei servizi» da My NAS, che conserva statistiche e aggiornamento manuale.
- L'ingranaggio nella testata My Photos apre/chiude il collegamento privato. È lo stesso URL/token locale già usato da NAS e Photos: chiave di storage invariata, nessuna migrazione o modifica server. My NAS mostra un link alla configurazione soltanto quando mancante o chiave non valida. Salvataggio/rimozione aggiornano la galleria; rimozione con conferma esplicita per entrambe le funzioni. Cache PWA v152.
- Test reale v151 confermato dall'utente: galleria e cartelle funzionano. Non cambiare servizio, Tailscale, disco o foto.

## My Home v153 — copertine automatiche degli album
- My Photos mostra una miniatura reale dell'album, deterministicamente in ordine del server: prima foto utilizzabile nella cartella, altrimenti nelle sottocartelle. Le copertine vengono caricate solo vicino alla zona visibile, con massimo tre lavori contemporanei e ricerca limitata (24 pagine, otto tentativi di miniatura per album). Icona cartella su copertina per distinguerla dalle singole foto; cartelle vuote, illeggibili o senza anteprime trovate mantengono l'icona precedente.
- Usa esclusivamente gli endpoint già installati in sola lettura (lista e miniatura). Nessuna nuova configurazione, modifica server, copia permanente o cache PWA delle immagini; blob temporanei revocati al cambio cartella. Navigazione, viewer e collegamento v152 invariati. Cache PWA v153.

## My Home v154 — scelta manuale della copertina
- Nel visualizzatore di My Photos la stellina imposta la foto aperta come copertina della cartella; per sottocartelle permette di scegliere anche uno degli album antenati. Stella piena se la foto è selezionata. Il pulsante ↶ ★ nella cartella ripristina la copertina automatica; è visibile solo per una scelta manuale.
- Preferenza persistente esclusivamente nel browser, separata per origine NAS, con soli percorsi relativi validati; nessuna sincronizzazione tra dispositivi, nessuna scrittura sul server, nessuna modifica alle foto. Se la foto scelta non è più disponibile, usa la ricerca automatica. Cache v154. L'utente ha confermato il funzionamento reale di v153.


## My Home v155 — hard disk in My NAS e Taildrop
- In My NAS, card Hard disk: apre il gestore file web privato FileBrowser Quantum via HTTPS sulla porta 8443 dello stesso host Tailscale già configurato nel monitor. Non passa chiavi, credenziali o nomi file nella URL; il gestore usa un proprio login. Se manca il collegamento, apre la configurazione My Photos. L'apertura di un'origine esterna può essere gestita dal browser Android fuori dalla PWA. My Photos mantiene l'accesso di sola lettura e le sue funzioni di galleria.
- Sul server, servizio myhome-taildrop attivo e ricezione automatica confermata, destinazione /mnt/myhome/File ricevuti, conflitti rinominati. File manager separato myhome-files con container Docker, montaggio esclusivo del disco esterno, bind loopback, avvio condizionato al disco montato e accesso Tailscale Serve privato; nessun Funnel. Configurazione e password sul server, non nel repository. L'utente ha confermato il login web; caricamento e gestione reale dei file da verificare. Nessuna modifica al monitor NAS, a Home Assistant o alle foto.
- Cache PWA v155; test link privato, fallback configurazione, navigazione e regressione NAS/Photos.


## My Home v156 — esplora file interno alla PWA
- My NAS apre my-files.html nello scope My Home: navigazione cartelle, filtro locale, upload multiplo, download, crea cartella, rinomina, sposta, copia file, cestino recuperabile e modifica testo UTF-8 limitata a 2 MiB. File omonimi non sovrascritti; copia di intere cartelle e svuotamento cestino non implementati. PDF visualizzati pagina per pagina mediante Poppler sul NAS (zoom, non selezione testuale); foto, audio e video con formati supportati dal browser, streaming con Range e link temporaneo. Documenti Office e altri formati restano scaricabili. Nessuna copia in cloud.
- API separata con chiave dedicata, origine CORS limitata, mount Docker esclusivo /mnt/myhome, sola route privata /myhome-api sulla porta 8443; il gestore web v155 rimane come fallback. Nessuna modifica a monitor, HA, Taildrop o My Photos. L'installazione richiede nas/install-files-api.sh sullo ZenBook, poi configurazione locale della chiave. Test di autenticazione, percorsi, upload, conflitto, cestino, testo, Range, PDF e navigazione; installazione reale e collaudo Android ancora necessari. Cache v156.


## My Home v157 — archivio unificato
- Finder My Home NAS e l'esplora file interno My NAS hanno la stessa radice fisica /mnt/myhome/Archivio (nome tecnico preservato per Samba e My Photos), denominazione visibile My Home NAS. Il container API monta solo Archivio ed esegue con UID/GID dell'utente NAS non root; lo script di installazione conserva la configurazione. Il cestino dell'API usa Cestino, lo stesso nome della condivisione Samba. TimeMachine e lost+found restano esclusi; statistiche disco intero invariate.
- Taildrop ora riceve in Archivio/File ricevuti e assegna i file all'utente NAS. Cartelle vuote MyHome e BackupServer rimosse dopo verifica; test rimosso su richiesta. FileBrowser Quantum rimosso dal server e dall'interfaccia; la route /myhome-api su 8443 rimane. Nessuna modifica a condivisioni Samba, foto, HA o backup Time Machine. Cache v157; verifica reale dei file da entrambi i dispositivi e dell'aggiornamento cestino ancora richiesta.


## My Home v158 — My Home NAS stile bosco
- Ridisegnato esclusivamente l'esplora file interno: palette bosco e crema, piccolo simbolo NAS, cartelle illustrate con colori e simboli in base al nome, documenti e media distinguibili per tipo, separazione cartelle/file, ricerca e comandi compatti. Tre viste responsive: griglia predefinita (2 colonne su telefono, 3–4 su tablet), lista e compatta; preferenza memorizzata localmente. Menu azioni e anteprime invariati, nessuna modifica API, disco, permessi, Tailscale, altre app o dati. Cache PWA v158.
- Test Node con DOM simulato: tutte le viste, persistenza, icone, filtro e azioni; sintassi e regressioni NAS/navigazione. Browser locale non disponibile per screenshot; verifica visiva sul POCO e tablet ancora da fare.


## My Home v159 — zoom foto e anteprime RAW/video
- Zoom contestuale sulle sole foto e anteprime RAW: pinch 1–6× ancorato alle dita, pan con un dito quando ingrandita, doppio tocco 1×/2,5×, pulsante reset. Nessuna variazione al layout v158 o al resto della PWA.
- Riconoscimento RAW (CR2/CR3, NEF, ARW, RAF, DNG, RW2, ORF e altri): JPEG incorporata estratta con ExifTool o, se assente, decodifica ridotta LibRaw e conversione JPEG. Originali immutati; supporto dipendente dal modello. Video nativi MP4/M4V/MOV/WebM/OGV/3GP se il browser supporta il codec; AVI, MKV, MPEG, MTS, WMV e altri o codec non riproducibili: anteprima compatibile MP4 fino a 60 s generata temporaneamente via FFmpeg, non un transcode permanente. Un lavoro media alla volta, timeout, due thread di elaborazione; download originale sempre disponibile. Aggiornamento server tramite install-files-api.sh, mantiene radice Archivio, chiave e servizi.
- Test simulati di pinch/doppio tocco/reset, viste, classificazione RAW/estrazione simulata, conversione di AVI reale in MP4 e invariabilità originale, regressioni file API; cache v159. Verifica RAW reale e gesti sul POCO da effettuare dopo aggiornamento container.


## My Home v160 — cartelle personalizzabili e info
- My Home NAS: griglia a quattro colonne, copertina automatica da foto vicine (ricerca e lavoro limitati), stellina per scegliere una foto come copertina anche di un album antenato, ripristino automatico, colori e gruppi visivi personalizzabili. Modalità Organizza: tocca una cartella poi la posizione, oppure In fondo; non altera il disco. Preferenze locali per origine NAS. Sposta resta un'operazione fisica con scelta destinazione e conferma; metadati preservati per rinomina/sposta dall'app.
- Info di file/cartella: dimensione, percorso, modifica, formato e, quando disponibili, codec, risoluzione e durata via FFprobe. File tecnici ._ e .DS_Store nascosti senza cancellazione; video compatibili con timestamp rigenerati e audio stereo AAC, possibilità di riprovare, limite di anteprima compatibile 60 s invariato. Nessuna modifica alle altre app o ai servizi. Aggiornamento API tramite script esistente, chiave e radice restano invariate.
- Cache v160.

## My Home v161 — backup privati delle quattro app
- Servizio separato myhome-backups, porta locale 18767, route Tailscale privata /myhome-backups sulla 8443; lascia invariati HA, monitor e file API. Cartella /mnt/myhome/Archivio/Backup app; sottocartelle per app e sorgente opaca. Chiave dedicata solo per scrivere backup, conservata sul dispositivo, non nei repository. Copie datate immutabili, commit atomico dopo validazione JSON, nessuna cancellazione automatica.
- Vita di Amara e My Plants: snapshot nel formato esistente con foto/storico/media. Smart Home: inventario sincronizzato, preferenze locali selezionate e collegamento HA già cifrato; ripristino esplicito, non sovrascrive un vault differente. Budgeting: stato D1 autenticato nel formato di importazione esistente, configurazione chiave separata su origine Sites. Credenziali/sessioni e chiavi API personali non esportate. La copia non equivale al backup completo della VM Home Assistant.
- Periodicità giornaliera alla prima apertura utile delle app; non una schedulazione garantita con app e dispositivi chiusi. Tentativi automatici dopo ritorno online. Predisposizione installazione in nas/install-backups.sh; prova reale NAS e dispositivi da fare.

- Backup NAS v2: il servizio conserva due copie condivise per app, con controllo versione e conferma delle omissioni. Migrazione conservativa delle vecchie copie in Archivio iniziale. Il backup riguarda i dati delle app, non l’intera VM HA.


## My Home v163 — Budgeting nella finestra PWA
- Scope extension per il solo dominio Budgeting, con identità My Home invariata e associazione reciproca lato Sites. Il link e il ritorno esplicito esistenti sono preservati; non si incorporano iframe cross-origin e non si modificano cookie, login, database o dati. L'apertura integrata dipende dal supporto del browser e dall'aggiornamento del manifest installato; prova su Android da confermare. Cache v163.


## My Home / Smart Home v164 — plastico adattivo per tablet
- In verticale, gruppi delle stanze ai bordi e Disimpegno/Bagno affiancati nel centro; sui tablet più ampi ciascuno rimane vicino al rispettivo gruppo. In orizzontale, scorciatoie ai lati del plastico, area 3D ridotta in altezza (52dvh con limiti), margini e zone delle stanze scorribili verticalmente senza intercettare il gesto del plastico. I gesti di manipolazione restano sullo SVG/canvas, editor e controlli fuori dall'area interattiva.
- Tutte le dieci scorciatoie e i relativi gestori, coordinate, dispositivi, collegamenti e backup invariati. Cache PWA v164. Verifica sintattica script e struttura DOM, confronto dei gestori e dei pulsanti riusciti; resa e gesture sul tablet reale da verificare.

## My Home v165 — anteprime tra dispositivi
- Vita di Amara e My Plants: sincronizzazione dei record essenziali tramite lo stesso Firebase autenticato, senza attendere foto/video; il primo messaggio locale è provvisorio e non chiude il frame. Chiusura soltanto su conferma esplicita, cambio profilo, nascosta o timeout. Refresh all'apertura, al ritorno in primo piano, alla riconnessione e ogni minuto mentre la dashboard è visibile. Dato locale e dato sincronizzato distinguibili. Nessuna modifica alle app senza anteprima, a NAS, account o credenziali; nessuna modifica al formato degli archivi. Cache v165; test Android reali da effettuare.

## 20/12/2026 — Rilascio comune 210
Versione globale e build effettive separate: `release.json` è il registro autorevole. My Home, Smart Home, My NAS, My Home NAS, My Photos, Amara, My Plants e Budgeting adottano il client condiviso. Il calendario Google originale e le app esterne non sono modificabili. Solo metadati pubblici di versione, nessun dato/account, nessun cambio di scope. Vedi AGENTS.md.

## My Home v213 — simboli interattivi
Tocco sul simbolo del periodo: dialogo centrale con animazione locale, titolo, periodo, descrizione; Natale mantiene 1 dicembre–7 gennaio e conto giorni fino al 25 dicembre, Halloween 24–31 ottobre, Pasqua dalla domenica delle Palme a Pasquetta calcolata per anno. Negli altri giorni le quattro stagioni meteorologiche e, dalle 19 alle 6, la notte con richiamo alla stagione attuale. Tocco sulla Luna: illustrazione, fase e illuminazione stimate dal ciclo sinodico medio, descrizione non astronomica di precisione. Dialoghi chiudibili, focus e movimento ridotto rispettati. Nessun dato esterno aggiuntivo, nessuna modifica alle altre app o al meteo. Test desktop Chromium e cinque viewport superati, Android reale da verificare.


## v215 · Centro dispositivi
My Home offre `setup.html` con pacchetto portabile cifrato AES-GCM/PBKDF2-SHA256 (600000 iterazioni), inventario esplicito, ripristino additivo dei profili cloud e configurazioni consentite; mai esportare sessioni Google, identificativi push, dati cloud o archivi integrali. Configurazioni NAS e, se sbloccato localmente, HA incluse nella cifratura; nessuna chiave pubblicata. Il nuovo dispositivo richiede autenticazione personale, autorizzazioni Android, Tailscale se necessario e installazione manuale APK/widget inclusi facoltativamente. Il pacchetto è uno snapshot: rigenerarlo dopo le modifiche di configurazione. Il backup dati resta separato. Il recupero dei profili esistenti non sovrascrive i dati; attivare le notifiche genera un'iscrizione indipendente. Budgeting conserva il proprio accesso e consenso per origine web; registro comune e controllo degli aggiornamenti PWA.

Il servizio condiviso promemoria accetta anche il calendario Vita di Amara con scadenze opache, separato dal calendario My Plants. Ogni iscrizione segnala la compatibilità del ricevitore aggiornato.



## My Home v222 — centro dispositivi semplificato
- Un unico comando per attivare i promemoria My Plants/Vita di Amara e aprire l’attivazione Budgeting. Permessi per origine e dispositivo restano espliciti; stato Budgeting trasmesso solo alla finestra My Home verificata, senza identificativi, cookie o dati finanziari. Iscrizione locale distinta dalla conferma del server.
- Frase di recupero generata casualmente sul dispositivo, ricordata in locale dopo creazione/ripristino; copia e mostra, nessuna doppia immissione. Cifratura e compatibilità dei pacchetti precedenti invariate; nessuna frase pubblicata. Selezione cumulativa e rimozione APK, limite totale invariato, scelta multipla o sequenziale su Android.
- Cache PWA v222; verifica fisica Android ancora necessaria.
