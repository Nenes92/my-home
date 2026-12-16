/* One robot opens the same detail panel as tapping the sole figurine. No vacuum command is sent. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../smart-home.html'),'utf8');
const line=prefix=>src.split('\n').find(x=>x.startsWith(prefix));
const calls=[],robot={id:'robot1',type:'robot',name:'RoboJack',brand:'Roborock'},robot2={id:'robot2',type:'robot',name:'Altro robot'},light={id:'light1',type:'light',name:'Luce'};
const list={children:[],replaceChildren(){this.children=[]},classList:{add(){}},append(x){this.children.push(x)}};
const elements={'light-dialog':{showModal:()=>calls.push(['details'])},'live-device-dialog':{showModal:()=>calls.push(['selector']),close:()=>calls.push(['close'])},'live-device-list':list,'live-device-title':{}};
const context=vm.createContext({data:{devices:[light,robot]},robot:d=>d?.type==='robot',cam:()=>false,audio:()=>false,tv:()=>false,
 connected:true,layoutMode:false,window:{},activeId:null,linked:()=>null,available:()=>false,displayState:()=>null,
 showActive:()=>calls.push(['showActive']),q:id=>elements[id],$:id=>elements[id],openEditor:(type,d)=>calls.push(['edit',type,d.id]),
 command:()=>assert.fail('Shortcut must never send a command'),el:(tag,text)=>({tag,text}),musicCard:(icon,name,desc,action)=>({dataset:{},name,action}),panelFigurine:()=>({}),deviceState:()=> 'Da collegare'});
vm.runInContext([line('window.haDetails='),line('function showLiveDevices(')].join('\n'),context);
const click=()=>vm.runInContext('showLiveDevices("robot")',context);
click();assert.equal(context.activeId,'robot1');assert.deepEqual(calls.splice(0),[['showActive'],['details']]);
context.connected=false;click();assert.deepEqual(calls.splice(0),[['showActive'],['details']]);
context.connected=true;context.layoutMode=true;click();assert.deepEqual(calls.splice(0),[['selector']]);assert.equal(list.children.length,2);
list.children[1].action();assert.deepEqual(calls.splice(0),[['close'],['edit','device','robot1']]);
context.layoutMode=false;context.data.devices=[robot,robot2,light];click();assert.deepEqual(calls.splice(0),[['selector']]);assert.equal(list.children.length,3);
list.children[1].action();assert.deepEqual(calls.splice(0),[['close'],['showActive'],['details']]);
context.data.devices=[light];click();assert.deepEqual(calls.splice(0),[['selector']]);assert.equal(list.children.length,2);
assert.match(src,/<button[^>]+data-live-kind="robot"/);
console.log('OK: direct robot panel online/offline, selector in Organizza, multiple and empty inventory; no vacuum command.');
