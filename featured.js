(() => {
  'use strict';
  const root=document.querySelector('[data-daily-feature]');
  if(!root)return;
  const D=window.OrphanData,A=window.Arcade;let current=0;
  async function refresh(){
    const id=D.dailyId(),day=new Date().toISOString().slice(0,10);
    root.querySelector('[data-feature-id]').textContent='Orphan #'+id;
    root.querySelector('[data-feature-day]').textContent=day+' UTC · same for everyone';
    root.href='explorer.html?id='+id;
    if(id===current)return;current=id;
    const image=root.querySelector('img');image.hidden=true;
    try{
      const row=(await D.load()).rows[id-1];
      let src=await D.thumbnail(row);
      if(!src){const r=await A.lookup(id);if(r.img)src=D.rememberThumbnail(row,r.img)||r.img.src;}
      if(src&&id===current){image.src=src;image.alt='Featured original Orphan #'+id;image.hidden=false;}
    }catch{}
  }
  refresh();document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});setInterval(refresh,60000);
})();
