/* Verify the home shortcut uses the existing map TV action, without sending a command.
   Local simulation only; the physical TV is not contacted. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../smart-home.html'),'utf8');
const range=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)+start.length));
const line=name=>src.split('\n').find(x=>x.startsWith(name));
const main={id:'d5',type:'tv',name:'LG OLED'},speaker={id:'s',type:'speaker',name:'Soundbar'},alt={id:'other',type:'tv',name:'Altro televisore'};
const calls=[];
const dialog={showModal:()=>calls.push(['dialog'])};
const list={children:[],replaceChildren(){this.children=[]},classList:{add(){}},append(x){this.children.push(x)}};
const elements={'light-dialog':dialog,'live-device-dialog':dialog,'live-device-list':list,'live-device-title':{}};
const context=vm.createContext({
 data:{devices:[speaker,alt,main]},tv:d=>d?.type==='tv',cam:d=>d?.type==='camera',audio:d=>['speaker','soundbar'].includes(d?.type),robot:d=>d?.type==='robot',
 media:s=>/^media_player\./.test(s?.entity_id||''),connected:true,layoutMode:false,window:{},activeId:null,
 linked:()=>null,available:()=>false,displayState:()=>null,showActive:()=>calls.push(['showActive']),q:id=>elements[id],$:id=>elements[id],
 openEditor:(type,d)=>calls.push(['edit',type,d.id]),command:()=>assert.fail('Shortcut must not send a command'),
 el:(tag,text)=>({tag,text}),musicCard:()=>({dataset:{}}),panelFigurine:()=>({}),deviceState:()=> 'Da collegare'
});
vm.runInContext([line('function isFixedAV('),line('const mediaReady='),line('const tvAwake='),range('function liveTvDevice(','function livePaint('),line('window.haDetails='),line('function showLiveDevices(')].join('\n'),context);
const value=expr=>vm.runInContext(expr,context);
assert.equal(value('liveTvDevice().id'),'d5');
assert.equal(value('liveTvState(liveTvDevice(),{entity_id:"media_player.tv",state:"on"})'),'Accesa');
for(const s of ['off','standby'])assert.equal(value('liveTvState(liveTvDevice(),{entity_id:"media_player.tv",state:"'+s+'"})'),'Spenta');
for(const s of ['unknown','unavailable'])assert.equal(value('liveTvState(liveTvDevice(),{entity_id:"media_player.tv",state:"'+s+'"})'),'—');
assert.equal(value('liveTvState(liveTvDevice(),null)'),'—');
value('showLiveDevices("tv")');assert.equal(context.activeId,'d5');assert.deepEqual(calls.splice(0),[['showActive'],['dialog']]);
context.connected=false;value('showLiveDevices("tv")');assert.deepEqual(calls.splice(0),[['showActive'],['dialog']]);
context.connected=true;context.layoutMode=true;value('showLiveDevices("tv")');assert.deepEqual(calls.splice(0),[['edit','device','d5']]);
context.layoutMode=false;context.data.devices=[speaker,alt];value('showLiveDevices("tv")');assert.equal(context.activeId,'other');assert.deepEqual(calls.splice(0),[['showActive'],['dialog']]);
context.data.devices=[speaker];assert.equal(value('liveTvDevice()'),null);value('showLiveDevices("tv")');assert.deepEqual(calls.splice(0),[['dialog']]);assert.equal(elements['live-device-title'].textContent,'Televisori');
context.data.devices=[alt,{id:'second',type:'tv',name:'Seconda TV'}];assert.equal(value('liveTvDevice()'),null);assert.equal(value('liveTvState(null,null)'),'Scegli');value('showLiveDevices("tv")');assert.equal(list.children.length,3);assert.deepEqual(calls.splice(0),[['dialog']]);
assert.match(src,/data-live-kind="tv"[^>]*><b id="live-tv"/);assert.doesNotMatch(src,/id="live-offline"|data-live-kind="offline"/);
assert.match(src,/for\(const k of \['lights','audio','robot'\]\)/);
assert.match(src,/\['tv',panelFigurine\(liveTvDevice\(\)/);
console.log('OK: TV fissa del plastico, stati, apertura diretta online/offline, modo Organizza e scelta sicura di più TV.');
