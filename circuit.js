/* A board is identified by its seed. A shared result is a sequence of
   clockwise turns, never an arbitrary score supplied in the URL. */
(() => {
  'use strict';
  const up=1, right=2, down=4, left=8;
  const step={1:-5,2:1,4:5,8:-1};
  const turn=mask=>((mask<<1)&15)|(mask>>3);
  function generate(seed) {
    let n=1;
    for(const c of seed) n=(Math.imul(n,31)+c.charCodeAt(0))>>>0;
    function pick(count) {
      n=(Math.imul(1664525,n)+1013904223)>>>0;
      return Math.floor(n*count/4294967296);
    }
    // Five vertical jogs joined by horizontal segments guarantee a path.
    const start=pick(5)*5, solution=new Map();
    let row=start/5;
    for(let x=0;x<5;x++) {
      const next=(row+1+pick(4))%5;
      const dir=next>row?down:up, from=dir===up?down:up;
      solution.set(row*5+x,left|dir);
      while(row!==next) {
        row+=dir===down?1:-1;
        solution.set(row*5+x,from|(row===next?right:dir));
      }
    }
    const end=row*5+4;
    const initial=Array.from({length:25},(_,i)=>{
      let mask=solution.get(i) || (pick(2)?3:5);
      for(let j=pick(4);j;j--) mask=turn(mask);
      return mask;
    });
    initial[start]=solution.get(start)===9 ? 12 : 9;
    initial[end]=9;
    return {start,end,initial,solution};
  }
  function trace(board, cells) {
    let index=board.start, entry=left;
    const lit=new Set();
    while(index>=0 && index<25 && !lit.has(index) && (cells[index]&entry)) {
      lit.add(index);
      const exit=cells[index]^entry;
      if(index===board.end && exit===right) return {lit,win:true};
      if((exit===left && index%5===0)||(exit===right && index%5===4)) break;
      index+=step[exit]; entry=turn(turn(exit));
    }
    return {lit,win:false};
  }
  function verify(board, moves) {
    if(typeof moves!=='string'|| !/^[a-y]{1,250}$/.test(moves))return false;
    const cells=board.initial.slice();
    for(let i=0;i<moves.length;i++) {
      const j=moves.charCodeAt(i)-97;
      cells[j]=turn(cells[j]);
      if(trace(board,cells).win) return i===moves.length-1;
    }
    return false;
  }
  const api={generate,turn,trace,verify};
  if(typeof module!=='undefined') module.exports=api;
  else window.Circuit=api;
})();
