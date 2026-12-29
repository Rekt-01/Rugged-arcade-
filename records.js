/* All cabinet records live on this device. No account, external score service or wallet. */
(() => {
  'use strict';
  const fallback = new Map();
  let privateMode = false;
  function get(key) {
    if (fallback.has(key)) return fallback.get(key);
    try { return localStorage.getItem('ro.' + key); }
    catch { privateMode = true; return null; }
  }
  function put(key, value) {
    try { localStorage.setItem('ro.' + key, String(value)); fallback.delete(key); }
    catch { privateMode = true; fallback.set(key, String(value)); }
  }
  const games = [
    {id:'repair', name:'Rug Repair', file:'daily.html', type:'Daily puzzle', unit:'moves'},
    {id:'invaders', name:'Rugged Invaders', file:'arcade1.html', type:'Space shooter', legacy:'ruggedInvadersHighScore10'},
    {id:'bag', name:"Don’t Fumble the Bag", file:'arcade2.html', type:'30 second rush', unit:'bananas'},
    {id:'pinball', name:'Rug Pinball', file:'arcade-3.html', type:'Pinball', legacy:'rugPinballBestV3'},
    {id:'arena', name:'Rug Arena', file:'arcade4.html', type:'Fighter · Landscape', unit:'% damage'},
    {id:'world', name:'Rugged World', file:'arcade5.html', type:'Platformer'}
  ];
  const day = (time=Date.now()) => new Date(time).toISOString().slice(0,10);
  const number = n => Number.isSafeInteger(+n) && +n>0 ? +n : 0;
  function best(id) {
    if (id === 'repair') return (get('run.'+day()) || '').length;
    const legacy = games.find(g => g.id===id)?.legacy;
    const n = number(get('best.' + id));
    try { return legacy ? Math.max(n, number(localStorage.getItem(legacy))) : n; }
    catch { return n; }
  }
  const cache = {};
  function score(id, value) {
    if (!number(value) || value <= (cache[id] || 0)) return;
    if (value > number(get('best.' + id))) put('best.' + id, value);
    cache[id] = value;
  }
  function streak() {
    let count = 0, date = Date.parse(day());
    if (!best('repair')) date -= 86400000;
    while (count < 9999 && get('run.'+day(date))) { count++; date -= 86400000; }
    return count;
  }
  function medals() {
    return [
      ['Power restored', 'Solve a daily board', !!get('fixed')],
      ['On a roll', 'Solve three days in a row', !!get('triple')],
      ['Bag holder', 'Catch ten bananas', best('bag')>=10],
      ['Space cadet', 'Score 1,000 in Invaders', best('invaders')>=1000],
      ['Bumper club', 'Score 500 in Pinball', best('pinball')>=500],
      ['Otter control', 'Deal 100% damage in the Arena', best('arena')>=100],
      ['World tour', 'Score 1,000 in Rugged World', best('world')>=1000],
      ['Night shift', 'Get the clerk talking', !!get('clerk')],
      ['Time traveller', 'Find 88 mph on the old PC', !!get('roads')]
    ];
  }
  window.Arcade = {get,put,best,score,games,day,streak,medals,private:()=>privateMode};
})();
