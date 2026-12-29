(() => {
  'use strict';
  const $=sel=>document.querySelector(sel);
  const a=window.Arcade, c=window.Circuit;
  const query=new URLSearchParams(location.search);
  const validDay=value=>/^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    a.day(Date.parse(value))===value && value<=a.day();
  let stamp=validDay(query.get('day'))?query.get('day'):a.day();
  let board,cells,history,best,opponent,practice=false,buttons,solved;
  let storedDate=a.day();
  const moves=n=>n+(n===1?' move':' moves');
  const message=text=>$('#outcome').textContent=text;
  function paint() {
    const {win,lit}=c.trace(board,cells);
    buttons.forEach((b,i)=>{
      b.classList.remove('hinted');
      b.classList.toggle('lit',lit.has(i));
      b.setAttribute('aria-disabled',String(win));
      const sides=['up','right','down','left'].filter((_,j)=>cells[i]&(1<<j));
      b.setAttribute('aria-label',`Row ${Math.floor(i/5)+1}, column ${i%5+1}. ${i===board.start?'Source. ':i===board.end?'Socket. ':''}${sides.join(' and ')}${lit.has(i)?', powered':''}`);
      b.querySelectorAll(':scope > svg path').forEach((p,j)=>p.style.display=cells[i]&(1<<j)?'':'none');
    });
    $('#moves').textContent=moves(history.length);
    $('#board').classList.toggle('live',win);
    return win;
  }
  function finish() {
    solved=true;
    const n=history.length;
    a.beep([330,440,554,660,880]);
    if(!practice) {
      const previous=a.get('run.'+stamp);
      best=c.verify(board,previous)&&previous.length<=n?previous:history;
      a.put('run.'+stamp,best);
      a.put('fixed',1);
      const streak=a.streak();
      if(streak>=3) a.put('triple',1);
      $('[data-streak]').textContent=streak;
      $('#share').hidden=false;
      if(a.private()) $('[data-storage]').textContent='Saving is blocked. Copy your challenge link before leaving.';
    }
    const diff=opponent.length-n;
    const response=opponent?(diff>0?'You won by '+moves(diff)+'!':diff===0?'Dead heat!':'They beat you by '+moves(-diff)+'.'):'The dev takes all the credit.';
    message('Power restored in '+moves(n)+'. '+response+(best?' Best · '+moves(best.length)+'.':''));
    $('#reset').innerHTML=a.icon('refresh')+'Replay';
    $('#hint').disabled=true;
    $('#outcome').classList.add('success');
    if(innerWidth<801) $('#outcome').scrollIntoView({block:'center'});
  }
  function rotate(index) {
    if(solved)return;
    if(history.length>=250) { a.toast('250 turns! Reset to give it another go.'); return; }
    cells[index]=c.turn(cells[index]);
    history+=String.fromCharCode(index+97);
    if(paint())finish();
    else {
      a.beep([240+c.trace(board,cells).lit.size*30]);
      if(history.length===250)message('Out of moves. Reset the board to try again.');
    }
  }
  function reset() {
    cells=board.initial.slice();
    history=''; solved=false;
    $('#reset').innerHTML=a.icon('refresh')+'Reset';
    $('#hint').disabled=false;
    $('#outcome').classList.remove('success');
    message(best?'Your best · '+moves(best.length):practice?'Practice run · No score saved':'Follow the green cable from the bolt.');
    paint();
  }
  function setup() {
    board=c.generate(practice?'p'+Math.random():stamp);
    const record=a.get('run.'+stamp),target=query.get('run');
    best=!practice && c.verify(board,record)?record:'';
    opponent=!practice && stamp===query.get('day') && c.verify(board,target)?target:'';
    const old=stamp!==a.day();
    $('#mode').textContent=practice?'Free play':old?'Past challenge':'Daily challenge';
    $('#when').textContent=practice?'Practice':stamp+' UTC';
    $('#challenge').textContent=opponent?'Beat your friend · '+moves(opponent.length):'';
    $('#challenge').hidden=!opponent;
    $('#mix').textContent=practice||old?'Today':'Practice';
    $('#share').hidden=!best;
    $('#board').replaceChildren();
    buttons=cellsFromBoard();
    reset();
  }
  function cellsFromBoard(){
    return board.initial.map((_,i)=>{
      const b=document.createElement('button');
      b.className='tile';
      b.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 32V0"/><path d="M32 32H64"/><path d="M32 32V64"/><path d="M32 32H0"/><circle cx="32" cy="32" r="6"/></svg>';
      if(i===board.start) b.insertAdjacentHTML('beforeend','<span class="source">'+a.icon('bolt')+'</span>');
      if(i===board.end) b.insertAdjacentHTML('beforeend','<span class="socket"></span>');
      b.onclick=()=>rotate(i);
      b.onkeydown=e=>{
        const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5}[e.key];
        if(offset) { e.preventDefault(); buttons[i+offset]?.focus(); }
      };
      $('#board').append(b);
      return b;
    });
  }
  $('#hint').onclick=()=>{
    for(const [i,target] of board.solution) if(cells[i]!==target) {
      buttons[i].classList.add('hinted');
      buttons[i].focus({preventScroll:true});
      a.toast('Rotate the gold tile until it fits the path.');
      break;
    }
  };
  $('#reset').onclick=reset;
  $('#mix').onclick=()=>{
    practice=!practice && stamp===a.day();
    stamp=a.day(); setup();
  };
  $('#copy').onclick=()=>{
    if(!best)return;
    const url=new URL('daily.html',location.href);
    url.searchParams.set('day',stamp);url.searchParams.set('run',best);
    a.copy(url.href,'Challenge link copied');
  };
  setup();
  function rollover(){
    if(storedDate!==a.day()) {
      storedDate=a.day();
      if(!practice) {
        $('#mode').textContent='Past challenge';
        $('#mix').textContent='Today';
        a.toast('New board available. Tap Today when you’re ready.');
      }
    }
  }
  setInterval(rollover,30000);
  document.addEventListener('visibilitychange',rollover);
})();
