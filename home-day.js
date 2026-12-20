/* Small, local daily information; weather is exclusively from the existing HA summary. */
(()=>{
  const phases=['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'];
  const names=['Luna nuova','Luna crescente','Primo quarto','Gibbosa crescente','Luna piena','Gibbosa calante','Ultimo quarto','Luna calante'];
  function moon(date){const cycle=29.530588853,epoch=Date.UTC(2000,0,6,18,14);const days=(date.getTime()-epoch)/86400000;const fraction=((days%cycle)+cycle)%cycle/cycle;const i=Math.round(fraction*8)%8;return {symbol:phases[i],label:names[i]+' (fase indicativa)',phase:names[i]};}
  function daily(date){const m=date.getMonth()+1,d=date.getDate(),h=date.getHours();if(m===12||m===1&&d<=7)return ['🎄','Periodo natalizio'];if(m===10&&d>=24)return ['🎃','Halloween'];if(h<6||h>=19)return ['🌌','Notte'];if(m>=3&&m<=5)return ['🌷','Primavera'];if(m>=6&&m<=8)return ['🌻','Estate'];if(m>=9&&m<=11)return ['🍂','Autunno'];return ['❄️','Inverno'];}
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
    const m=moon(now),[symbol,label]=daily(now);$('home-moon').textContent=m.symbol;$('home-moon').title=m.label;$('home-moon').setAttribute('aria-label',m.label);const phase=$('home-moon-phase');if(phase)phase.textContent=m.phase;$('home-day-symbol').textContent=symbol;$('home-day-symbol').title=label;$('home-day-symbol').setAttribute('aria-label',label);
    const countdown=christmasCountdown(now),count=$('home-christmas-count');if(count){count.hidden=!countdown;count.textContent=countdown?.text||'';count.title=countdown?.label||'';count.setAttribute('aria-label',countdown?.label||'');}
    const w=weather(now),el=$('home-weather');el.hidden=!w;el.textContent=w?.symbol||'';el.title=w?.label||'';el.setAttribute('aria-label',w?.label||'');
  }
  window.MyHomeDay={render,moon,daily,weather,christmasCountdown};
})();
