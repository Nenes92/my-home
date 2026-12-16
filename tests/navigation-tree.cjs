const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..');
const homeCode=fs.readFileSync(path.join(root,'home-tree.js'),'utf8');
const hostHtml=fs.readFileSync(path.join(root,'index.html'),'utf8');
const hostCode=hostHtml.slice(hostHtml.indexOf("let active='',frame=null;"),hostHtml.indexOf("// Keep the last authenticated"));
const storage=new Map();
const base='https://nenes92.github.io/my-home/';
function testDocument(href,state=null,length=10){
 const callbacks={}, docCallbacks={}, calls=[];
 const history={state,length,replaceState(s){this.state=s},go(n){calls.push(['go',n])}};
 const location={href,search:new URL(href).search,pathname:new URL(href).pathname,assign(url){calls.push(['assign',url])},replace(url){calls.push(['replace',url])}};
 const document={addEventListener(name,fn){docCallbacks[name]=fn}};
 const window={addEventListener(name,fn){callbacks[name]=fn}};window.top=window;
 const context={window,document,history,location,URL,URLSearchParams,crypto:{randomUUID:()=> 'fresh-root'},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
 vm.runInNewContext(homeCode,context);
 function click(href,header=false){const a={href,target:'',matches:()=>header};docCallbacks.click({target:{closest:()=>a},button:0,preventDefault(){this.defaultPrevented=true}});}
 return {history,location,window,calls,click};
}
const dashboard=testDocument(base);
dashboard.click(base+'?app=amara');
const launched=dashboard.calls.at(-1)[1];
assert.equal(new URL(launched).searchParams.get('mhdepth'),'1');
assert.equal(new URL(launched).searchParams.get('mh'),'fresh-root');
const app=testDocument(launched);
app.window.MyHomeTree.returnHome(3);
assert.deepEqual(app.calls,[['go',-4]]);
const nas=testDocument(base+'my-nas.html?mh=fresh-root&mhdepth=1');
nas.click(base+'smart-home.html');
const smart=testDocument(nas.calls.at(-1)[1]);
smart.click(base,true);
assert.deepEqual(smart.calls,[['go',-2]]);
const direct=testDocument(base+'my-photos.html');
direct.window.MyHomeTree.returnHome();
assert.deepEqual(direct.calls,[['replace',base]]);
// Real host bridge, mocked browser traversal. Child state is stored in the host, never in another history.
const entries=[{root:true},{}];let pos=1;const listeners={};let finalExit=null;let childEvents=[];
const history={get state(){return entries[pos]},replaceState(s){entries[pos]=s},pushState(s){entries.splice(++pos,Infinity,s)},go(n){pos+=n;if(pos>0)listeners.popstate?.()},back(){this.go(-1)},forward(){this.go(1)}};
const child={PopStateEvent:class{constructor(type,opts){this.type=type;this.state=opts.state}},dispatchEvent(e){childEvents.push(e.state)}};
const window={addEventListener(name,fn){listeners[name]=fn},MyHomeTree:{returnHome(extra){finalExit=extra;history.go(-(extra+1))}},dispatchEvent(){}};
const context={window,history,location:{href:base+'?app=amara',origin:new URL(base).origin},URL,crypto:{randomUUID:()=> 'branch'},Event:class{},modules:{amara:{}},renderModule(){},Object};
const exposed=vm.runInNewContext(hostCode+'\nframe={contentWindow:child};({api:window.myHomeBranchHistory,close:closeModule,route})',{...context,child});
assert.equal(exposed.api.connect({}),null);
const bridge=exposed.api.connect(child);
bridge.replaceState({view:'home'});bridge.pushState({view:'diary'});bridge.pushState({view:'detail'});
assert.equal(exposed.route().step,2);assert.equal(pos,3);
bridge.go(-2);assert.equal(pos,1);assert.equal(bridge.state.view,'home');
bridge.pushState({view:'care'});assert.equal(entries.length,3);assert.equal(exposed.route().step,1);
bridge.back();assert.equal(bridge.state.view,'home');assert.equal(childEvents.at(-1).view,'home');
exposed.close();assert.equal(finalExit,0);assert.equal(pos,0);
// A genuinely new selection starts with a single entry after the real root.
assert.equal(bridge.state,null);
console.log('OK: real dashboard anchor, nested NAS links, direct fallback, authenticated frame bridge, branch rewind and pruning.');
