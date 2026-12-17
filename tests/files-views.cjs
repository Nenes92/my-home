const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'my-files.html'),'utf8'),css=fs.readFileSync(path.join(root,'files.css'),'utf8'),code=fs.readFileSync(path.join(root,'files.js'),'utf8');
class El{constructor(){this.children=[];this.dataset={};this.hidden=false;this.value='';this.attrs={};this.className='';this.classList={add(){},remove(){},toggle(){}}}set textContent(v){this.text=String(v);this.children=[]}get textContent(){return this.text||''}replaceChildren(...v){this.children=v}append(...v){this.children.push(...v)}setAttribute(k,v){this.attrs[k]=v}showModal(){this.open=true}close(){this.open=false}}
const data=[{name:'Fotografia',kind:'folder',path:'Fotografia',size:0,modified:0},{name:'File ricevuti',kind:'folder',path:'File ricevuti',size:0,modified:0},{name:'Cedolino PDF.pdf',kind:'pdf',path:'cedolino.pdf',size:16384,modified:0},{name:'._video.mpg',kind:'video',path:'._video.mpg',size:10,modified:0}];
const store=new Map([['myhome.nas.config.v1',JSON.stringify({url:'https://test.ts.net:10000'})],['myhome.files.token.v1','a'.repeat(64)]]);
function context(){
 const nodes=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new El()]));
 const buttons=['grid','list','compact'].map(v=>{const el=new El();el.dataset.view=v;return el});let st=null;
 const document={getElementById:k=>nodes[k],querySelectorAll:s=>s.includes('view-switch')?buttons:[],createElement:()=>new El(),createTextNode:v=>v};
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const history={get state(){return st},replaceState(s){st=s},pushState(s){st=s},back(){},go(){}};
 const window={addEventListener(){},MyHomeTree:{anchored:()=>true}};
 const globals={document,localStorage,history,window,URL,URLSearchParams,fetch:async()=>({ok:true,json:async()=>({items:data})}),location:{replace(){}},alert(){},confirm(){return false},prompt(){},Date};
 vm.runInNewContext(code,globals);return {nodes,buttons};
}
(async()=>{let {nodes,buttons}=context();await new Promise(setImmediate);assert.equal(nodes.items.dataset.view,'grid');assert.equal(nodes['item-count'].textContent,'2 cartelle · 1 file');assert.equal(nodes.items.children.filter(x=>x.className==='entry').length,3);assert.equal(nodes.items.children[1].dataset.tone,'sage');assert.equal(nodes.items.children[2].dataset.tone,'sky');
 nodes.organize.onclick();let cards=nodes.items.children.filter(x=>x.className==='entry');cards[1].children[0].onclick();cards=nodes.items.children.filter(x=>x.className==='entry');cards[0].children[0].onclick();cards=nodes.items.children.filter(x=>x.className==='entry');assert.equal(cards[0].children[0].title,'File ricevuti');nodes.organize.onclick();
 cards[0].children[1].onclick();nodes.design.onclick();nodes.palette.children[2].onclick();nodes['group-name'].value='Da sistemare';nodes['save-design'].onclick();assert(nodes.items.children.some(x=>x.textContent==='Da sistemare'));assert(nodes.items.children.some(x=>x.className==='entry'&&x.dataset.tone==='sage')); 
 for(const [i,v] of ['grid','list','compact'].entries()){buttons[i].onclick();assert.equal(nodes.items.dataset.view,v);assert.equal(buttons[i].attrs['aria-pressed'],'true');assert.equal(store.get('myhome.files.view.v1'),v)}
 ({nodes,buttons}=context());await new Promise(setImmediate);assert.equal(nodes.items.dataset.view,'compact');nodes.filter.value='cedolino';nodes.filter.oninput();assert.equal(nodes['item-count'].textContent,'0 cartelle · 1 file');const row=nodes.items.children.find(x=>x.className==='entry');row.children[1].onclick();assert.equal(nodes.actions.open,true);assert.equal(nodes.download.disabled,false);assert.equal(nodes['action-title'].textContent,'Cedolino PDF.pdf');
 assert(css.includes('[data-view=grid]')&&css.includes('[data-view=compact]')&&css.includes('repeat(4,minmax(0,1fr))'));console.log('OK: griglia/lista/compatta, preferenza, icone, filtro e azioni');
})().catch(e=>{console.error(e);process.exit(1)});

