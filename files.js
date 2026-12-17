(()=>{
'use strict';
const $=id=>document.getElementById(id), key='myhome.files.token.v1', monitor='myhome.nas.config.v1';
let base='',token='',items=[],folder='',selected=null,dest='',operation='',generation=0,viewGen=0,viewItem=null,pdfPage=1,pdfPages=0,blobUrl='',busy=false;
const viewKey='myhome.files.view.v1', viewModes=['grid','list','compact'];
const fileArt={raw:['sage','RAW'],pdf:['rose','PDF'],image:['sky','🖼️'],audio:['violet','♪'],video:['violet','▶'],text:['sage','✎'],file:['sand','✦']};
let viewMode='grid';
try{const saved=localStorage.getItem(viewKey);if(viewModes.includes(saved))viewMode=saved}catch{}
function artwork(f){
  if(f.kind!=='folder')return fileArt[f.kind]||fileArt.file;
  const n=f.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(/cestin|trash/.test(n))return ['rose','♲'];
  if(/ricevut|download|inbox/.test(n))return ['sky','↓'];
  if(/foto|photo|immagin|ricord/.test(n))return ['sage','📸'];
  if(/video|film|cinema/.test(n))return ['violet','▶'];
  if(/music|audio|canzon/.test(n))return ['violet','♪'];
  if(/documen|lavor|730|fattur|bollett|cedolin/.test(n))return ['sand','✎'];
  if(/amara|cane/.test(n))return ['rose','🐾'];
  if(/piant|plant|giardin/.test(n))return ['sage','🌿'];
  if(/casa|home|famigli/.test(n))return ['sage','⌂'];
  if(/viagg|vacanz|travel/.test(n))return ['sky','✈'];
  const colors=['sand','sage','sky','rose','violet'];let hash=0;for(const c of n)hash=(hash+c.codePointAt(0))%colors.length;
  return [colors[hash],'✦'];
}
function setView(mode){if(!viewModes.includes(mode))return;viewMode=mode;$('items').dataset.view=mode;for(const b of document.querySelectorAll('.view-switch [data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===mode));try{localStorage.setItem(viewKey,mode)}catch{}}

const text=(el,v)=>el.textContent=v;
const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b};
const message=s=>text($('status'),s||'');
function connection(){try{const c=JSON.parse(localStorage.getItem(monitor));const u=new URL(c.url);if(u.protocol!=='https:'||!u.hostname.endsWith('.ts.net')||u.username||u.password||u.pathname!=='/'||u.hash||u.search)throw Error();u.port='8443';base=u.origin+'/myhome-api';token=localStorage.getItem(key)||''}catch{base='';token=''}}
function query(p){return new URLSearchParams(p).toString()}
async function request(route,params={},options={}){if(!base||!token)throw Error('Configura il collegamento privato');const url=base+route+(Object.keys(params).length?'?'+query(params):'');const r=await fetch(url,{...options,headers:{Authorization:'Bearer '+token,...options.headers},credentials:'omit',cache:'no-store',redirect:'error'});if(!r.ok){let detail;try{detail=(await r.json()).error}catch{}throw Error(detail||('Errore '+r.status))}return r}
const get=async(route,p)=> (await request(route,p)).json();
const mutate=async x=>(await request('/action',{}, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(x)})).json();
function state(){return history.state?.myHomeFiles||{step:0,folder:'',preview:null}}
function navigate(p,preview=null){const s=state();history.pushState({...history.state,myHomeFiles:{step:s.step+1,folder:p,preview}},'');renderRoute()}
function crumbs(el,p,fn){el.replaceChildren(button('⌂',()=>fn('')));let parts=[];for(const part of p.split('/').filter(Boolean)){parts.push(part);const target=parts.join('/');el.append(button(part,()=>fn(target)))}}
const human=n=>n<1024?n+' B':n<1024**2?(n/1024).toFixed(1)+' KB':n<1024**3?(n/1024**2).toFixed(1)+' MB':(n/1024**3).toFixed(2)+' GB';
const tones={sand:'Sabbia',sage:'Salvia',sky:'Azzurro',rose:'Rosa',violet:'Lilla',orange:'Terracotta',teal:'Petrolio'};
let organizing=false,picked='',designTone='',coverObserver=null,coverEpoch=0,coverQueue=[],coverRunning=false,coverURLs=[],infoGen=0;
const prefKey=()=> 'myhome.files.design.v1:'+base;
function prefs(){try{const p=JSON.parse(localStorage.getItem(prefKey()));return p&&p.folders&&p.orders?p:{folders:{},orders:{}}}catch{return {folders:{},orders:{}}}}
function savePrefs(p){try{localStorage.setItem(prefKey(),JSON.stringify(p))}catch{alert('Impossibile salvare le preferenze su questo dispositivo')}}
const pkey=p=>'p:'+p;
const folderPref=p=>prefs().folders[pkey(p)]||{};
function editPref(path,changes){const p=prefs();p.folders[pkey(path)]={...p.folders[pkey(path)],...changes};savePrefs(p)}
const technical=f=>f.name.startsWith('._')||f.name==='.DS_Store';
function clearCovers(){coverEpoch++;coverObserver?.disconnect();coverObserver=null;coverQueue=[];for(const u of coverURLs)URL.revokeObjectURL(u);coverURLs=[]}
async function runCovers(){if(coverRunning)return;coverRunning=true;try{while(coverQueue.length){const {f,icon,epoch}=coverQueue.shift();if(epoch!==coverEpoch)continue;try{const preferred=folderPref(f.path).cover;const b=await (await request('/folder-cover',{path:f.path,...(preferred?{preferred}:{})})).blob();if(epoch!==coverEpoch)continue;const url=URL.createObjectURL(b);coverURLs.push(url);const img=document.createElement('img');img.src=url;img.alt='';img.className='folder-cover';icon.append(img);icon.classList.add('has-cover')}catch{}}}finally{coverRunning=false}}
function observeCover(f,icon){if(typeof IntersectionObserver==='undefined'||f.name==='Cestino')return;if(!coverObserver)coverObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){coverObserver.unobserve(entry.target);coverQueue.push(entry.target.coverJob)}runCovers()},{rootMargin:'100px'});icon.coverJob={f,icon,epoch:coverEpoch};coverObserver.observe(icon)}
function ordered(dirs){const order=prefs().orders[pkey(folder)]||[];const ranks=new Map(order.map((v,i)=>[v,i]));return dirs.slice().sort((a,b)=>(ranks.get(a.path)??1e9)-(ranks.get(b.path)??1e9))}
function organizeTap(f){if(!picked){picked=f.path;showItems();return}if(picked===f.path){picked='';showItems();return}const p=prefs(),order=ordered(items.filter(x=>x.kind==='folder'&&!technical(x))).map(x=>x.path).filter(x=>x!==picked);order.splice(order.indexOf(f.path),0,picked);p.orders[pkey(folder)]=order;p.folders[pkey(picked)]={...p.folders[pkey(picked)],group:p.folders[pkey(f.path)]?.group||''};savePrefs(p);picked='';showItems()}
function organizeEnd(){if(!picked)return;const p=prefs(),order=ordered(items.filter(x=>x.kind==='folder'&&!technical(x))).map(x=>x.path).filter(x=>x!==picked);order.push(picked);p.orders[pkey(folder)]=order;savePrefs(p);picked='';showItems()}
function showDesign(f){selected=f;const pref=folderPref(f.path);designTone=pref.tone||'';text($('design-title'),f.name);$('group-name').value=pref.group||'';$('auto-cover').hidden=!pref.cover;renderPalette();$('folder-design').showModal()}
function renderPalette(){$('palette').replaceChildren();for(const [tone,label] of [['','Auto'],...Object.entries(tones)]){const b=button(label,()=>{designTone=tone;renderPalette()});b.dataset.tone=tone;b.setAttribute('aria-pressed',String(tone===designTone));$('palette').append(b)}}
function infoFields(f){const rows=[['Nome',f.name],['Tipo',f.kind==='folder'?'Cartella':(f.extension||f.name.split('.').pop()).toUpperCase()],['Percorso','My Home NAS / '+f.path],['Ultima modifica',new Date(f.modified*1000).toLocaleString('it-IT')]];if(f.kind!=='folder')rows.splice(2,0,['Dimensione',human(f.size)+' ('+f.size.toLocaleString('it-IT')+' byte)']);if(Number(f.duration)>0){const t=Math.round(Number(f.duration));rows.push(['Durata',Math.floor(t/60)+':'+String(t%60).padStart(2,'0')])}for(const st of f.streams||[]){if(st.codec_name)rows.push([st.codec_type==='video'?'Codec video':st.codec_type==='audio'?'Codec audio':'Codec',st.codec_name]);if(st.width&&st.height)rows.push(['Risoluzione',st.width+' × '+st.height])}const dl=$('info-details');dl.replaceChildren();for(const [k,v] of rows){const dt=document.createElement('dt'),dd=document.createElement('dd');text(dt,k);text(dd,v);dl.append(dt,dd)}}
async function showInfo(f){const id=++infoGen;infoFields(f);$('file-info').showModal();try{const data=await get('/info',{path:f.path});if(id===infoGen&&$('file-info').open)infoFields({...f,...data})}catch{}}
function starState(){const f=viewItem,pic=f&&['image','raw'].includes(f.kind),parents=pic?f.path.split('/').slice(0,-1):[];$('view-star').hidden=!parents.length;text($('view-star'),parents.some((_,i)=>folderPref(parents.slice(0,i+1).join('/')).cover===f.path)?'★':'☆')}
function chooseCover(){if(!viewItem)return;const f=viewItem,parts=f.path.split('/').slice(0,-1);$('cover-options').replaceChildren();for(let i=parts.length;i>0;i--){const path=parts.slice(0,i).join('/'),active=folderPref(path).cover===f.path;$('cover-options').append(button((active?'★ ':'☆ ')+parts[i-1]+(active?' · rimuovi':''),()=>{editPref(path,{cover:active?'':f.path});$('cover-choice').close();starState();showItems()}))}$('cover-choice').showModal()}
function makeEntry(f){
  const row=document.createElement('div');row.className='entry';row.dataset.kind=f.kind;
  const [tone,symbol]=artwork(f);row.dataset.tone=f.kind==='folder'?(folderPref(f.path).tone||tone):tone;if(picked===f.path)row.dataset.picked='true';
  const open=button('',()=>f.kind==='folder'?(organizing?organizeTap(f):navigate(f.path)):navigate(folder,f));open.className='entry-open';open.title=f.name;
  const icon=document.createElement('span');icon.className='entry-icon';icon.setAttribute('aria-hidden','true');
  const charm=document.createElement('span');charm.className='charm';if(symbol==='PDF'||symbol==='RAW')charm.classList.add('pdf-mark');text(charm,symbol);icon.append(charm);if(f.kind==='folder')observeCover(f,icon);
  const info=document.createElement('span');info.className='entry-copy';
  const title=document.createElement('strong');text(title,f.name);
  const meta=document.createElement('small');text(meta,f.kind==='folder'?'Cartella':human(f.size));
  const date=document.createElement('span');date.className='date';text(date,' · '+new Date(f.modified*1000).toLocaleDateString('it-IT'));meta.append(date);
  info.append(title,meta);open.append(icon,info);
  const more=button('⋯',()=>{selected=f;text($('action-title'),f.name);$('design').hidden=f.kind!=='folder';$('download').disabled=f.kind==='folder';$('copy').disabled=f.kind==='folder';$('actions').showModal()});
  more.className='menu';more.setAttribute('aria-label','Azioni per '+f.name);row.append(open,more);return row;
}
function showItems(){
  clearCovers();const term=$('filter').value.trim().toLowerCase(),all=items.filter(x=>!technical(x)&&x.name.toLowerCase().includes(term)),dirs=ordered(all.filter(x=>x.kind==='folder')),files=all.filter(x=>x.kind!=='folder');
  const list=$('items');list.replaceChildren();
  text($('item-count'),dirs.length+' '+(dirs.length===1?'cartella':'cartelle')+' · '+files.length+' file');
  const groups=new Map();for(const f of dirs){const label=folderPref(f.path).group||'Cartelle';if(!groups.has(label))groups.set(label,[]);groups.get(label).push(f)}
  $('organize-status').hidden=!organizing;text($('organize-status'),picked?'Tocca la cartella davanti alla quale vuoi posizionarla.':'Tocca una cartella per riordinarla, ⋯ per colore o gruppo.');if(picked)$('organize-status').append(button('In fondo',organizeEnd));
  for(const [label,group] of [...groups,['File',files]])if(group.length){
    const h=document.createElement('h2');h.className='group-title';text(h,label);list.append(h,...group.map(makeEntry));
  }
  if(!all.length){const e=document.createElement('p');e.className='empty';const illustration=document.createElement('span');illustration.setAttribute('aria-hidden','true');text(illustration,term?'🔎':'📂');e.append(illustration,document.createTextNode(term?'Nessun risultato':'Cartella vuota'));list.append(e)}
}
async function loadFolder(p){const id=++generation;if(folder!==p){picked='';organizing=false;text($('organize'),'✦ Organizza');$('organize').setAttribute('aria-pressed','false')}clearCovers();folder=p;crumbs($('crumbs'),folder,target=>{if(target!==folder){const delta=folder.split('/').filter(Boolean).length-target.split('/').filter(Boolean).length;if(delta>0&&state().step>=delta)history.go(-delta);else navigate(target)}});$('filter').value='';items=[];$('items').replaceChildren();text($('item-count'),'');message('Caricamento…');try{const data=await get('/list',{path:p});if(id!==generation)return;items=data.items;showItems();message('')}catch(e){if(id===generation)message(e.message+' — verifica Tailscale e il servizio NAS.')}}
function resetPreview(){viewGen++;if(blobUrl){URL.revokeObjectURL(blobUrl);blobUrl=''}$('view-body').replaceChildren();$('view-body').classList.remove('zoomed');$('page-controls').hidden=true;viewItem=null;$('view-star').hidden=true}
function verror(s){const p=document.createElement('p');p.className='viewer-error';text(p,s);$('view-body').replaceChildren(p)}
async function ticket(f,download){const t=await get('/ticket',{path:f.path,download:download?'1':'0'});return base+'/content?'+query({ticket:t.ticket})}
async function download(f){try{const url=await ticket(f,true);const a=document.createElement('a');a.href=url;a.rel='noreferrer';a.download=f.name;a.click()}catch(e){alert(e.message)}}
async function page(n){const id=++viewGen;pdfPage=n;const f=viewItem;try{const b=await (await request('/pdf',{path:f.path,page:n})).blob();if(id!==viewGen)return;if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl=URL.createObjectURL(b);const im=new Image();im.src=blobUrl;im.alt='Pagina '+n;im.className='pdf-page';$('view-body').replaceChildren(im);text($('page-label'),n+' / '+pdfPages);$('page-prev').disabled=n===1;$('page-next').disabled=n===pdfPages;$('page-controls').hidden=false}catch(e){if(id===viewGen)verror(e.message)}}
function zoomPhoto(url,label,id){
  const stage=document.createElement('div');stage.className='photo-stage';stage.setAttribute('aria-label','Foto: pizzica con due dita o tocca due volte per ingrandire');
  const img=new Image();img.src=url;img.alt=label;img.draggable=false;stage.append(img);
  const badge=button('1×',()=>{scale=1;x=y=0;update()});badge.className='zoom-reset';badge.setAttribute('aria-label','Ripristina zoom');stage.append(badge);
  const points=new Map();let scale=1,x=0,y=0,gesture=null,lastTap=null,down=null;
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const xy=e=>({x:e.clientX,y:e.clientY});
  const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function center(){const r=stage.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}
  function update(){const r=stage.getBoundingClientRect(),bx=Math.max(0,(img.clientWidth*scale-r.width)/2),by=Math.max(0,(img.clientHeight*scale-r.height)/2);x=clamp(x,-bx,bx);y=clamp(y,-by,by);img.style.transform='translate(-50%, -50%) translate('+x+'px,'+y+'px) scale('+scale+')';text(badge,scale.toFixed(1).replace('.0','')+'×')}
  function capture(){const a=[...points.values()];if(a.length>=2){const m=mid(a[0],a[1]);gesture={distance:Math.max(1,dist(a[0],a[1])),mid:m,scale,x,y};lastTap=null;down=null}else if(a.length===1){gesture={one:a[0],x,y}}else gesture=null}
  stage.addEventListener('pointerdown',e=>{if(e.target===badge||e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();stage.setPointerCapture(e.pointerId);points.set(e.pointerId,xy(e));if(points.size===1)down={...xy(e),time:Date.now()};capture()});
  stage.addEventListener('pointermove',e=>{if(!points.has(e.pointerId))return;points.set(e.pointerId,xy(e));const a=[...points.values()];if(a.length>=2&&gesture?.distance){const m=mid(a[0],a[1]),c=center();scale=clamp(gesture.scale*dist(a[0],a[1])/gesture.distance,1,6);const ratio=scale/gesture.scale;x=m.x-c.x-(gesture.mid.x-c.x-gesture.x)*ratio;y=m.y-c.y-(gesture.mid.y-c.y-gesture.y)*ratio;update()}else if(a.length===1&&gesture?.one){x=gesture.x+a[0].x-gesture.one.x;y=gesture.y+a[0].y-gesture.one.y;update()}});
  function end(e,cancel=false){if(!points.has(e.pointerId))return;const was=points.size;points.delete(e.pointerId);if(!cancel&&was===1&&down&&dist(down,xy(e))<13&&Date.now()-down.time<260){const p={...xy(e),time:Date.now()};if(lastTap&&p.time-lastTap.time<330&&dist(lastTap,p)<34){const c=center(),next=scale>1?1:2.5,ratio=next/scale;x=p.x-c.x-(p.x-c.x-x)*ratio;y=p.y-c.y-(p.y-c.y-y)*ratio;scale=next;lastTap=null;update()}else lastTap=p}else if(was===1)lastTap=null;down=null;capture()}
  stage.addEventListener('pointerup',e=>end(e));stage.addEventListener('pointercancel',e=>end(e,true));
  stage.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();scale=clamp(scale*(e.deltaY<0?1.18:.85),1,6);update()},{passive:false});
  img.onerror=()=>{if(id===viewGen)verror('Impossibile visualizzare questa foto. Puoi scaricare l’originale.')};img.onload=update;
  $('view-body').replaceChildren(stage);
}
function nativeVideo(f,url,id){
  const el=document.createElement('video');el.controls=true;el.playsInline=true;el.preload='metadata';el.src=url;el.referrerPolicy='no-referrer';
  let fallbackStarted=false;const fallback=()=>{if(fallbackStarted||id!==viewGen)return;fallbackStarted=true;el.pause();el.removeAttribute('src');el.load();compatibleVideo(f,id)};
  el.onerror=fallback;const opt=button('Anteprima compatibile',fallback);opt.className='compat-button';$('view-body').replaceChildren(el,opt);
}
async function compatibleVideo(f,id){
  verror('Preparazione anteprima compatibile (fino a 60 secondi)…');
  try{const b=await (await request('/video-preview',{path:f.path})).blob();if(id!==viewGen)return;if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl=URL.createObjectURL(b);
    const el=document.createElement('video');el.controls=true;el.playsInline=true;el.preload='metadata';el.src=blobUrl;
    el.onerror=()=>{if(id===viewGen)verror('Questo video non è riproducibile. Puoi scaricare l’originale.')};
    const note=document.createElement('small');text(note,'Anteprima compatibile · primi 60 secondi al massimo');$('view-body').replaceChildren(el,note);
  }catch(e){if(id===viewGen){verror(e.message+' — puoi scaricare l’originale.');const retry=button('Riprova anteprima',()=>compatibleVideo(f,id));retry.className='compat-button';$('view-body').append(retry)}}
}
async function preview(f){
  resetPreview();viewItem=f;starState();$('viewer').hidden=false;text($('view-name'),f.name);verror('Caricamento…');const id=++viewGen;
  try{
    if(f.kind==='pdf'){const result=await get('/pdf',{path:f.path});if(id!==viewGen)return;pdfPages=result.pages;await page(1);return}
    if(f.kind==='raw'){const b=await (await request('/raw-preview',{path:f.path})).blob();if(id!==viewGen)return;blobUrl=URL.createObjectURL(b);zoomPhoto(blobUrl,f.name,id);return}
    if(f.kind==='image'){const url=await ticket(f,false);if(id!==viewGen)return;zoomPhoto(url,f.name,id);return}
    if(f.kind==='video'){if(!/\.(mp4|m4v|mov|webm|ogv|3gp)$/i.test(f.name)){await compatibleVideo(f,id);return}const url=await ticket(f,false);if(id!==viewGen)return;nativeVideo(f,url,id);return}
    if(f.kind==='audio'){const url=await ticket(f,false);if(id!==viewGen)return;const el=document.createElement('audio');el.src=url;el.referrerPolicy='no-referrer';el.controls=true;el.preload='metadata';el.onerror=()=>{if(id===viewGen)verror('Formato non riproducibile su questo dispositivo. Puoi scaricarlo.')};$('view-body').replaceChildren(el);return}
    if(f.kind==='text'){const result=await get('/text',{path:f.path});if(id!==viewGen)return;const area=document.createElement('textarea');area.value=result.text;const save=button('Salva modifiche',async()=>{if(!confirm('Salvare le modifiche al file?'))return;try{await mutate({op:'text',path:f.path,text:area.value,revision:result.revision});await preview(f)}catch(e){alert(e.message)}});$('view-body').replaceChildren(area,save);return}
    verror('Anteprima non disponibile per questo formato. Puoi scaricare il file.')
  }catch(e){if(id===viewGen)verror(e.message)}
}
function renderRoute(){const s=state();if(!$('browser').hidden&&folder!==s.folder)loadFolder(s.folder);if(s.preview){if(viewItem?.path!==s.preview.path)preview(s.preview)}else{resetPreview();$('viewer').hidden=true}}
async function perform(x){if(busy)return;busy=true;try{await mutate(x);if(x.op==='rename'||x.op==='move'){const old=x.path,next=x.op==='rename'?[...old.split('/').slice(0,-1),x.name].join('/'):[x.parent,old.split('/').pop()].filter(Boolean).join('/');const p=prefs(),remap=v=>v===old||v.startsWith(old+'/')?next+v.slice(old.length):v;for(const [k,v] of Object.entries(p.folders)){const nk=pkey(remap(k.slice(2)));if(v.cover)v.cover=remap(v.cover);if(nk!==k){delete p.folders[k];p.folders[nk]=v}}for(const [k,v] of Object.entries(p.orders)){const nk=pkey(remap(k.slice(2)));if(nk!==k)delete p.orders[k];p.orders[nk]=v.map(remap)}savePrefs(p)}await loadFolder(folder)}catch(e){alert(e.message)}finally{busy=false}}
async function destList(p){dest=p;text($('dest-confirm'),p?'Qui: '+p.split('/').pop():'Qui: My Home NAS');crumbs($('dest-crumbs'),p,destList);$('dest-items').replaceChildren();try{const d=await get('/list',{path:p});if(dest!==p)return;for(const f of d.items.filter(x=>!technical(x)&&x.kind==='folder'&&x.path!==selected.path&&!x.path.startsWith(selected.path+'/')))$('dest-items').append(button('📁 '+f.name,()=>destList(f.path)))}catch(e){alert(e.message)}}
async function start(){connection();$('setup').hidden=!!(base&&token);$('browser').hidden=!(base&&token);if(base&&token){await loadFolder(state().folder);renderRoute()}else if(!base)message('Configura prima My NAS in My Photos.')}
$('setup-form').onsubmit=e=>{e.preventDefault();const t=$('token').value.trim();if(t.length<32)return;localStorage.setItem(key,t);$('token').value='';start()};
$('settings').onclick=()=>{$('setup').hidden=!$('setup').hidden};
$('back').onclick=()=>{if(state().step||window.MyHomeTree?.anchored())history.back();else location.replace('./my-nas.html')};
$('view-close').onclick=()=>history.back();$('view-download').onclick=()=>viewItem&&download(viewItem);
$('pdf-zoom').onclick=()=>{$('view-body').classList.toggle('zoomed')};$('page-prev').onclick=()=>pdfPage>1&&page(pdfPage-1);$('page-next').onclick=()=>pdfPage<pdfPages&&page(pdfPage+1);
for(const b of document.querySelectorAll('.view-switch [data-view]'))b.onclick=()=>setView(b.dataset.view);setView(viewMode);$('filter').oninput=showItems;$('refresh').onclick=()=>loadFolder(folder);
$('mkdir').onclick=()=>{const n=prompt('Nome della cartella');if(n)perform({op:'mkdir',parent:folder,name:n})};
$('upload').onclick=()=>$('upload-input').click();
$('upload-input').onchange=async e=>{if(busy)return;const files=[...e.target.files],parent=folder;e.target.value='';busy=true;try{for(const f of files){message('Caricamento: '+f.name);try{await request('/upload',{parent,name:f.name},{method:'PUT',body:f,headers:{'Content-Type':'application/octet-stream'}})}catch(err){alert(f.name+': '+err.message)}}await loadFolder(folder)}finally{busy=false}};
$('download').onclick=()=>{$('actions').close();download(selected)};
$('rename').onclick=()=>{$('actions').close();const n=prompt('Nuovo nome',selected.name);if(n&&n!==selected.name)perform({op:'rename',path:selected.path,name:n})};
$('trash').onclick=()=>{$('actions').close();if(confirm('Spostare «'+selected.name+'» nel Cestino?'))perform({op:'trash',path:selected.path})};
for(const op of ['move','copy'])$(op).onclick=()=>{$('actions').close();operation=op;text($('destination-title'),op==='move'?'Sposta in…':'Copia in…');$('destination').showModal();destList('')};
$('dest-confirm').onclick=()=>{if(operation==='move'&&!confirm('Spostare «'+selected.name+'» in '+(dest||'My Home NAS')+'?'))return;$('destination').close();perform({op:operation,path:selected.path,parent:dest})};
$('organize').onclick=()=>{organizing=!organizing;picked='';$('organize').setAttribute('aria-pressed',String(organizing));text($('organize'),organizing?'✓ Fine':'✦ Organizza');showItems()};
$('info').onclick=()=>{$('actions').close();showInfo(selected)};
$('view-info').onclick=()=>viewItem&&showInfo(viewItem);
$('view-star').onclick=chooseCover;
$('design').onclick=()=>{$('actions').close();showDesign(selected)};
$('save-design').onclick=()=>{editPref(selected.path,{tone:designTone,group:$('group-name').value.trim()});$('folder-design').close();showItems()};
$('auto-cover').onclick=()=>{editPref(selected.path,{cover:''});$('folder-design').close();showItems()};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
window.addEventListener('popstate',renderRoute);if(!history.state?.myHomeFiles)history.replaceState({...history.state,myHomeFiles:{step:0,folder:'',preview:null}},'');start();
})();


