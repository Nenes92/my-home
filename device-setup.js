(function(){
'use strict';
const C=window.MyHomeSetupCore,$=id=>document.getElementById(id),BUDGET='https://budgeting-mobile-longheu.cheerfulaccordion.chatgpt.site',PSESSION='myplants-profile-session-v1',ASESSION='amara-local-session-v1';
let busy=false,firebase=null,expectedEmail='',installedPrompt=null,widgetFiles=[],assetsReady=false,assetBusy=false;
const assetsDb='myhome-setup-assets-v1',assetsStore={assets:{}},widgetConfigKey='myhome:amara-widget-config-v1';
const recoveryKey='myhome:setup-recovery-v1',budgetStatusKey='myhome:budget-notification-status-v1';
const status=s=>{$('setup-status').textContent=s};
const text=v=>typeof v==='string'?v:'';
function dbOpen(name,stores=null){return new Promise((resolve,reject)=>{
 const r=indexedDB.open(name,1);let absent=false;r.onupgradeneeded=()=>{if(!stores){absent=true;r.transaction.abort();return}for(const [key,def] of Object.entries(stores))if(!r.result.objectStoreNames.contains(key)){const store=r.result.createObjectStore(key,def?.keyPath?{keyPath:def.keyPath}:undefined);if(def?.index)store.createIndex(def.index,def.index,{unique:true})}};
 r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>db.close();resolve(db)};
 r.onerror=()=>absent?resolve(null):reject(r.error||Error('Archivio locale non disponibile.'));r.onblocked=()=>reject(Error('Chiudi le altre schede delle app e riprova.'));
})}
async function read(name,store,method,key){const db=await dbOpen(name);if(!db)return null;return new Promise((resolve,reject)=>{let r;try{const tx=db.transaction(store,'readonly');r=key===undefined?tx.objectStore(store)[method]():tx.objectStore(store)[method](key);tx.oncomplete=()=>{db.close();resolve(r.result??null)};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error)}}catch(e){db.close();reject(e)}})}
async function write(name,stores,run){const db=await dbOpen(name,stores);return new Promise((resolve,reject)=>{const tx=db.transaction(Object.keys(stores),'readwrite');try{run(tx)}catch(e){tx.abort();db.close();reject(e);return}tx.oncomplete=()=>{db.close();resolve()};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||Error('Ripristino locale annullato.'))}})}
const plantStores={accounts:{keyPath:'id'},gardens:{keyPath:'id'},settings:{keyPath:'id'}};
const amaraStores={accounts:{keyPath:'email',index:'dbName'}},diaryStores={events:{keyPath:'id'},plans:{keyPath:'id'},settings:{keyPath:'id'}};
function chooseSetting(k,v){const old=localStorage.getItem(k);if(old&&old!==v)return false;if(!old)localStorage.setItem(k,v);return true}
async function getFirebase(){const apiKey=localStorage.getItem('my-home:firebase-web-key');if(!apiKey)throw Error('Configurazione cloud non presente nel pacchetto.');if(firebase)return firebase;const base='https://www.gstatic.com/firebasejs/11.10.0/';const [a,b,f]=await Promise.all(['firebase-app.js','firebase-auth.js','firebase-firestore.js'].map(x=>import(base+x)));const app=a.getApps().find(x=>x.name==='my-home-sync')||a.initializeApp({apiKey,authDomain:'my-home-bfc89.firebaseapp.com',projectId:'my-home-bfc89',appId:'1:239601783764:web:b725f94eb1a33ecdffbc41'},'my-home-sync');const auth=b.getAuth(app);await auth.authStateReady();firebase={api:{...b,...f},auth,db:f.getFirestore(app)};return firebase}
async function collectProfile(app){if(app==='plants'){const owner=localStorage.getItem(PSESSION);if(!owner)return null;const account=C.profileRow(await read('myplants-archive-v1','accounts','get',owner),'plants');if(!account)return null;const link=localStorage.getItem('myplants:push-free:'+owner)||'';let p={};try{p=JSON.parse(localStorage.getItem('myplants:push-device')||'{}')}catch{}
 return {account,cloud:localStorage.getItem('my-home:sync:my-plants:'+owner)==='yes',link:C.privateLink(link)?link:'',hour:p?.owner===owner&&Number.isInteger(p.hour)?p.hour:8};
 }
 const email=localStorage.getItem(ASESSION);if(!email)return null;const account=C.profileRow(await read('amara-local-accounts-v1','accounts','get',email),'amara');if(!account)return null;
 const profile=C.basicDog(await read(account.dbName,'settings','get','profile'));if(!profile)return null;
 return {account,profile,cloud:localStorage.getItem('my-home:sync:amara:'+account.dbName)==='yes'};
}
async function exportHA(){
 try{const {api,auth,db}=await getFirebase(),uid=auth.currentUser?.uid;if(!uid)return null;
  const saved=await read('my-home-ha-vault','keys','get',uid);
  if(!saved?.key){const imported=await read('my-home-ha-vault','keys','get','setup:'+uid);if(!imported?.key)return null;const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:C.fromBase64(imported.iv,128),additionalData:new TextEncoder().encode('my-home-restored-ha:'+uid)},imported.key,C.fromBase64(imported.cipher,30000));const raw=JSON.parse(new TextDecoder().decode(data));return C.tailscale(raw.base)&&typeof raw.token==='string'&&raw.token.length>=32?{uid,base:raw.base,token:raw.token}:null;}
  const snap=await api.getDocFromServer(api.doc(db,'users',uid,'smart-home-records','ha-vault')),v=snap.exists()?snap.data().value:null;
  if(!v||saved.salt!==v.salt||auth.currentUser?.uid!==uid)return null;
  const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:C.fromBase64(v.iv,128),additionalData:new TextEncoder().encode('my-home-ha-vault-v1:'+uid)},saved.key,C.fromBase64(v.cipher,30000));
  const raw=JSON.parse(new TextDecoder().decode(data));if(!C.tailscale(raw.base)||typeof raw.token!=='string'||raw.token.length<32)return null;return {uid,base:raw.base,token:raw.token};
 }catch{return null}
}
async function storeHA(ha){
 const previous=await read('my-home-ha-vault','keys','get','setup:'+ha.uid);if(previous)return false;
 const normal=await read('my-home-ha-vault','keys','get',ha.uid);if(normal)return false;
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']),iv=crypto.getRandomValues(new Uint8Array(12)),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode('my-home-restored-ha:'+ha.uid)},key,new TextEncoder().encode(JSON.stringify({base:ha.base,token:ha.token})));
 await write('my-home-ha-vault',{keys:{}},tx=>tx.objectStore('keys').add({key,iv:C.toBase64(iv),cipher:C.toBase64(cipher)},'setup:'+ha.uid));
 return true;
}
async function restorePlants(p){
 const current=localStorage.getItem(PSESSION);const all=await read('myplants-archive-v1','accounts','getAll')||[];
 const existing=all.find(x=>x.email===p.account.email||x.id===p.account.id);
 if(existing&&(existing.email!==p.account.email||current&&current!==existing.id)||!existing&&current)return 'My Plants: profilo esistente conservato';
 const owner=existing?.id||p.account.id;
 if(!existing){if(!p.cloud) return 'My Plants: profilo senza sincronizzazione cloud, recupera il backup NAS prima di configurarlo';
  await write('myplants-archive-v1',plantStores,tx=>{tx.objectStore('accounts').add(p.account);tx.objectStore('gardens').add({id:owner,garden:{plants:[],events:[]}})});
 }
 if(p.cloud)chooseSetting('my-home:sync:my-plants:'+owner,'yes');
 chooseSetting(PSESSION,owner);
 if(p.link)chooseSetting('myplants:push-free:'+owner,p.link);
 chooseSetting('myhome:preferred-push-hour',String(p.hour));
 return 'My Plants: profilo e collegamento recuperati';
}
async function restoreAmara(p){
 const current=localStorage.getItem(ASESSION),existing=await read('amara-local-accounts-v1','accounts','get',p.account.email);
 if(current&&current!==p.account.email)return 'Vita di Amara: profilo esistente conservato';
 if(!existing){if(!p.cloud)return 'Vita di Amara: profilo senza sincronizzazione cloud, recupera il backup NAS prima di configurarlo';
  const dbName='amara-diary-'+crypto.randomUUID();
  await write(dbName,diaryStores,tx=>tx.objectStore('settings').add(p.profile));
  await write('amara-local-accounts-v1',amaraStores,tx=>tx.objectStore('accounts').add({...p.account,dbName}));
  if(p.cloud)chooseSetting('my-home:sync:amara:'+dbName,'yes');
 }else if(p.cloud)chooseSetting('my-home:sync:amara:'+existing.dbName,'yes');
 chooseSetting(ASESSION,p.account.email);
 return 'Vita di Amara: profilo recuperato';
}
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),4000)}
async function inventory(){
 const settings=C.collectSettings(localStorage),p=await collectProfile('plants').catch(()=>null),a=await collectProfile('amara').catch(()=>null);
 const labels=[['Cloud',settings['my-home:firebase-web-key']],['Backup NAS',settings['my-home:backup-config-v1']],['My NAS',settings['myhome.nas.config.v1']],['File',settings['myhome.files.token.v1']],['My Plants',p?.cloud],['Vita di Amara',a?.cloud]];
 $('setup-inventory').textContent=labels.map(([label,ok])=>(ok?'✓ ':'○ ')+label).join(' · ');
 if(p&&a&&p.account.email===a.account.email)expectedEmail=p.account.email;else if(p&&!a)expectedEmail=p.account.email;else if(a&&!p)expectedEmail=a.account.email;
}
function rememberRecovery(password){try{localStorage.setItem(recoveryKey,password)}catch{}}
function currentRecovery(){try{const p=localStorage.getItem(recoveryKey);if(p&&p.length>=12&&p.length<=256)return p}catch{}return C.generateRecoveryPhrase()}
$('recovery-phrase').value=currentRecovery();rememberRecovery($('recovery-phrase').value);
$('show-recovery').onclick=()=>{const f=$('recovery-phrase'),visible=f.type==='password';f.type=visible?'text':'password';$('show-recovery').textContent=visible?'Nascondi frase':'Mostra frase'};
$('copy-recovery').onclick=async()=>{try{await navigator.clipboard.writeText($('recovery-phrase').value);$('recovery-hint').textContent='✓ Frase copiata. Conservala separatamente dal pacchetto.'}catch{$('recovery-phrase').type='text';$('recovery-phrase').select();$('show-recovery').textContent='Nascondi frase';$('recovery-hint').textContent='Frase selezionata: copiala manualmente.'}};
function readWidgetConfig(){try{return C.widgetConfig(JSON.parse(localStorage.getItem(widgetConfigKey)||'null'))}catch{return null}}
function saveWidgetConfig(config){const checked=C.widgetConfig(config);localStorage.setItem(widgetConfigKey,JSON.stringify(checked));return checked}
function renderWidgetConfig(message=''){const config=readWidgetConfig();$('widget-config-status').textContent=message||(config?'✓ Configurazione Amara pronta. Sarà inclusa nei prossimi pacchetti.':'Configurazione del widget non ancora salvata. Scarica il file una volta da Firebase.');$('download-widget-config').hidden=!config}
function downloadWidgetConfig(config){download(new Blob([JSON.stringify(C.widgetConfig(config),null,2)],{type:'application/json'}),'google-services.json')}
$('download-widget-config').onclick=()=>{const c=readWidgetConfig();if(c)downloadWidgetConfig(c)};
$('amara-widget-config').onchange=async e=>{const f=e.target.files[0];try{if(!f)return;if(f.size>65536)throw Error('File di configurazione troppo grande.');const checked=C.widgetConfig(JSON.parse(await f.text())),current=readWidgetConfig();if(current&&JSON.stringify(current)!==JSON.stringify(checked)&&!window.confirm('Sostituire la configurazione locale del widget? I backup già esportati restano invariati.'))return;saveWidgetConfig(checked);renderWidgetConfig()}catch(err){renderWidgetConfig(err.message||'File non valido.')}finally{e.target.value=''}};
renderWidgetConfig();
async function saveWidgetFiles(files){await write(assetsDb,assetsStore,tx=>tx.objectStore('assets').put(files.map(f=>({name:f.name,blob:f})), 'widgets'))}
async function loadWidgetFiles(){let message='';try{const saved=await read(assetsDb,'assets','get','widgets');if(Array.isArray(saved)){const list=saved.map(x=>new File([x.blob],x.name,{type:'application/vnd.android.package-archive'}));widgetFiles=C.mergeWidgetFiles([],list)}}catch(err){message='Gli APK salvati non sono disponibili: '+(err.message||'riprova.')}finally{assetsReady=true;renderWidgetSelection();if(message)$('widget-selection-error').textContent=message}}
function renderWidgetSelection(){const list=$('widget-selection');$('widget-selection-error').textContent='';list.replaceChildren();if(!widgetFiles.length){list.textContent='Nessun APK aggiunto.';return}for(const [i,f] of widgetFiles.entries()){const row=document.createElement('div'),name=document.createElement('span'),remove=document.createElement('button');row.className='widget-picked';name.textContent=f.name+' · '+(f.size/1048576).toFixed(1)+' MB';remove.type='button';remove.className='secondary';remove.textContent='Rimuovi';remove.onclick=async()=>{if(!assetsReady||busy||assetBusy)return;assetBusy=true;try{const next=widgetFiles.filter((_,idx)=>idx!==i);await saveWidgetFiles(next);widgetFiles=next;renderWidgetSelection()}catch(err){$('widget-selection-error').textContent=err.message||'Rimozione non riuscita.'}finally{assetBusy=false}};row.append(name,remove);list.append(row)}}
$('create-package').elements.widgets.onchange=async e=>{if(!assetsReady||busy||assetBusy){e.target.value='';return}assetBusy=true;try{const next=C.mergeWidgetFiles(widgetFiles,Array.from(e.target.files));await saveWidgetFiles(next);widgetFiles=next;renderWidgetSelection()}catch(err){$('widget-selection-error').textContent=err.message}finally{assetBusy=false;e.target.value=''}};
void loadWidgetFiles();
function block(fn){return async e=>{e.preventDefault();if(busy)return;busy=true;const button=e.submitter;if(button)button.disabled=true;try{await fn(e.currentTarget)}catch(error){status(error?.message||'Operazione non riuscita.')}finally{busy=false;if(button)button.disabled=false}}}
$('create-package').onsubmit=block(async form=>{
 const password=form.elements.password.value;
 if(!assetsReady||assetBusy)throw Error('Attendi il caricamento degli APK esistenti.');
 status('Preparazione e cifratura delle configurazioni…');
 const settings=C.collectSettings(localStorage),profiles={},plants=await collectProfile('plants'),amara=await collectProfile('amara');
 if(plants)profiles.plants=plants;if(amara)profiles.amara=amara;
 const ha=await exportHA(),widgets=[];let total=0;
 for(const f of widgetFiles){if(!f.name.toLowerCase().endsWith('.apk')||!f.size||f.size>16*1024*1024)throw Error('Scegli APK validi fino a 16 MB.');total+=f.size;if(total>16*1024*1024)throw Error('I widget superano il limite totale di 16 MB.');widgets.push({name:f.name,data:C.toBase64(await f.arrayBuffer())})}
 const widgetConfig=readWidgetConfig(),envelope=await C.seal({format:C.FORMAT,version:C.VERSION,created:new Date().toISOString(),settings,profiles,widgets,...(widgetConfig?{widgetConfig}:{}),...(ha?{ha}:{})},password);
 download(new Blob([JSON.stringify(envelope)],{type:'application/json'}),'My-Home-configurazione.json');rememberRecovery(password);form.elements.widgets.value='';renderWidgetSelection();
 status('✓ Pacchetto cifrato preparato. Conservalo insieme alla frase di recupero.'+(widgetConfig?' Configurazione widget Amara inclusa.':' Configurazione widget Amara non ancora salvata.')+(ha?' Smart Home incluso.':' Collegamento Smart Home non esportato: se necessario usa la frase del vault Home Assistant.')+((plants&&!plants.cloud)||(amara&&!amara.cloud)?' Un profilo non è collegato al cloud: i suoi dati richiedono il backup NAS.':''));
});
$('restore-package').onsubmit=block(async form=>{
 if(!assetsReady||assetBusy)throw Error('Attendi il caricamento degli APK esistenti.');
 const f=form.elements.package.files[0];if(!f||f.size>C.MAX*2)throw Error('File troppo grande.');
 status('Verifica e ripristino del pacchetto…');
 const password=form.elements.password.value,p=await C.open(JSON.parse(await f.text()),password);
 const configs=C.restoreSettings(localStorage,p.settings),results=[];
 if(p.profiles.plants)results.push(await restorePlants(p.profiles.plants));
 if(p.profiles.amara)results.push(await restoreAmara(p.profiles.amara));
 if(p.ha)results.push(await storeHA(p.ha)?'Smart Home: connessione privata preparata':'Smart Home: configurazione esistente conservata');
 // Preserve already-present assets. A restored empty package must not erase them.
 if(p.widgetConfig){const current=readWidgetConfig();if(!current){saveWidgetConfig(p.widgetConfig);results.push('Configurazione widget Amara recuperata')}else if(JSON.stringify(current)!==JSON.stringify(p.widgetConfig)){results.push('Configurazione widget locale conservata')}renderWidgetConfig()}
 if(p.widgets.length){try{const extra=p.widgets.filter(w=>!widgetFiles.some(f=>f.name===w.name)).map(w=>new File([C.fromBase64(w.data,C.MAX)],w.name,{type:'application/vnd.android.package-archive'}));const next=C.mergeWidgetFiles(widgetFiles,extra);await saveWidgetFiles(next);widgetFiles=next;renderWidgetSelection()}catch{results.push('APK disponibili per il download; copia locale esistente conservata')}}
 $('widget-buttons').replaceChildren();$('setup-widgets').hidden=!p.widgets.length&&!p.widgetConfig;
 for(const w of p.widgets){const button=document.createElement('button');button.type='button';button.textContent='Scarica '+w.name;button.onclick=()=>download(new Blob([C.fromBase64(w.data,C.MAX)],{type:'application/vnd.android.package-archive'}),w.name);$('widget-buttons').append(button)}
 if(p.widgetConfig){const button=document.createElement('button');button.type='button';button.textContent='Scarica configurazione Amara';button.onclick=()=>downloadWidgetConfig(p.widgetConfig);$('widget-buttons').append(button)}
 rememberRecovery(password);$('recovery-phrase').value=password;form.reset();await inventory();
 status('✓ Ripristino: '+configs.saved.length+' impostazioni nuove. '+(configs.kept.length?configs.kept.length+' configurazioni differenti già presenti conservate. ':'')+results.join(' · ')+'. Accedi una volta con Google, poi autorizza gli avvisi.');
});
$('google-connect').onclick=async()=>{
 const b=$('google-connect');b.disabled=true;try{const {api,auth}=await getFirebase();let user=auth.currentUser;if(!user)user=(await api.signInWithPopup(auth,new api.GoogleAuthProvider())).user;
  if(expectedEmail&&user.email?.toLowerCase()!==expectedEmail.toLowerCase())throw Error('Usa lo stesso account Google dei profili ripristinati.');
  $('google-status').textContent='✓ Account connesso. Apri My Home per sincronizzare i dati.';
 }catch(e){$('google-status').textContent=e.message||'Accesso non riuscito.'}finally{b.disabled=false}
};
async function reminderCall(connection,data){const res=await fetch(connection.url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+connection.code},body:JSON.stringify(data),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});const result=await res.json();if(!res.ok)throw Error(result.error||'Servizio promemoria non disponibile.');return result}
async function enableSharedPush(){
 const b=$('enable-push');b.disabled=true;
 try{
  const owner=localStorage.getItem(PSESSION),connection=C.privateLink(localStorage.getItem('myplants:push-free:'+owner));
  if(!owner||!connection)throw Error('Prima ripristina My Plants o aprilo sul dispositivo già configurato.');
  if(!('Notification'in window)||!('serviceWorker'in navigator)||!('PushManager'in window))throw Error('Questo dispositivo non supporta notifiche push web.');
  if(await Notification.requestPermission()!=='granted')throw Error('Consenti le notifiche nelle impostazioni di Android/Chrome.');
  let p=null;try{p=JSON.parse(localStorage.getItem('myplants:push-device')||'null')}catch{}
  if(p&&p.owner!==owner)throw Error('È attivo un altro profilo: non modifico la sua iscrizione.');
  const config=await reminderCall(connection,{op:'config'}),result=await reminderCall(connection,{op:'calendar-state'});
  const reg=await navigator.serviceWorker.register('/my-plants/sw.js',{scope:'/my-plants/',updateViaCache:'none'});let sub=await reg.pushManager.getSubscription();
  if(p&&!result.calendar&&sub){$('push-status').textContent='✓ Notifiche già attive. Apri My Plants per allineare il calendario e abilitare Amara.';return}
  if(sub?.expirationTime!=null&&sub.expirationTime<=Date.now()){await sub.unsubscribe();sub=null;}
  const key=Uint8Array.from(atob(config.publicKey.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(config.publicKey.length/4)*4,'=')),x=>x.charCodeAt(0));
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
  const preferred=Number(localStorage.getItem('myhome:preferred-push-hour')||8),hour=result.calendar?.hour??p?.hour??(preferred>=0&&preferred<=23?preferred:8);
  p={owner,device:p?.device||crypto.randomUUID(),hour};
  await reminderCall(connection,{op:'save',device:p.device,supportsAmara:true,owner,hour,zone:result.calendar?.zone||'Europe/Rome',tasks:result.calendar?.tasks||[],subscription:sub.toJSON()});
  await (await caches.open('plant-notification-actions-v1')).put(new URL('/my-plants/notification-action/owner',location.origin),new Response(owner));
  localStorage.setItem('myplants:push-device',JSON.stringify(p));
  $('push-status').textContent='✓ Dispositivo registrato per My Plants e Vita di Amara. Apri Vita di Amara per il primo allineamento.';
 }catch(e){$('push-status').textContent=e.message||'Attivazione non riuscita.'}finally{b.disabled=false}
}
$('enable-push').onclick=()=>void enableSharedPush();
async function checkSharedPush(){try{const owner=localStorage.getItem(PSESSION),p=JSON.parse(localStorage.getItem('myplants:push-device')||'null');const reg=await navigator.serviceWorker.getRegistration('/my-plants/');const sub=await reg?.pushManager.getSubscription();$('push-status').textContent=Notification.permission==='granted'&&p?.owner===owner&&owner&&sub?'My Plants e Vita di Amara: iscrizione presente su questo dispositivo. Tocca Verifica / attiva per confermarla sul servizio.':'My Plants e Vita di Amara: notifiche da attivare su questo dispositivo.'}catch{$('push-status').textContent='My Plants e Vita di Amara: verifica non disponibile.'}}
function showBudgetStatus(v){if(!v)return;const d=new Date(v.at).toLocaleString('it-IT',{dateStyle:'short',timeStyle:'short'});$('budget-status').textContent=(v.permission==='granted'&&v.registered?(v.allEnabled?'✓ Tutti gli avvisi Budgeting attivi.':'Budgeting registrato: alcuni avvisi disattivati.'):'Budgeting: notifiche non ancora attive su questo dispositivo.')+' Ultima verifica: '+d;}
try{showBudgetStatus(JSON.parse(localStorage.getItem(budgetStatusKey)||'null'))}catch{}
function startBudgetSetup(enableAll=false){
 const nonce=crypto.randomUUID(),child=window.open(BUDGET+'/?myhomeSetup='+encodeURIComponent(nonce),'myhome-budgeting-setup');
 if(!child){$('budget-status').textContent='Il browser ha bloccato l’apertura. Consenti la finestra o apri Budgeting dal menu.';return}
 const receive=e=>{if(e.origin!==BUDGET||e.source!==child||e.data?.nonce!==nonce)return;
  if(e.data.type==='myhome-budget-ready-v1'){const c=C.parseConnection(localStorage.getItem('my-home:backup-config-v1'),true);child.postMessage({type:'myhome-budget-config-v1',nonce,config:c,enableAll},BUDGET)}
  if(e.data.type==='myhome-budget-configured-v1'){$('budget-status').textContent='Budgeting collegato: verifica degli avvisi in corso…';}
  if(e.data.type==='myhome-budget-notifications-v1'){const v={at:Date.now(),registered:e.data.registered===true,allEnabled:e.data.allEnabled===true,permission:['granted','denied','default','unsupported'].includes(e.data.permission)?e.data.permission:'unsupported'};try{localStorage.setItem(budgetStatusKey,JSON.stringify(v))}catch{}showBudgetStatus(v)}
 };window.addEventListener('message',receive);setTimeout(()=>window.removeEventListener('message',receive),300000);
 $('budget-status').textContent='Budgeting aperto: accedi e, se richiesto, conferma le notifiche nel suo pannello.';
}
$('budget-connect').onclick=()=>startBudgetSetup(false);
$('enable-all-push').onclick=()=>{startBudgetSetup(true);void enableSharedPush()};
void checkSharedPush();
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installedPrompt=e;$('install-home').hidden=false});
$('install-home').onclick=async()=>{if(installedPrompt){await installedPrompt.prompt();installedPrompt=null;$('install-home').hidden=true}};
$('check-updates').onclick=async()=>{
 const b=$('check-updates');b.disabled=true;try{
 const res=await fetch('./release.json',{cache:'no-store'});if(!res.ok)throw Error();const v=await res.json();
 const regs=await navigator.serviceWorker.getRegistrations();const ours=regs.filter(r=>['/my-home/','/my-plants/','/amara/'].includes(new URL(r.scope).pathname));
 const outcomes=await Promise.allSettled(ours.map(r=>r.update()));
 $('update-status').textContent='Versione comune '+v.version+' · '+outcomes.filter(x=>x.status==='fulfilled').length+' app locali controllate. Riapri le app per applicare le nuove versioni; Budgeting si aggiorna dal suo sito.';
 }catch{$('update-status').textContent='Controllo non disponibile: verifica la connessione.'}finally{b.disabled=false}
};
void inventory().catch(()=>{$('setup-inventory').textContent='Verifica configurazioni non disponibile.'});
})();

