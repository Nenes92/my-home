(() => {
  'use strict';
  const key='myhome.nas.config.v1',cacheKey='myhome.nas.last.v1';
  function cached(c){try{const x=JSON.parse(localStorage.getItem(cacheKey));return x?.url===c.url?x.metrics:null}catch{return null}}
  const get=id=>document.getElementById(id);
  const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
  const formatBytes=n=>number(n)?(n>=1e12?(n/1e12).toFixed(2)+' TB':(n/1e9).toFixed(1)+' GB'):'—';
  const percent=(used,total)=>number(used)&&number(total)&&total>0&&used<=total?Math.round(100*used/total)+'%':'—';
  function endpoint(value){
    const u=new URL(String(value).trim());
    if(u.protocol!=='https:'||!u.hostname.endsWith('.ts.net')||u.username||u.password||u.search||u.hash||u.pathname!=='/')throw Error('Inserisci l’indirizzo HTTPS privato Tailscale, senza percorsi.');
    return u.origin;
  }
  function config(){try{const v=JSON.parse(localStorage.getItem(key));if(typeof v.token!=='string'||v.token.length<32)return null;return {url:endpoint(v.url),token:v.token}}catch{return null}}
  function set(id,value){const el=get(id);if(el)el.textContent=value}
  function render(status,m){
    const configLink=get('nas-config-link');if(configLink)configLink.hidden=!['Da configurare','Chiave non valida'].includes(status);
    const el=get('nas-status');if(el){el.textContent=status;el.dataset.state=status==='Online'?'online':status==='Da configurare'?'unset':'unknown'}
    const cpu=m&&number(m.cpu)&&m.cpu<=100?Math.round(m.cpu)+'%':'—';
    const temperature=m&&number(m.temperature)?Math.round(m.temperature)+' °C':'—';
    const ram=m?percent(m.ram?.used,m.ram?.total):'—';
    const disk=m?.disk?percent(m.disk.used,m.disk.total):'—';
    set('nas-cpu',cpu);set('nas-temperature',temperature);set('nas-ram',ram);set('nas-disk',disk);
    set('nas-detail-ram',m?.ram?formatBytes(m.ram.used)+' / '+formatBytes(m.ram.total):'—');
    set('nas-detail-disk',m?(m.disk?formatBytes(m.disk.available)+' liberi su '+formatBytes(m.disk.total):'Disco esterno non rilevato'):'—');
    set('nas-uptime',m&&number(m.uptime)?Math.floor(m.uptime/86400)+' g '+Math.floor(m.uptime%86400/3600)+' h '+Math.floor(m.uptime%3600/60)+' min':'—');
    set('nas-load',m&&Array.isArray(m.load)&&m.load.every(number)?m.load.map(x=>x.toFixed(2)).join(' / '):'—');
    set('nas-last',m?(status==='Online'?'Rilevato: ':'Ultimo dato: ')+new Date(m.sampledAt*1000).toLocaleString('it-IT'):status==='Da configurare'?'Collega il monitor privato dello ZenBook.':'Nessun dato attuale: verifica Tailscale e il monitor.');
    const temp=get('nas-temperature');if(temp)temp.dataset.heat=m&&number(m.temperature)?m.temperature>=85?'hot':m.temperature>=75?'warm':'normal':'';
  }
  function updateFilesLink(c){
    const link=get('nas-files-link');if(!link)return;
    if(c){const u=new URL(c.url);u.port='8443';link.href=u.origin+'/';set('nas-files-hint','Esplora cartelle e file')}
    else{link.href='./my-photos.html?settings=1';set('nas-files-hint','Configura il collegamento privato')}
  }
  function configChanged(){if(get('nas-status'))refresh();window.dispatchEvent(new Event('myhome-nas-config-change'))}
  let sequence=0;
  async function refresh(){
    const id=++sequence,c=config();updateFilesLink(c);
    if(!c){render('Da configurare',null);return}
    render('Aggiornamento…',cached(c));
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6000);
    try {
      const r=await fetch(c.url+'/metrics',{headers:{Authorization:'Bearer '+c.token},credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal});
      if(!r.ok)throw Error(r.status===401?'auth':'network');
      const m=await r.json();if(m.version!==1||!number(m.sampledAt)||Math.abs(Date.now()/1000-m.sampledAt)>120)throw Error('old');
      if(id===sequence){try{localStorage.setItem(cacheKey,JSON.stringify({url:c.url,metrics:m}))}catch{}render('Online',m);}
    }catch(e){if(id===sequence)render(e.message==='auth'?'Chiave non valida':'Non raggiungibile',cached(c))}
    finally{clearTimeout(timeout)}
  }
  if(get('nas-config')){
    const stored=config();if(stored){get('nas-url').value=stored.url;get('nas-token').placeholder='Chiave già salvata'}
    get('nas-config').addEventListener('submit',e=>{e.preventDefault();try{const url=endpoint(get('nas-url').value);const token=get('nas-token').value.trim()||((config()?.url===url)?config()?.token:'');if(!token||token.length<32||!/^[a-zA-Z0-9_-]+$/.test(token))throw Error('Inserisci la chiave privata del monitor.');if(config()?.url!==url||config()?.token!==token)localStorage.removeItem(cacheKey);localStorage.setItem(key,JSON.stringify({url,token}));get('nas-token').value='';get('nas-token').placeholder='Chiave già salvata';set('nas-message','Configurazione salvata su questo dispositivo.');configChanged()}catch(e){set('nas-message',e.message)}});
    get('nas-forget').addEventListener('click',()=>{if(!window.confirm('Rimuovere il collegamento su questo dispositivo anche per My NAS?'))return;try{localStorage.removeItem(key);localStorage.removeItem(cacheKey);get('nas-url').value='';get('nas-token').value='';get('nas-token').placeholder='Chiave privata';set('nas-message','Configurazione rimossa.');configChanged()}catch{}});
  }
  get('nas-refresh')?.addEventListener('click',refresh);
  if(get('nas-status')){refresh();setInterval(()=>{if(!document.hidden&&!get('dashboard')?.hidden)refresh()},10000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});window.addEventListener('storage',e=>{if(e.key===key||e.key===null)refresh()});window.addEventListener('pageshow',refresh)}
})();
