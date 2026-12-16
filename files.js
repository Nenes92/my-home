(()=>{
'use strict';
const $=id=>document.getElementById(id), key='myhome.files.token.v1', monitor='myhome.nas.config.v1';
let base='',token='',items=[],folder='',selected=null,dest='',operation='',generation=0,viewGen=0,viewItem=null,pdfPage=1,pdfPages=0,blobUrl='',busy=false;
const viewKey='myhome.files.view.v1', viewModes=['grid','list','compact'];
const fileArt={pdf:['rose','PDF'],image:['sky','🖼️'],audio:['violet','♪'],video:['violet','▶'],text:['sage','✎'],file:['sand','✦']};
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
function makeEntry(f){
  const row=document.createElement('div');row.className='entry';row.dataset.kind=f.kind;
  const [tone,symbol]=artwork(f);row.dataset.tone=tone;
  const open=button('',()=>f.kind==='folder'?navigate(f.path):navigate(folder,f));open.className='entry-open';open.title=f.name;
  const icon=document.createElement('span');icon.className='entry-icon';icon.setAttribute('aria-hidden','true');
  const charm=document.createElement('span');charm.className='charm';if(symbol==='PDF')charm.classList.add('pdf-mark');text(charm,symbol);icon.append(charm);
  const info=document.createElement('span');info.className='entry-copy';
  const title=document.createElement('strong');text(title,f.name);
  const meta=document.createElement('small');text(meta,f.kind==='folder'?'Cartella':human(f.size));
  const date=document.createElement('span');date.className='date';text(date,' · '+new Date(f.modified*1000).toLocaleDateString('it-IT'));meta.append(date);
  info.append(title,meta);open.append(icon,info);
  const more=button('⋯',()=>{selected=f;text($('action-title'),f.name);$('download').disabled=f.kind==='folder';$('copy').disabled=f.kind==='folder';$('actions').showModal()});
  more.className='menu';more.setAttribute('aria-label','Azioni per '+f.name);row.append(open,more);return row;
}
function showItems(){
  const term=$('filter').value.trim().toLowerCase(),all=items.filter(x=>x.name.toLowerCase().includes(term)),dirs=all.filter(x=>x.kind==='folder'),files=all.filter(x=>x.kind!=='folder');
  const list=$('items');list.replaceChildren();
  text($('item-count'),dirs.length+' '+(dirs.length===1?'cartella':'cartelle')+' · '+files.length+' file');
  for(const [label,group] of [['Cartelle',dirs],['File',files]])if(group.length){
    const h=document.createElement('h2');h.className='group-title';text(h,label);list.append(h,...group.map(makeEntry));
  }
  if(!all.length){const e=document.createElement('p');e.className='empty';const illustration=document.createElement('span');illustration.setAttribute('aria-hidden','true');text(illustration,term?'🔎':'📂');e.append(illustration,document.createTextNode(term?'Nessun risultato':'Cartella vuota'));list.append(e)}
}
async function loadFolder(p){const id=++generation;folder=p;crumbs($('crumbs'),folder,target=>{if(target!==folder){const delta=folder.split('/').filter(Boolean).length-target.split('/').filter(Boolean).length;if(delta>0&&state().step>=delta)history.go(-delta);else navigate(target)}});$('filter').value='';items=[];$('items').replaceChildren();text($('item-count'),'');message('Caricamento…');try{const data=await get('/list',{path:p});if(id!==generation)return;items=data.items;showItems();message('')}catch(e){if(id===generation)message(e.message+' — verifica Tailscale e il servizio NAS.')}}
function resetPreview(){viewGen++;if(blobUrl){URL.revokeObjectURL(blobUrl);blobUrl=''}$('view-body').replaceChildren();$('view-body').classList.remove('zoomed');$('page-controls').hidden=true;viewItem=null}
function verror(s){const p=document.createElement('p');p.className='viewer-error';text(p,s);$('view-body').replaceChildren(p)}
async function ticket(f,download){const t=await get('/ticket',{path:f.path,download:download?'1':'0'});return base+'/content?'+query({ticket:t.ticket})}
async function download(f){try{const url=await ticket(f,true);const a=document.createElement('a');a.href=url;a.rel='noreferrer';a.download=f.name;a.click()}catch(e){alert(e.message)}}
async function page(n){const id=++viewGen;pdfPage=n;const f=viewItem;try{const b=await (await request('/pdf',{path:f.path,page:n})).blob();if(id!==viewGen)return;if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl=URL.createObjectURL(b);const im=new Image();im.src=blobUrl;im.alt='Pagina '+n;im.className='pdf-page';$('view-body').replaceChildren(im);text($('page-label'),n+' / '+pdfPages);$('page-prev').disabled=n===1;$('page-next').disabled=n===pdfPages;$('page-controls').hidden=false}catch(e){if(id===viewGen)verror(e.message)}}
async function preview(f){resetPreview();viewItem=f;$('viewer').hidden=false;text($('view-name'),f.name);verror('Caricamento…');const id=++viewGen;try{if(f.kind==='pdf'){const result=await get('/pdf',{path:f.path});if(id!==viewGen)return;pdfPages=result.pages;await page(1);return}if(['image','audio','video'].includes(f.kind)){const url=await ticket(f,false);if(id!==viewGen)return;const el=document.createElement(f.kind==='image'?'img':f.kind);el.src=url;el.referrerPolicy='no-referrer';if(f.kind!=='image'){el.controls=true;el.preload='metadata';el.playsInline=true}else el.alt=f.name;el.onerror=()=>{if(id===viewGen)verror('Formato non riproducibile su questo dispositivo. Puoi scaricarlo.')};$('view-body').replaceChildren(el);return}if(f.kind==='text'){const result=await get('/text',{path:f.path});if(id!==viewGen)return;const area=document.createElement('textarea');area.value=result.text;const save=button('Salva modifiche',async()=>{if(!confirm('Salvare le modifiche al file?'))return;try{await mutate({op:'text',path:f.path,text:area.value,revision:result.revision});await preview(f)}catch(e){alert(e.message)}});$('view-body').replaceChildren(area,save);return}verror('Anteprima non disponibile per questo formato. Puoi scaricare il file.')}catch(e){if(id===viewGen)verror(e.message)}}
function renderRoute(){const s=state();if(!$('browser').hidden&&folder!==s.folder)loadFolder(s.folder);if(s.preview){if(viewItem?.path!==s.preview.path)preview(s.preview)}else{resetPreview();$('viewer').hidden=true}}
async function perform(x){if(busy)return;busy=true;try{await mutate(x);await loadFolder(folder)}catch(e){alert(e.message)}finally{busy=false}}
async function destList(p){dest=p;crumbs($('dest-crumbs'),p,destList);$('dest-items').replaceChildren();try{const d=await get('/list',{path:p});if(dest!==p)return;for(const f of d.items.filter(x=>x.kind==='folder'&&x.path!==selected.path&&!x.path.startsWith(selected.path+'/')))$('dest-items').append(button('📁 '+f.name,()=>destList(f.path)))}catch(e){alert(e.message)}}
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
$('dest-confirm').onclick=()=>{$('destination').close();perform({op:operation,path:selected.path,parent:dest})};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
window.addEventListener('popstate',renderRoute);if(!history.state?.myHomeFiles)history.replaceState({...history.state,myHomeFiles:{step:0,folder:'',preview:null}},'');start();
})();

