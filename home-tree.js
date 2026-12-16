/* Navigation tree: a real dashboard entry is the root, never a replacement of a child. */
(()=>{
 if(window.top!==window)return;
 const root=new URL('./',location.href), params=new URLSearchParams(location.search);
 const isRoot=(location.pathname===root.pathname||location.pathname===root.pathname+'index.html')&&!params.has('app');
 const slot='myhome-tree-root-v1', key='myHomeTree';
 const get=()=>{try{return sessionStorage.getItem(slot)}catch{return null}};
 let meta;
 if(isRoot){
   const id=history.state?.[key]?.depth===0?history.state[key].id:crypto.randomUUID();
   meta={id,depth:0};
   try{sessionStorage.setItem(slot,id)}catch{}
 }else{
   const id=params.get('mh'),depth=Number(params.get('mhdepth'));
   const known=history.state?.[key];
   meta=id&&id===get()&&Number.isInteger(depth)&&depth>=1&&depth<=20?{id,depth}:
     known?.id&&known.id===get()&&Number.isInteger(known.depth)&&known.depth>=1&&known.depth<=20?known:null;
 }
 if(meta)history.replaceState({...history.state,[key]:meta},'');
 const pathnames=new Set(['smart-home.html','my-nas.html','my-files.html','my-photos.html','index.html',''].map(x=>new URL(x,root).pathname));
 let exiting=false;
 function returnHome(extra=0){
   if(exiting)return;
   extra=Number.isInteger(extra)&&extra>=0?extra:0;
   if(meta?.depth>0&&history.length>meta.depth+extra){exiting=true;history.go(-(meta.depth+extra));return}
   if(extra){exiting=true;window.addEventListener('popstate',()=>location.replace(root.href),{once:true});history.go(-extra);return}
   location.replace(root.href);
 }
 window.MyHomeTree={returnHome,anchored:()=>!!meta?.depth};
 document.addEventListener('click',e=>{
   const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.target&&a.target!=='_self')return;
   if(a.matches('header a[aria-label="Torna a My Home"]')){e.preventDefault();returnHome();return}
   const target=new URL(a.href);
   if(target.origin!==root.origin||!pathnames.has(target.pathname)||!meta||target.pathname===root.pathname&&!target.searchParams.has('app'))return;
   target.searchParams.set('mh',meta.id);target.searchParams.set('mhdepth',String(meta.depth+1));
   e.preventDefault();location.assign(target.href);
 },true);
 window.addEventListener('pageshow',()=>{exiting=false;if(isRoot&&meta){try{sessionStorage.setItem(slot,meta.id)}catch{}}});
})();
