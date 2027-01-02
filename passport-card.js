/* Local achievement artwork. Never a token, prize or ownership certificate. */
(function(root){
  'use strict';
  function tier(n){
    return n>=1111?'VAULT LEGEND':n>=500?'RUG ARCHIVIST':n>=100?'ORPHAN HUNTER':n>=25?'RUG SURVIVOR':n>=1?'FRESHLY RUGGED':'NEW RECRUIT';
  }
  function draw(canvas,{discovered=0,favorites=0,daily=false}={}){
    const limit=v=>Math.max(0,Math.min(1111,Number.isInteger(v)?v:0));
    discovered=limit(discovered);favorites=limit(favorites);
    const W=canvas.width=1080,H=canvas.height=1080,c=canvas.getContext('2d');
    const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    const text=(s,x,y,px,color,face='Jersey,monospace',max=900)=>{c.fillStyle=color;c.font=px+'px '+face;c.fillText(s,x,y,max);};
    fill(0,0,W,H,'#0e0b19');
    const g=c.createRadialGradient(780,380,0,500,500,800);g.addColorStop(0,'#4d315e');g.addColorStop(1,'#151020');fill(0,0,W,H,g);
    for(let i=0;i<W;i+=48){fill(i,0,1,H,'#ffffff0d');fill(0,i,W,1,'#ffffff0d');}
    fill(30,30,1020,1020,'#ffda56');fill(38,38,1004,1004,'#1a1428');
    fill(75,76,930,52,'#68f3cf');text('RUGGED ORPHANS   /   EXPLORER CLUB',97,113,32,'#140c1c');
    text('ORPHAN',80,240,126,'#fff6df');text('PASSPORT',80,337,126,'#ffda56');
    text(tier(discovered),80,420,53,'#68f3cf');
    text(discovered.toLocaleString('en-US')+' / 1,111',80,579,146,'#fff6df');text('ORPHANS DISCOVERED',84,637,34,'#c9b9d1','700 Space,sans-serif');
    fill(84,675,912,28,'#3b2b4d');fill(84,675,912*discovered/1111,28,'#68f3cf');
    text(favorites+' FAVOURITES',84,776,58,'#ffda56');
    text(daily?'TODAY\'S DISCOVERY: COMPLETE':'TODAY\'S DISCOVERY: OPEN',84,842,37,'#e6d9ee');
    fill(75,900,930,3,'#49395d');text('RUGGED BUT STILL HERE',84,951,37,'#ffda56');
    text('LOCAL PROGRESS • NOT PROOF OF OWNERSHIP',84,994,24,'#c9b9d1','700 Space,sans-serif');
    return canvas;
  }
  const api={draw,tier};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.OrphanPassport=api;
})(typeof window==='object'?window:globalThis);
