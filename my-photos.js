(()=>{'use strict';
 const $=id=>document.getElementById(id);let folder='',items=[],offset=null,generation=0,controller=null,thumbs=new Set(),fullUrl='',fullRequest=null,viewerIndex=-1,observer=null,loading=false;
 const previewQueue=[];let previewsBusy=0;
 const key='myhome.nas.config.v1';
 function config(){try{const c=JSON.parse(localStorage.getItem(key)),u=new URL(c.url);if(u.protocol!=='https:'||!u.hostname.endsWith('.ts.net')||u.username||u.password||u.pathname!=='/'||u.search||u.hash||typeof c.token!=='string'||c.token.length<32)return null;return {url:u.origin,token:c.token}}catch{return null}}
 async function request(endpoint,params,signal){const c=config();if(!c)throw Error('nas_not_configured');const u=new URL('/photos/'+endpoint,c.url);u.search=new URLSearchParams(params);const r=await fetch(u,{headers:{Authorization:'Bearer '+c.token},credentials:'omit',cache:'no-store',redirect:'error',signal});if(!r.ok){let msg='';try{msg=(await r.json()).error}catch{}throw Error(msg||(r.status===401?'auth':r.status===404?'photos_not_configured':'network'))}return r}
 const messages={nas_not_configured:'Configura il collegamento privato su questo dispositivo.',photos_not_configured:'La galleria deve essere abilitata sullo ZenBook.',disk_unavailable:'Il disco esterno non è montato.',invalid_photo_root:'La cartella Fotografia non è disponibile.',pillow_unavailable:'Il server non può creare le anteprime.',auth:'La chiave privata di My NAS non è valida.',network:'Archivio non raggiungibile. Verifica Tailscale e My NAS.'};
 function state(){return history.state?.myPhotos||{folder:'',step:0,photo:null}}
 function write(next,push=false){history[push?'pushState':'replaceState']({...history.state,myPhotos:next},'')}
 function resetThumbs(){observer?.disconnect();previewQueue.length=0;for(const u of thumbs)URL.revokeObjectURL(u);thumbs.clear()}
 function closeViewer(){fullRequest?.abort();if(fullUrl)URL.revokeObjectURL(fullUrl);fullUrl='';$('full-photo').removeAttribute('src');$('full-photo').hidden=true;$('viewer').hidden=true;$('gallery').inert=false;viewerIndex=-1;}
 function visibleImages(){return items.filter(x=>x.kind==='image')}
 function pathLabel(){return '📁 Fotografia'+(folder?' / '+folder.split('/').join(' / '):'')}
 function showError(e){const msg=messages[e.message]||'Impossibile leggere questa cartella. Verifica il server o riprova.';$('status').textContent=msg;const configure=['nas_not_configured','auth'].includes(e.message);$('setup').hidden=!configure}
 function toggleConnection(open){$('connection-panel').hidden=!open;$('connection-toggle').setAttribute('aria-expanded',String(open));if(!open)$('nas-token').value=''}
 $('connection-toggle').onclick=()=>toggleConnection($('connection-panel').hidden);$('setup-connection').onclick=()=>toggleConnection(true);if(new URL(location.href).searchParams.get('settings')==='1')toggleConnection(true);
 window.addEventListener('myhome-nas-config-change',()=>{closeViewer();loadPage()});window.addEventListener('storage',e=>{if(e.key===key||e.key===null){closeViewer();loadPage()}});
 // Search only inside the album, in server order: direct pictures first, then subalbums.
 async function findAlbumCover(album,signal,list,thumbnail){
  const pending=[album],visited=new Set();let pages=0,attempts=0;
  const isChild=(parent,value)=>typeof value==='string'&&value.startsWith(parent+'/')&&value.slice(parent.length+1).length>0&&!value.slice(parent.length+1).includes('/');
  while(pending.length&&pages<24&&!signal.aborted){
   const path=pending.shift();if(visited.has(path))continue;visited.add(path);
   let next=0;const subfolders=[];
   while(next!==null&&pages<24&&!signal.aborted){
    const offset=next;pages++;let result;
    try{result=await list(path,offset,signal)}catch(e){if(signal.aborted||e.name==='AbortError')return null;break}
    if(signal.aborted)return null;if(result?.version!==1||!Array.isArray(result.items))break;
    for(const entry of result.items){if(!entry||!isChild(path,entry.path))continue;if(entry.kind==='folder')subfolders.push(entry.path);else if(entry.kind==='image'&&attempts<8){attempts++;try{const blob=await thumbnail(entry.path,signal);if(signal.aborted)return null;if(blob&&blob.size>0&&blob.type.startsWith('image/'))return blob}catch(e){if(signal.aborted||e.name==='AbortError')return null}}}
    next=Number.isInteger(result.next)&&result.next>offset?result.next:null;
   }
   if(attempts>=8)return null;pending.push(...subfolders);
  }
  return null;
 }
 function pumpPreviews(){while(previewsBusy<3&&previewQueue.length){const job=previewQueue.shift();if(job.g!==generation)continue;previewsBusy++;Promise.resolve().then(job.load).catch(()=>{}).finally(()=>{previewsBusy--;pumpPreviews()})}}
 function queuePreview(g,load){previewQueue.push({g,load});pumpPreviews()}
 function makeEntry(item,g){
  const b=document.createElement('button');b.className='entry';const fig=document.createElement('figure'),label=document.createElement('span');label.textContent=item.name;b.append(fig,label);const album=item.kind==='folder',signal=controller.signal;
  if(album){fig.className='folder';fig.textContent='📁';b.onclick=()=>navigate(item.path)}else{fig.className='placeholder';fig.textContent='▧';b.onclick=()=>openImage(item.path,true)}
  const thumbnail=async(path,signal)=>(await request('thumb',{path},signal)).blob();
  const load=()=>queuePreview(g,async()=>{if(g!==generation||signal.aborted)return;try{
   const blob=album?await findAlbumCover(item.path,signal,async(path,offset,signal)=>(await request('list',{path,offset:String(offset)},signal)).json(),thumbnail):await thumbnail(item.path,signal);
   if(!blob||g!==generation||signal.aborted)return;const u=URL.createObjectURL(blob);thumbs.add(u);const img=new Image();img.alt='';img.src=u;
   if(album){const mark=document.createElement('span');mark.className='album-mark';mark.textContent='📁';mark.setAttribute('aria-hidden','true');fig.replaceChildren(img,mark);fig.classList.add('has-cover')}else fig.replaceChildren(img);
  }catch{}});
  if(observer){fig._load=load;observer.observe(fig)}else load();return b;
 }
 // END ALBUM COVERS
 async function loadPage(more=false){if(more&&(loading||offset===null))return;if(!more){generation++;controller?.abort();controller=new AbortController();resetThumbs();items=[];offset=0;$('entries').replaceChildren();$('setup').hidden=true;$('status').textContent='Caricamento…';$('path-label').textContent=pathLabel();$('folder-up').hidden=!folder;observer='IntersectionObserver'in window?new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){observer.unobserve(e.target);e.target._load?.()}},{rootMargin:'150px'}):null}const g=generation;loading=true;$('more').hidden=true;try{const r=await request('list',{path:folder,offset:String(offset)},controller.signal),v=await r.json();if(g!==generation)return;if(v.version!==1||!Array.isArray(v.items))throw Error('network');const entries=v.items.filter(x=>x&&typeof x.name==='string'&&typeof x.path==='string'&&['folder','image'].includes(x.kind));items.push(...entries);for(const item of entries)$('entries').append(makeEntry(item,g));offset=Number.isInteger(v.next)?v.next:null;$('more').hidden=offset===null;$('status').textContent=items.length?'':'Nessuna foto o sottocartella.';if(state().photo&&viewerIndex<0)openImage(state().photo,false)}catch(e){if(g===generation&&e.name!=='AbortError')showError(e)}finally{if(g===generation)loading=false}}
 function navigate(to){closeViewer();write({folder:to,photo:null,step:state().step+1},true);folder=to;loadPage()}
 async function openImage(path,push){const images=visibleImages(),i=images.findIndex(x=>x.path===path);if(i<0)return;if(push)write({...state(),step:state().step+1,photo:path},true);else if(state().photo!==path)write({...state(),photo:path});viewerIndex=i;$('gallery').inert=true;$('viewer').hidden=false;$('photo-title').textContent=images[i].name;$('photo-count').textContent=`${i+1} / ${images.length}`;$('previous').disabled=i===0;$('next').disabled=i===images.length-1&&offset===null;$('full-photo').hidden=true;$('photo-status').textContent='Caricamento…';fullRequest?.abort();if(fullUrl)URL.revokeObjectURL(fullUrl);fullUrl='';const req=fullRequest=new AbortController();try{const r=await request('image',{path},req.signal),blob=await r.blob();if(req!==fullRequest||req.signal.aborted)return;fullUrl=URL.createObjectURL(blob);$('full-photo').src=fullUrl;$('full-photo').alt=images[i].name;$('full-photo').hidden=false;$('photo-status').textContent=''}catch(e){if(!req.signal.aborted)$('photo-status').textContent='Foto non disponibile.'}}
 async function move(delta){if(viewerIndex<0)return;const index=viewerIndex+delta,path=state().photo;if(index>=visibleImages().length&&offset!==null&&!loading){await loadPage(true);if(state().photo!==path)return}const x=visibleImages()[index];if(x)openImage(x.path,false)}
 $('previous').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('close').onclick=()=>history.back();$('folder-up').onclick=()=>history.back();$('return-home').onclick=()=>window.MyHomeTree.returnHome(state().step);$('refresh').onclick=()=>loadPage();$('more').onclick=()=>loadPage(true);
 let start=null;$('stage').addEventListener('touchstart',e=>{start=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});$('stage').addEventListener('touchmove',e=>{if(e.touches.length>1)start=null},{passive:true});$('stage').addEventListener('touchend',e=>{if(!start||window.visualViewport?.scale>1.05){start=null;return}const t=e.changedTouches[0],dx=t.clientX-start[0],dy=t.clientY-start[1];start=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1)},{passive:true});document.addEventListener('keydown',e=>{if(viewerIndex<0)return;if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1);if(e.key==='Escape')history.back()});
 window.addEventListener('popstate',()=>{const s=state();closeViewer();if(s.folder!==folder){folder=s.folder;loadPage()}else if(s.photo)openImage(s.photo,false)});window.addEventListener('pagehide',()=>{controller?.abort();fullRequest?.abort();resetThumbs()});window.addEventListener('pageshow',e=>{if(e.persisted){closeViewer();folder=state().folder;loadPage()}});if(!history.state?.myPhotos)write({folder:'',step:0,photo:null});folder=state().folder;loadPage();
})();
