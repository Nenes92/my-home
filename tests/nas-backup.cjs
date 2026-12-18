const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../nas-backup.js'),'utf8');
test('one daily attempt, no write before opt-in and valid origin',async()=>{
 const data=new Map(),calls=[],timers=[],listeners={};
 const window={addEventListener:(k,v)=>listeners[k]=v,removeEventListener:()=>{}};
 const doc={hidden:false,querySelectorAll:()=>[],addEventListener:()=>{},removeEventListener:()=>{}};
 const ctx={window,document:doc,navigator:{onLine:true},localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},Blob,URL,Intl,Date,JSON,String,Error,crypto:require('node:crypto').webcrypto,fetch:async(url,opt)=>{calls.push({url,opt});return {ok:true,json:async()=>url.endsWith('/status')?({ok:true,policy:'rolling-v2',version:'none'}):({ok:true,at:'2026-12-18T12:00:00+01:00',bytes:opt.body.size})}},setInterval:f=>timers.push(f),setTimeout:f=>timers.push(f),clearInterval:()=>{}};
 vm.runInNewContext(source,ctx);
 window.MyHomeNasBackup.setup({name:'amara',owner:()=>'account-one',ready:()=>true,snapshot:async()=>new Blob(['{}'])});
 const wait=()=>new Promise(r=>setImmediate(r));
 timers[0]();await wait();assert.equal(calls.length,0);
 data.set('my-home:backup-config-v1',JSON.stringify({url:'https://public.example.com',token:'x'.repeat(64)}));
 timers[0]();await wait();assert.equal(calls.length,0);
 data.set('my-home:backup-config-v1',JSON.stringify({url:'https://server.example.ts.net:10000',token:'x'.repeat(64)}));
 timers[0]();await wait();assert.equal(calls.length,2);assert.equal(calls[1].url,'https://server.example.ts.net:8443/myhome-backups/backup');assert.match(calls[1].opt.headers['X-Backup-Source'],/^[a-f0-9]{32}$/);
 timers[0]();await wait();assert.equal(calls.length,2);
 assert.ok(JSON.parse(data.get('my-home:backup-state-v2:amara:account-one')).at);
});
