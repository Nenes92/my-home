const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
const code=html.slice(html.indexOf('// The dashboard accepts only'),html.indexOf('function renderModule()'));
function setup(){
 let now=Date.now(),id=0;const frames=[],listeners={},documentListeners={},timers=new Map(),storage=new Map([['myplants-profile-session-v1','profile-a'],['amara-local-session-v1','dog-a']]);
 const on=(obj,k,fn)=>(obj[k]??=[]).push(fn),emit=(obj,k,e={})=>{for(const f of obj[k]||[])f(e)};
 const store={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 const window={addEventListener:(k,f)=>on(listeners,k,f),dispatchEvent:e=>emit(listeners,e.type,e)};
 const document={hidden:false,addEventListener:(k,f)=>on(documentListeners,k,f),createElement:()=>({contentWindow:{},setAttribute(){},remove(){this.removed=true}}),body:{append:f=>frames.push(f)}};
 const context={window,document,localStorage:store,sessionStorage:store,location:{origin:'https://nenes92.github.io'},moduleRoute:'',frame:null,active:'',modules:{amara:{url:'https://nenes92.github.io/amara/'},plants:{url:'https://nenes92.github.io/my-plants/'}},Date:class extends Date{static now(){return now}},Event:class{constructor(type){this.type=type}},setTimeout:(fn,ms)=>{timers.set(++id,{fn,ms});return id},clearTimeout:id=>timers.delete(id),setInterval:(fn,ms)=>{timers.set(++id,{fn,ms});return id}};
 const api=vm.runInNewContext(code+'\n;({refreshHomeSummaries,readHomeSummary,summaryFrames})',context);
 const msg=(f,app,value,extra={},origin='https://nenes92.github.io')=>emit(listeners,'message',{origin,source:f.contentWindow,data:{type:'myhome-summary-v1',app,value,...extra}});
 return {api,frames,storage,timers,msg,document,clock:n=>now+=n,fire:k=>emit(listeners,k),visibility:()=>emit(documentListeners,'visibilitychange')};
}
test('cached local reply does not terminate sync; verified data replaces stale counts without opening app',()=>{
 const x=setup();x.api.refreshHomeSummaries(true);
 const f=x.api.summaryFrames.get('plants').f;
 x.msg(f,'plants',{due:1,watered:0});assert.equal(f.removed,undefined);assert.equal(x.api.readHomeSummary('plants').quality,'local');
 x.msg(f,'plants',{due:0,watered:1},{done:true,quality:'cloud'},'https://other.invalid');assert.equal(x.api.readHomeSummary('plants').due,1);
 x.msg(f,'plants',{due:0,watered:1},{done:true,quality:'cloud'});assert.equal(f.removed,true);assert.equal(x.api.readHomeSummary('plants').due,0);assert.equal(x.api.readHomeSummary('plants').watered,1);assert.equal(x.api.readHomeSummary('plants').quality,'cloud');
 x.fire('pageshow');assert.notEqual(x.api.summaryFrames.get('plants').f,f);
});
test('Amara, local-only, timeout, account isolation and visibility lifecycle',()=>{
 const x=setup();x.api.refreshHomeSummaries(true);let f=x.api.summaryFrames.get('amara').f;
 x.msg(f,'amara',{due:1,meal:null,walk:null,nextCare:null},{done:true,quality:'local'});assert.equal(f.removed,true);assert.equal(x.api.readHomeSummary('amara').quality,'local');
 x.fire('pageshow');f=x.api.summaryFrames.get('amara').f;
 x.storage.set('amara-local-session-v1','dog-b');x.msg(f,'amara',{due:5},{done:true,quality:'cloud'});assert.equal(f.removed,true);assert.equal(x.api.readHomeSummary('amara'),null);
 let p=x.api.summaryFrames.get('plants');x.msg(p.f,'plants',{due:2,watered:0});x.timers.get(p.timer).fn();assert.equal(x.api.summaryFrames.has('plants'),false);assert.equal(x.api.readHomeSummary('plants').quality,'local');
 x.fire('online');assert.ok(x.api.summaryFrames.has('plants'));x.document.hidden=true;x.visibility();assert.equal(x.api.summaryFrames.size,0);x.document.hidden=false;x.visibility();assert.ok(x.api.summaryFrames.has('plants'));
});
