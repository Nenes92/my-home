const CACHE='my-home-v226';
const ASSETS=['./setup.html','./setup-core.js','./device-setup.js','./myhome-release.js','./','./index.html','./home-tree.js','./home-day.js','./nas-backup.js','./my-photos.js','./manifest.webmanifest','./icon.svg','./budgeting-icon.svg','./smart-home.html','./smart-home.css','./smart-home.js','./vendor/hls.min.js','./calendar.html','./my-photos.html','./my-nas.html','./nas.js','./nas.css','./my-files.html','./files.js','./files.css'];
const root=new URL('./',self.location.href);
const assetUrls=new Set(ASSETS.map(a=>new URL(a,root).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(['./setup.html','./setup-core.js','./device-setup.js','./index.html','./smart-home.html','./home-tree.js','./my-nas.html','./nas.js','./nas.css','./my-files.html','./files.js','./files.css'].map(a=>new Request(new URL(a,root),{cache:'reload'})));
  await Promise.allSettled(ASSETS.filter(a=>a!=='./index.html'&&a!=='./smart-home.html'&&a!=='./home-tree.js'&&a!=='./my-nas.html'&&a!=='./nas.js'&&a!=='./nas.css'&&a!=='./my-files.html'&&a!=='./files.js'&&a!=='./files.css').map(a=>cache.add(new Request(new URL(a,root),{cache:'reload'}))));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(k=>k.startsWith('my-home-')&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==root.origin||!u.pathname.startsWith(root.pathname)||u.pathname===new URL('release.json',root).pathname)return;
  const canonical=new URL(u.pathname,u.origin).href;
  e.respondWith((async()=>{
    try{
      const response=await fetch(e.request,{cache:'no-store'});
      if(response.ok&&assetUrls.has(canonical)&&response.type==='basic'){
        try{await (await caches.open(CACHE)).put(canonical,response.clone())}catch{}
      }
      return response;
    }catch{
      const cache=await caches.open(CACHE);
      return await cache.match(e.request)||await cache.match(canonical)||(e.request.mode==='navigate'?await cache.match(new URL('./index.html',root).href):null)||Response.error();
    }
  })());
});



