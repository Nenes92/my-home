# Istruzioni
Leggere PROJECT.md prima di modificare. Mantenere la dashboard autonoma, in italiano, senza dipendenze esterne, e non modificare gli altri repository senza richiesta esplicita. Non inserire dati personali o credenziali. Verificare link, navigazione e PWA prima di pubblicare. Non integrare Budgeting o Smart Home prima di autorizzazione.


## Versione comune My Home
- Registro autorevole: `Nenes92/my-home/release.json` (pubblico, solo versione e build, nessun dato utente).
- Per ogni rilascio effettivo leggere il registro, riservare `version+1` e usare quel numero nel marker locale `data-myhome-build` (oppure costante di Budgeting) SOLO per le app il cui codice cambia. Non aumentare i marker delle app invariate.
- Dopo test e verifica della pubblicazione, aggiornare atomicamente `version` e soltanto le voci `builds` delle app modificate nel registro centrale; tutte le app compatibili mostrano automaticamente il nuovo numero. Se una pubblicazione non riesce, non dichiarare completato il rilascio. Coordinare modifiche concorrenti: rileggere il registro prima del commit e non abbassare alcun numero.
- Il client `myhome-release.js` confronta il codice locale con la build attesa, segnala una copia più vecchia, e non dichiara verificata la versione senza rete. Le cache della PWA sono distinte e si aggiornano quando cambia il codice. Nessuna modifica ad account, backup, dati o applicazioni esterne.
