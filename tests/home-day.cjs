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
