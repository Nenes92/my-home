/* Local day information and accessible seasonal/lunar overlays. Weather is from HA only. */
(()=>{
  const phases=['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'];
  const names=['Luna nuova','Luna crescente','Primo quarto','Gibbosa crescente','Luna piena','Gibbosa calante','Ultimo quarto','Luna calante'];
  const explanations=[
    'La Luna si trova quasi nella stessa direzione del Sole: da Terra ne vediamo soprattutto il lato non illuminato.',
    'Dopo la Luna nuova, la parte illuminata visibile cresce ogni sera. Compare una falce luminosa.',
    'Vediamo illuminata circa metà della Luna. La parte luminosa continua ad aumentare.',
    'Più della metà del disco appare illuminata. La Luna si avvicina al plenilunio.',
    'Quasi tutto il disco visibile è illuminato dal Sole. È il momento del plenilunio.',
    'Dopo il plenilunio, la porzione illuminata diminuisce, ma è ancora più della metà.',
    'Vediamo circa metà del disco illuminato. La porzione luminosa sta diminuendo.',
    'La falce diventa sempre più sottile, fino alla prossima Luna nuova.'
  ];
  function moon(date){
    const cycle=29.530588853,epoch=Date.UTC(2000,0,6,18,14),days=(date.getTime()-epoch)/86400000;
    const age=((days%cycle)+cycle)%cycle,fraction=age/cycle,i=Math.round(fraction*8)%8;
    return {symbol:phases[i],label:names[i]+' (fase indicativa)',phase:names[i],description:explanations[i],
      illuminated:Math.round((1-Math.cos(2*Math.PI*fraction))*50),age:Math.round(age*10)/10,index:i};
  }
  // Gregorian Easter calculation, in the local civil calendar. Easter week + Easter Monday.
  function easterDate(y){
    const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3);
    const h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);
    const n=h+l-7*m+114;return new Date(y,Math.floor(n/31)-1,n%31+1,12);
  }
  const civilDay=date=>Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000;
  const seasonThemes={
    spring:{symbol:'🌷',title:'Primavera',period:'Marzo – maggio',detail:'Fiori, germogli e farfalle: la natura si risveglia.',particles:['🌸','🌷','🦋','🌿']},
    summer:{symbol:'🌻',title:'Estate',period:'Giugno – agosto',detail:'Sole, fiori e giornate lunghe: è tempo di estate.',particles:['☀️','🌻','✨','🌼']},
    autumn:{symbol:'🍂',title:'Autunno',period:'Settembre – novembre',detail:'I colori del bosco cambiano e le foglie cadono.',particles:['🍂','🍁','🌰','🍃']},
    winter:{symbol:'❄️',title:'Inverno',period:'Dicembre – febbraio',detail:'Giornate più brevi, aria fresca e fiocchi di neve.',particles:['❄️','✦','❄️','✨']}
  };
  const festivals={
    christmas:{symbol:'🎄',title:'Periodo natalizio',period:'1 dicembre – 7 gennaio',detail:'Luci, regali e neve per festeggiare il Natale.',particles:['❄️','✨','🎁','⭐']},
    halloween:{symbol:'🎃',title:'Halloween',period:'24 – 31 ottobre',detail:'Zucche, fantasmini e pipistrelli per la notte più misteriosa dell’anno.',particles:['👻','🦇','🍬','🎃']},
    easter:{symbol:'🐣',title:'Pasqua',period:'Dalla domenica delle Palme a Pasquetta',detail:'Pulcini, uova colorate e fiori di primavera.',particles:['🐣','🥚','🌷','🐇']}
  };
  function theme(date){
    const m=date.getMonth()+1,d=date.getDate(),h=date.getHours();
    if(m===12||m===1&&d<=7)return {key:'christmas',...festivals.christmas};
    if(m===10&&d>=24)return {key:'halloween',...festivals.halloween};
    const delta=civilDay(date)-civilDay(easterDate(date.getFullYear()));
    if(delta>=-7&&delta<=1)return {key:'easter',...festivals.easter};
    const key=m>=3&&m<=5?'spring':m>=6&&m<=8?'summer':m>=9&&m<=11?'autumn':'winter',season=seasonThemes[key];
    // Preserve the previous evening/night icon, but keep the current season in the overlay.
    if(h<6||h>=19)return {key:'night',symbol:'🌌',title:'Notte · '+season.title,period:'Dalle 19:00 alle 06:00 · '+season.period,detail:'Il cielo si riempie di stelle. '+season.detail,particles:['✦','✨','⭐',season.symbol]};
    return {key,...season};
  }
  function daily(date){const t=theme(date);return [t.symbol,t.key==='night'?'Notte':t.title];}
  // Calendar days (not elapsed hours): safe across midnight and DST.
  function christmasCountdown(date){
    if(date.getMonth()!==11||date.getDate()>25)return null;
    const days=25-date.getDate();return {days,text:days===0?'Buon Natale!':days===1?'1 giorno':days+' giorni',label:days===0?'Buon Natale!':days===1?'1 giorno a Natale':days+' giorni a Natale'};
  }
  const conditions={'☀️':'Sereno','🌙':'Notte serena','☁️':'Nuvoloso','⛅':'Parzialmente nuvoloso','🌧️':'Pioggia','❄️':'Neve','🌫️':'Nebbia','💨':'Vento'};
  function weather(now){let v;try{v=JSON.parse(localStorage.getItem('my-home-live-summary')||sessionStorage.getItem('my-home-live-summary'))}catch{}if(!v||typeof v.weather!=='string'||!Number.isFinite(v.at)||now-v.at<0||now-v.at>3600000)return null;const k=Object.keys(conditions).find(x=>v.weather.startsWith(x));if(!k)return null;const temp=v.weather.slice(k.length).trim();return {symbol:k+( /^-?\d+(?:[.,]\d+)?°$/.test(temp)?' '+temp:''),label:conditions[k]};}
  function render(now=new Date()){
    const $=id=>document.getElementById(id),h=now.getHours();
    $('home-clock').textContent=now.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});$('home-date').textContent=now.toLocaleDateString('it-IT',{weekday:'short',day:'numeric',month:'short'});$('home-greeting').textContent=h<6?'Buonanotte':h<12?'Buongiorno':h<18?'Buon pomeriggio':'Buonasera';
    const m=moon(now),[symbol,label]=daily(now);$('home-moon').textContent=m.symbol;$('home-moon').title=m.label;const phase=$('home-moon-phase');if(phase)phase.textContent=m.phase;
    const mb=$('home-moon-button');if(mb)mb.setAttribute('aria-label',m.label+' · scopri la fase lunare');
    $('home-day-symbol').textContent=symbol;$('home-day-symbol').title=label;
    const countdown=christmasCountdown(now),count=$('home-christmas-count');if(count){count.hidden=!countdown;count.textContent=countdown?.text||'';count.title=countdown?.label||'';}
    const db=$('home-day-button');if(db)db.setAttribute('aria-label',label+(countdown?' · '+countdown.label:'')+' · scopri il periodo');
    const w=weather(now),el=$('home-weather');el.hidden=!w;el.textContent=w?.symbol||'';el.title=w?.label||'';el.setAttribute('aria-label',w?.label||'');
  }
  function overlayInfo(kind,now=new Date()){
    if(kind==='moon'){
      const m=moon(now);
      return {key:'moon',symbol:m.symbol,title:m.phase,detail:m.description,
        period:'Ciclo lunare · stima indicativa',stat:m.illuminated+'% illuminata circa',extra:'Età lunare: circa '+m.age.toLocaleString('it-IT')+' giorni dalla Luna nuova. Il ciclo dura mediamente 29,5 giorni.',
        particles:['✦','⋆','✨','✧']};
    }
    const t=theme(now),count=christmasCountdown(now);
    return {...t,stat:count?.label||'',extra:''};
  }
  function openOverlay(kind,now=new Date()){
    const $=id=>document.getElementById(id),dialog=$('home-day-dialog');if(!dialog)return;
    const info=overlayInfo(kind,now);
    dialog.dataset.theme=info.key;
    $('home-scene-art').textContent=info.symbol;
    $('home-scene-title').textContent=info.title;
    $('home-scene-period').textContent=info.period;
    $('home-scene-description').textContent=info.detail;
    for(const [id,value] of [['home-scene-stat',info.stat],['home-scene-extra',info.extra]]){
      const node=$(id);node.textContent=value||'';node.hidden=!value;
    }
    const particles=$('home-scene-particles');particles.replaceChildren();
    // Deterministic placements, no timer or animation outside the modal.
    for(let i=0;i<16;i++){
      const p=document.createElement('span'),angle=(i/16)*Math.PI*2;
      p.textContent=info.particles[i%info.particles.length];p.style.setProperty('--dx',(Math.cos(angle)*(126+(i%3)*15)).toFixed(1)+'px');p.style.setProperty('--dy',(Math.sin(angle)*(85+(i%3)*12)).toFixed(1)+'px');
      p.style.setProperty('--delay',(i%5*.11)+'s');p.style.setProperty('--spin',(i%2?40:-40)+'deg');particles.append(p);
    }
    if(!dialog.open)dialog.showModal();
  }
  function bind(){
    const $=id=>document.getElementById(id),dialog=$('home-day-dialog');
    if(!dialog||dialog.dataset.bound)return;
    dialog.dataset.bound='1';
    $('home-day-button').addEventListener('click',()=>openOverlay('day'));
    $('home-moon-button').addEventListener('click',()=>openOverlay('moon'));
    $('home-scene-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}});
  }
  window.MyHomeDay={render,moon,daily,weather,christmasCountdown,easterDate,theme,overlayInfo,openOverlay,bind};
})();
