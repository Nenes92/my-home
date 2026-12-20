const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');let val=null;const nodes={};const window={};const ctx={window,Date,localStorage:{getItem:()=>val},sessionStorage:{getItem:()=>null},document:{getElementById(id){return nodes[id]??={setAttribute(){}}}}};vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../home-day.js'),'utf8'),ctx);const day=window.MyHomeDay;const now=new Date(2026,11,16,21,30);val=JSON.stringify({weather:'🌧️ 12°',at:+now});day.render(now);assert.equal(nodes['home-greeting'].textContent,'Buonasera');assert.equal(nodes['home-day-symbol'].textContent,'🎄');assert.equal(nodes['home-weather'].textContent,'🌧️ 12°');assert.equal(nodes['home-weather'].hidden,false);assert.equal(day.moon(new Date(Date.UTC(2000,0,6,18,14))).symbol,'🌑');val=JSON.stringify({weather:'🌧️ 12°',at:+now-3600001});day.render(now);assert.equal(nodes['home-weather'].hidden,true);console.log('OK: saluto, Natale, fase lunare, meteo reale e scadenza');
for(const [month,date,expected,symbol] of [
  [11,1,'24 giorni','🎄'],[11,20,'5 giorni','🎄'],[11,24,'1 giorno','🎄'],
  [11,25,'Buon Natale!','🎄'],[11,26,'','🎄'],[0,7,'','🎄'],
  [0,8,'','❄️'],[9,31,'','🎃']
]){
  day.render(new Date(2026,month,date,12));
  assert.equal(nodes['home-christmas-count'].textContent,expected);
  assert.equal(nodes['home-christmas-count'].hidden,!expected);
  assert.equal(nodes['home-day-symbol'].textContent,symbol);
}
console.log('OK: conto alla rovescia natalizio e altri simboli invariati');

assert.equal(nodes['home-moon-phase'].textContent,day.moon(new Date(2026,9,31,12)).phase);
assert.equal(day.moon(new Date(Date.UTC(2000,0,6,18,14))).phase,'Luna nuova');
console.log('OK: nome della fase lunare visibile');
for(const [year,month,date] of [[2026,3,5],[2027,2,28],[2028,3,16],[2038,3,25]]){
 const e=day.easterDate(year);assert.equal(e.getMonth(),month);assert.equal(e.getDate(),date);
 assert.equal(day.theme(e).key,'easter');
 assert.equal(day.theme(new Date(year,month,date-7,20)).key,'easter');
 assert.equal(day.theme(new Date(year,month,date+1,12)).key,'easter');
 assert.notEqual(day.theme(new Date(year,month,date+2,12)).key,'easter');
}
for(const [year,month,date,hour,key] of [[2026,11,1,20,'christmas'],[2027,0,7,23,'christmas'],[2027,0,8,12,'winter'],[2027,0,8,23,'night'],[2026,9,23,12,'autumn'],[2026,9,24,12,'halloween'],[2026,10,1,12,'autumn'],[2026,4,8,12,'spring'],[2026,6,8,12,'summer']]){
 const t=day.overlayInfo('day',new Date(year,month,date,hour));assert.equal(t.key,key);assert(t.title&&t.period&&t.detail&&t.particles.length);
}
assert.equal(day.overlayInfo('day',new Date(2026,11,20,20)).stat,'5 giorni a Natale');
assert.equal(day.overlayInfo('day',new Date(2026,11,25,20)).stat,'Buon Natale!');
assert.equal(day.overlayInfo('day',new Date(2026,11,26,20)).stat,'');
const epoch=Date.UTC(2000,0,6,18,14),cycle=29.530588853*86400000;
for(let i=0;i<8;i++){
 const now=new Date(epoch+cycle*i/8),m=day.moon(now),info=day.overlayInfo('moon',now);
 assert.equal(m.index,i);assert(m.illuminated>=0&&m.illuminated<=100);assert(info.detail&&info.period.includes('indicativa'));assert(info.stat.includes('circa'));
}
assert.equal(day.moon(new Date(epoch+cycle/2)).illuminated,100);
assert.equal(day.moon(new Date(epoch)).illuminated,0);
console.log('OK: Pasqua mobile, priorità festività, stagioni, notte, condizione del conto alla rovescia e stima lunare.');
