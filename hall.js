(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const a = window.Arcade;
  const icons = {
    arrow:'M4 12h16m-7-7 7 7-7 7', out:'M5 19 19 5M6 5h13v13',
    down:'M12 4v16M5 13l7 7 7-7', play:'M6 3v18l15-9z',
    sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
    muted:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
    menu:'M2 5h20M2 12h20M2 19h20', close:'M4 4l16 16M4 20 20 4',
    cup:'M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2v1q0 6 6 6m10-7h4v1q0 6-6 6M12 14v6m-5 1h10',
    pad:'M7 6H5l-3 5v8h3l4-4h6l4 4h3v-8l-3-5H7zm0 3v5m-2-2.5h4M15 12h1m1-2h1',
    card:'M2 4h20v16H2ZM6 8h4v4H6Zm-1 8h6m3-7h5m-5 5h4',
    bolt:'M14 2 4 14h7l-1 8 10-13h-7z', save:'M12 2v13m-5-5 5 5 5-5M4 15v6h16v-6',
    info:'M12 8V6m0 12v-8M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0',
    room:'M3 21h18M6 21V3h12v18m-5-9h2', refresh:'M4 10a8 8 0 1 1 1 7M4 4v7h7',
    copy:'M8 8h12v13H8ZM4 16H3V3h12v2', check:'M3 12l6 6L21 5',
    star:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z'
  };
  function icon(key) {
    return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','bolt'].includes(key)?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>';
  }
  const header = $('header.site');
  const current = document.body.dataset.page;
  const nav = [['home','main','Arcade'],['scores','leaderboard','Scores'],['studio','shop','Studio'],['explorer','explorer','Collection']];
  header.innerHTML = `<div class="wrap bar">
    <a class="brand" href="main.html"><img width="38" height="32" src="pad.svg" alt="">Rugged Orphans</a>
    <nav id="nav" aria-label="Main">${nav.map(([key,file,label])=>`<a href="${file}.html" ${(key===current||(key==='explorer'&&current==='nft'))?'aria-current="page"':''}>${label}</a>`).join('')}<a href="discord.html" class="on-phone">Community</a></nav>
    <div class="tools">
      <button id="audio" class="square" title="Arcade menu and daily puzzle sound" aria-label="Arcade menu and daily puzzle sound"></button>
      <a class="linebtn community" href="discord.html">Community ${icon('arrow')}</a>
      <button class="square on-phone" aria-controls="nav" aria-expanded="false" aria-label="Menu" id="menu">${icon('menu')}</button>
    </div></div>`;
  $('footer.site').innerHTML = `<div class="wrap"><span>Rugged Orphans <b>✦</b> ApeChain</span>
    <a href="intro.html">Play intro</a><a href="https://opensea.io/collection/rugged-orphans" target="_blank" rel="noopener noreferrer">OpenSea ↗</a><a href="discord.html">Community</a></div>`;
  // Total homepage visits: first-party UI, anonymous number-only external badge.
  // Both home URLs share one count; inner-page navigation does not increment it.
  if(current==='home'&&['ruggedorphans.xyz','www.ruggedorphans.xyz'].includes(location.hostname)){
    const count=document.createElement('img');
    count.className='visit-count';
    count.alt='Total homepage visits';
    count.referrerPolicy='no-referrer';
    count.hidden=true;
    count.addEventListener('load',()=>{
      // Ignore oversized provider error badges instead of showing error text.
      if(count.naturalHeight>0 && count.naturalWidth/count.naturalHeight<=4.5) count.hidden=false;
    },{once:true});
    $('footer.site .wrap').append(count);
    count.src='https://hits.sh/www.ruggedorphans.xyz.svg?view=total&style=flat-square&label=%E2%80%8B&color=transparent&labelColor=transparent';
  }
  const menu=$('#menu');
  function toggle(open) {
    header.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.innerHTML=icon(open?'close':'menu');
  }
  menu.onclick=()=>toggle(!header.classList.contains('open'));
  document.addEventListener('keydown',e=>{ if(e.key==='Escape' && header.classList.contains('open')) { toggle(false); menu.focus(); } });
  document.addEventListener('click',e=>{if(!header.contains(e.target) && header.classList.contains('open') && !e.composedPath().includes(menu)) toggle(false);});
  let audio, sound=a.get('audio')==='1';
  function paintSound(){
    $('#audio').setAttribute('aria-pressed',String(sound));
    $('#audio').innerHTML=icon(sound?'sound':'muted');
  }
  function beep(notes=[392,523]) {
    if(!sound) return;
    try {
      audio ||= new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==='suspended') audio.resume();
      notes.forEach((f,i)=>{
        const o=audio.createOscillator(), gain=audio.createGain(), start=audio.currentTime+i*.077;
        o.type='square'; o.frequency.value=f;
        gain.gain.setValueAtTime(.034,start); gain.gain.exponentialRampToValueAtTime(.0001,start+.13);
        o.connect(gain); gain.connect(audio.destination); o.start(start); o.stop(start+.14);
      });
    } catch {}
  }
  $('#audio').onclick=()=>{ sound=!sound; a.put('audio',sound?1:0); paintSound(); beep(); };
  paintSound();
  document.querySelectorAll('[data-icon]').forEach(n=>n.innerHTML=icon(n.dataset.icon));
  const formatted = (game,n)=>!n?'—':n.toLocaleString('en-US')+(game.id==='arena'?'% damage':game.id==='bag'?(n===1?' banana':' bananas'):game.id==='repair'?' moves':' pts');
  function refreshScores() {
    document.querySelectorAll('[data-best]').forEach(el=>{
      const g = a.games.find(item=>item.id===el.dataset.best);
      const n=a.best(g.id);
      el.textContent = !n && el.dataset.empty ? el.dataset.empty : formatted(g,n);
    });
    document.querySelectorAll('[data-streak]').forEach(el=>el.textContent=a.streak());
  }
  document.querySelectorAll('[data-records]').forEach(el=>{
    el.innerHTML=a.games.map(g=>`<a href="${g.file}"><span class="gameicon ${g.id}"><svg viewBox="0 0 48 40" aria-hidden="true"><use href="cabinets.svg#${g.id}"/></svg></span>
    <span>${g.name}<small>${g.id==='repair'?'Today · Fewest moves':g.type}</small></span><strong data-best="${g.id}"></strong>${icon('arrow')}</a>`).join('');
  });
  function badges(){
    if(!$('#medals'))return;
    const medals=a.medals();
    $('#total').textContent=medals.filter(m=>m[2]).length+' / '+medals.length;
    $('#medals').innerHTML=medals.map(([name,task,earned])=>`<li class="${earned?'earned':''}">${icon(earned?'check':'star')}<div>${name}<small>${task}</small></div></li>`).join('');
  }
  function sync() {
    refreshScores(); badges();
    if(a.private()) document.querySelectorAll('[data-storage]').forEach(el=>el.textContent='Saving is blocked in this browser. Progress may disappear when you leave.');
  }
  window.addEventListener('pageshow',sync);
  window.addEventListener('storage',sync);
  sync();
  let joke=0;
  const quotes=[
    'Dev said he’d be back in five. That was three chains ago.',
    'Looking for utility? You’re standing in it. Try fixing the lights.',
    'We’ve got a roadmap. Someone’s after hanging it in the jacks.',
    'You’re still here? Fair play. I stuck a badge in your scores.',
    'Try typing 88mph on the old PC. Don’t tell the insurance lads.',
    'Six games, zero gas. The electric bill’s a different story.'
  ];
  let timer;
  document.querySelectorAll('[data-chat]').forEach(button=>button.onclick=()=>{
    beep([460,330,460]);
    const box=$('#speech');
    box.textContent=quotes[joke++ % quotes.length];
    if(joke===4) a.put('clerk',1);
    box.hidden=false;
    clearTimeout(timer);
    timer=setTimeout(()=>box.hidden=true,5500);
  });
  if($('#speech')) $('#speech').onclick=()=>$('#speech').hidden=true;
  if($('#reveal')) $('#reveal').onclick=e=>{
    const open=$('.map').classList.toggle('marked');
    e.currentTarget.textContent=open?'Hide numbers':'Show numbers';
    e.currentTarget.setAttribute('aria-pressed',String(open));
  };
  const notice = document.createElement('div');
  notice.className='toast'; notice.setAttribute('role','status'); document.body.append(notice);
  let hide;
  function toast(message) {
    notice.textContent=message;
    notice.classList.add('show');
    clearTimeout(hide); hide=setTimeout(()=>notice.classList.remove('show'),3300);
  }
  async function copy(value,success='Copied') {
    try { await navigator.clipboard.writeText(value); toast(success); }
    catch { window.prompt('Select and copy',value); }
  }
  Object.assign(a,{icon,beep,copy,toast,formatted});
})();
