/* One portable, password-protected setup package. Only allowlisted configuration,
   never cookies, tokens for Google sessions, data archives, or push device IDs. */
(function(root){
'use strict';
const textEncoder=new TextEncoder(),textDecoder=new TextDecoder(),FORMAT='my-home-device-setup',VERSION=1,ITERATIONS=600000;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),MAX=24*1024*1024;
const KEYS=['my-home:firebase-web-key','myhome.nas.config.v1','my-home:backup-config-v1','myhome.files.token.v1','myhome.files.view.v1','amara-ui-theme','myplants-theme','myplants-grid-columns'];
const id=v=>typeof v==='string'&&/^[\w-]{1,120}$/.test(v);
const email=v=>typeof v==='string'&&v.length<=250&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const token=v=>typeof v==='string'&&/^[-_A-Za-z0-9]{32,512}$/.test(v);
const safeName=v=>typeof v==='string'&&v.length<=150&&!/[\x00-\x1f\\/]/.test(v);
const raw=v=>typeof v==='string'&&v.length<=150000;
function tailscale(value,backup=false){try{const u=new URL(value);return u.protocol==='https:'&&u.hostname.endsWith('.ts.net')&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash&&(backup?u.port==='8443':!u.port||['10000','8443'].includes(u.port))}catch{return false}}
function parseConnection(value,backup=false){try{const c=JSON.parse(value);return c&&tailscale(c.url,backup)&&token(c.token)?{url:new URL(c.url).origin,token:c.token}:null}catch{return null}}
function privateLink(value){try{const u=new URL(value),code=new URLSearchParams(u.hash.slice(1)).get('key');return u.protocol==='https:'&&/^my-plants-reminders\.[a-z0-9-]+\.workers\.dev$/i.test(u.hostname)&&!u.port&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&/^[-\w]{43}$/.test(code||'')?{url:u.origin+'/',code}:null}catch{return null}}
function validSetting(k,v){if(!raw(v))return false;
 if(k==='my-home:firebase-web-key')return /^[\w-]{20,100}$/.test(v);
 if(k==='myhome.nas.config.v1')return !!parseConnection(v);
 if(k==='my-home:backup-config-v1')return !!parseConnection(v,true);
 if(k==='myhome.files.token.v1')return token(v);
 if(k==='myhome.files.view.v1')return ['grid','list','compact'].includes(v);
 if(k==='amara-ui-theme'||k==='myplants-theme')return ['light','dark','auto'].includes(v);
 if(k==='myplants-grid-columns')return ['2','3'].includes(v);
 if(k.startsWith('myhome.files.design.v1:')){try{const u=new URL(k.slice('myhome.files.design.v1:'.length)),p=JSON.parse(v);return u.protocol==='https:'&&u.hostname.endsWith('.ts.net')&&u.port==='8443'&&u.pathname==='/myhome-api'&&p&&typeof p.folders==='object'&&typeof p.orders==='object'}catch{return false}}
 if(k.startsWith('myphotos.manual-covers.v1:')){try{return tailscale(k.slice('myphotos.manual-covers.v1:'.length))&&Array.isArray(JSON.parse(v))}catch{return false}}
 return false;
}
function profileRow(row,app){if(!row||!email(row.email)||typeof row.salt!=='string'||row.salt.length<16||row.salt.length>256||typeof row.hash!=='string'||!/^[a-f0-9]{64}$/i.test(row.hash))return null;
 const common={email:row.email,salt:row.salt,hash:row.hash};
 if(app==='plants'){if(!id(row.id)||typeof row.onboarded!=='boolean')return null;const p={...common,id:row.id,onboarded:row.onboarded,legacy:false};
  for(const k of ['title','tagline','palette','theme','apiKey'])if(typeof row[k]==='string'&&row[k].length<=512)p[k]=row[k];
  return p;
 }
 if(!id(row.dbName)||!/^amara-(?:diary-|life-diary-v1$)/.test(row.dbName))return null;
 return {...common,dbName:row.dbName,createdAt:typeof row.createdAt==='string'?row.createdAt.slice(0,40):''};
}
function basicDog(p){if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.length>150)return null;const result={id:'profile',name:p.name,photo:null};for(const k of ['birth','adoption','breed','note','greeting','scenery'])if(typeof p[k]==='string'&&p[k].length<=1000)result[k]=p[k];return result}
// Store only the public identifiers needed by the native Amara widget.
function widgetConfig(value){
 if(!value||value.project_info?.project_id!=='my-home-bfc89'||!Array.isArray(value.client))throw Error('Scegli google-services.json del progetto Firebase My Home.');
 const c=value.client.find(x=>x?.client_info?.android_client_info?.package_name==='it.nenes.amara.widget');
 if(!c)throw Error('Il file non contiene la configurazione Android del widget di Amara.');
 const appId=c.client_info.mobilesdk_app_id,key=c.api_key?.[0]?.current_key;
 const candidates=[...(Array.isArray(c.oauth_client)?c.oauth_client:[]),...(Array.isArray(c.services?.appinvite_service?.other_platform_oauth_client)?c.services.appinvite_service.other_platform_oauth_client:[])];
 const web=candidates.find(x=>x?.client_type===3&&typeof x.client_id==='string'&&/^[0-9A-Za-z-]{1,180}\.apps\.googleusercontent\.com$/.test(x.client_id));
 if(typeof appId!=='string'||!/^1:\d+:android:[a-f0-9]{6,128}$/i.test(appId)||typeof key!=='string'||!/^[-_A-Za-z0-9]{20,100}$/.test(key)||!web)throw Error('Configurazione del widget incompleta. Scarica nuovamente google-services.json da Firebase.');
 return {project_info:{project_id:'my-home-bfc89'},client:[{client_info:{mobilesdk_app_id:appId,android_client_info:{package_name:'it.nenes.amara.widget'}},api_key:[{current_key:key}],oauth_client:[{client_type:3,client_id:web.client_id}]}]};
}
function validatePayload(p){
 if(!p||p.format!==FORMAT||p.version!==VERSION||typeof p.created!=='string'||!p.settings||typeof p.settings!=='object'||Array.isArray(p.settings)||Object.keys(p.settings).length>100)throw Error('Pacchetto non valido.');
 for(const [k,v] of Object.entries(p.settings))if(!validSetting(k,v))throw Error('Configurazione non valida.');
 const result={format:FORMAT,version:VERSION,created:p.created,settings:{...p.settings},profiles:{},widgets:[]};
 if(p.profiles?.plants){const x=p.profiles.plants,a=profileRow(x.account,'plants');if(!a||typeof x.cloud!=='boolean'||x.link&&!privateLink(x.link))throw Error('Profilo My Plants non valido.');result.profiles.plants={account:a,cloud:x.cloud,link:x.link||'',hour:Number.isInteger(x.hour)&&x.hour>=0&&x.hour<=23?x.hour:8}}
 if(p.profiles?.amara){const x=p.profiles.amara,a=profileRow(x.account,'amara'),profile=basicDog(x.profile);if(!a||!profile||typeof x.cloud!=='boolean')throw Error('Profilo Amara non valido.');result.profiles.amara={account:a,profile,cloud:x.cloud}}
 if(p.ha){if(!id(p.ha.uid)||typeof p.ha.base!=='string'||!tailscale(p.ha.base)||typeof p.ha.token!=='string'||p.ha.token.length<32||p.ha.token.length>4096)throw Error('Collegamento Smart Home non valido.');result.ha={uid:p.ha.uid,base:p.ha.base,token:p.ha.token}}
 if(p.widgetConfig!==undefined&&p.widgetConfig!==null)result.widgetConfig=widgetConfig(p.widgetConfig);
 if(!Array.isArray(p.widgets)||p.widgets.length>3)throw Error('Widget non validi.');
 let size=0;for(const w of p.widgets){if(!safeName(w.name)||!w.name.toLowerCase().endsWith('.apk')||typeof w.data!=='string'||!/^UEsDB[A-Za-z0-9+/=]+$/.test(w.data))throw Error('Widget APK non valido.');size+=w.data.length;if(size>MAX)throw Error('Widget troppo grandi.');result.widgets.push({name:w.name,data:w.data})}
 return result;
}
function toBase64(bytes){const arr=new Uint8Array(bytes);let str='';for(let i=0;i<arr.length;i+=8192)str+=String.fromCharCode(...arr.subarray(i,i+8192));return btoa(str)}
function fromBase64(s,max=MAX*2){if(typeof s!=='string'||s.length>max||!/^[A-Za-z0-9+/=]+$/.test(s))throw Error('Archivio cifrato non valido.');return Uint8Array.from(atob(s),x=>x.charCodeAt(0))}
async function derive(password,salt){if(typeof password!=='string'||password.length<12||password.length>256)throw Error('Usa una frase di recupero di almeno 12 caratteri.');const input=await crypto.subtle.importKey('raw',textEncoder.encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:ITERATIONS,hash:'SHA-256'},input,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(payload,password){const checked=validatePayload(payload),salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await derive(password,salt),plain=textEncoder.encode(JSON.stringify(checked));if(plain.length>MAX)throw Error('Pacchetto troppo grande.');const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:textEncoder.encode(FORMAT+':1')},key,plain);return {format:FORMAT+'-encrypted',version:VERSION,salt:toBase64(salt),iv:toBase64(iv),ciphertext:toBase64(cipher)}}
async function open(envelope,password){if(!envelope||envelope.format!==FORMAT+'-encrypted'||envelope.version!==VERSION)throw Error('File My Home non valido.');const salt=fromBase64(envelope.salt,128),iv=fromBase64(envelope.iv,128);if(salt.length!==16||iv.length!==12)throw Error('File My Home non valido.');const key=await derive(password,salt);let decoded;try{decoded=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:textEncoder.encode(FORMAT+':1')},key,fromBase64(envelope.ciphertext,MAX*2))}catch{throw Error('Frase di recupero errata o file alterato.')}return validatePayload(JSON.parse(textDecoder.decode(decoded)))}
function collectSettings(storage){const out={};for(let i=0;i<storage.length;i++){const k=storage.key(i);if(!KEYS.includes(k)&&!k?.startsWith('myhome.files.design.v1:')&&!k?.startsWith('myphotos.manual-covers.v1:'))continue;const v=storage.getItem(k);if(validSetting(k,v))out[k]=v}return out}
function restoreSettings(storage,settings){const result={saved:[],kept:[]};for(const [k,v] of Object.entries(settings)){if(!validSetting(k,v))throw Error('Configurazione non valida.');const old=storage.getItem(k);if(old&&old!==v){result.kept.push(k);continue}if(!old){storage.setItem(k,v);result.saved.push(k)}}return result}
// Unique local recovery phrase, not published or included in the encrypted package.
function generateRecoveryPhrase(){const bytes=crypto.getRandomValues(new Uint8Array(16));return 'MyHome-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')}
function mergeWidgetFiles(previous,incoming){const files=[...previous];for(const f of incoming){if(!safeName(f.name)||!f.name.toLowerCase().endsWith('.apk')||!Number.isFinite(f.size)||f.size<=0||f.size>16*1024*1024)throw Error('Scegli APK validi fino a 16 MB.');const i=files.findIndex(old=>old.name===f.name);if(i>=0)files[i]=f;else files.push(f)}if(files.length>3||files.reduce((sum,f)=>sum+f.size,0)>16*1024*1024)throw Error('Puoi includere fino a 3 APK, per un totale di 16 MB.');return files}
root.MyHomeSetupCore={generateRecoveryPhrase,mergeWidgetFiles,widgetConfig,FORMAT,VERSION,MAX,KEYS,validSetting,parseConnection,privateLink,profileRow,basicDog,validatePayload,toBase64,fromBase64,seal,open,collectSettings,restoreSettings,id,email,tailscale};
})(typeof window==='undefined'?globalThis:window);

