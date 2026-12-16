/* Test the real wake selection and retry logic without contacting Home Assistant. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../smart-home.html'),'utf8');
const range=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)+start.length));
const wifi={entity_id:'button.tv_wake_on_lan_wifi',state:'unknown',attributes:{friendly_name:'TV Wake on LAN WiFi'}};
const ethernet={entity_id:'button.tv_wake_on_lan',state:'unknown',attributes:{friendly_name:'TV Wake on LAN'}};
const duplicate={entity_id:'button.other',state:'unknown',attributes:{friendly_name:'TV Wake on LAN'}};
const d={id:'d5',type:'tv',name:'TV'},on={state:'on'};
const sent=[],notes=[],answers=[];
const context=vm.createContext({
 tv:d=>d.type==='tv',norm:s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),
 tvWakeButtons:[wifi,ethernet],d,on,job:{},off:{state:'off'},
 tvAwake:s=>s?.state==='on',tvNotice:(d,msg)=>notes.push(msg),
 tvSendWake:async(d,job,b)=>sent.push(b.entity_id),tvWait:async()=>answers.shift()||null,
 feature:()=>false
});
vm.runInContext(range('function tvWakeType(','function tvCanWake(')+range('async function tvEnsureOn(','async function tvOperation('),context);
const value=expr=>vm.runInContext(expr,context);
const run=async(buttons,waits,expected,fail=false)=>{
 context.tvWakeButtons=buttons;sent.length=0;notes.length=0;answers.splice(0,answers.length,...waits);
 if(fail)await assert.rejects(value('tvEnsureOn(d,job,off)'),/non risponde/);
 else assert.equal(await value('tvEnsureOn(d,job,off)'),on);
 assert.deepEqual(sent,expected);
};
(async()=>{
 assert.equal(value('tvWakeButton(d).entity_id'),wifi.entity_id);
 assert.equal(value('tvAlternateWakeButton(d,tvWakeButton(d)).entity_id'),ethernet.entity_id);
 await run([wifi,ethernet],[on],[wifi.entity_id]);
 await run([wifi,ethernet],[null,null,on],[wifi.entity_id,ethernet.entity_id]);
 assert.match(notes.join(' '),/Ethernet/);
 await run([wifi],[null,null,on],[wifi.entity_id,wifi.entity_id]);
 await run([wifi,ethernet,duplicate],[null,null,on],[wifi.entity_id,wifi.entity_id]);
 await run([wifi,{...ethernet,state:'unavailable'}],[null,null,on],[wifi.entity_id,wifi.entity_id]);
 await run([ethernet],[null,null,on],[ethernet.entity_id,ethernet.entity_id]);
 await run([wifi,ethernet],[null,null,null],[wifi.entity_id,ethernet.entity_id],true);
 sent.length=0;assert.equal(await value('tvEnsureOn(d,job,on)'),on);assert.equal(sent.length,0);
 const order=[...src.matchAll(/data-live-kind="(lights|audio|tv|robot)"/g)].map(m=>m[1]);assert.deepEqual(order,['lights','audio','tv','robot']);
 console.log('OK: ordine icone, primo Wi-Fi invariato, fallback Ethernet univoco, ripetizione se assente, timeout e TV già accesa.');
})().catch(e=>{console.error(e);process.exitCode=1});
