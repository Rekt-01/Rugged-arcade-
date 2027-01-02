(() => {
  'use strict';
  const $=s=>document.querySelector(s), D=window.OrphanData, A=window.Arcade;
  const PAGE=12, KEY='rugged-orphans:passport:v1';
  let data, dailyDisplayed=0, passportCanvasReady=false, view='browse', mode='all', passMode='favorites', page=0, passPage=0,
      rare=false, id='', category=0, statsCategory=0, current=null;
  const traits=new Map();
  let passport={favorites:[],visited:[],daily:''}, storageOK=true;
  const validIds=v=>Array.isArray(v)?[...new Set(v.filter(x=>Number.isInteger(x)&&x>=1&&x<=D.CAP))]:[];
  try{
    const p=JSON.parse(localStorage.getItem(KEY)||'null');
    if(p){passport={favorites:validIds(p.favorites),visited:validIds(p.visited),daily:typeof p.daily==='string'?p.daily.slice(0,10):''};}
  }catch{storageOK=false;}
  let favorites=new Set(passport.favorites),visited=new Set(passport.visited);
  function save(){
    try{localStorage.setItem(KEY,JSON.stringify({favorites:[...favorites],visited:[...visited],daily:passport.daily}));}
    catch{storageOK=false;}
    passportHeader();
  }
  function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
  function btn(label,active,fn){const b=el('button','evo-pill',label);b.type='button';b.setAttribute('aria-pressed',String(active));b.onclick=fn;return b;}
  function pressed(n,on){n.setAttribute('aria-pressed',String(on));}
  function utc(){return new Date().toISOString().slice(0,10);}
  function passportHeader(){
    $('#passport-count').textContent=visited.size;
    $('#passport-total').textContent=visited.size.toLocaleString()+' / 1,111';
    $('#passport-progress').value=visited.size;
    $('#passport-daily').textContent=(passport.daily===utc()?'Today’s Orphan discovered ✓':'Discover today’s Orphan')+(storageOK?' · This device only':' · Browser storage unavailable');
    $('#daily-state').textContent=passport.daily===utc()?'Discovered today ✓':'No wallet. No wagers.';
    if(passportCanvasReady)drawPassport();
  }
  function toggleFav(row){
    if(favorites.has(row.id))favorites.delete(row.id);else favorites.add(row.id);
    save();
    document.querySelectorAll('[data-fav]').forEach(b=>{if(Number(b.dataset.fav)===row.id)setFav(b,row);});
    if(current?.id===row.id)setFav($('#detail-fav'),row,true);
    if(view==='passport'&&passMode==='favorites')renderPass();
  }
  function setFav(b,r,detail=false){const yes=favorites.has(r.id);b.textContent=detail?(yes?'★ Favourited':'☆ Favourite'):(yes?'★':'☆');pressed(b,yes);b.setAttribute('aria-label',(yes?'Remove favourite':'Favourite')+' Orphan '+r.id);}
  // Reuse the existing export-safe CID-verified loader. Limit requests and only
  // enqueue visible thumbnails; stale views do not start new network requests.
  const queue=[],cache=new Map(),pending=new Map();let workers=0;
  function pump(){
    while(queue.length&&workers<(queue[0].priority?3:2)){
      const job=queue.shift();
      if(!job.active()){pending.delete(job.id);job.reject(Error('View changed'));continue;}
      workers++;
      Promise.resolve().then(()=>A.lookup(job.id)).then(found=>{
        if(!found.img)throw Error('Artwork unavailable');
        cache.set(job.id,found.img.src);
        if(cache.size>24)cache.delete(cache.keys().next().value);
        job.resolve(found.img.src);
      }).catch(job.reject).finally(()=>{workers--;pending.delete(job.id);pump();});
    }
  }
  function art(id,active,priority=false){
    if(cache.has(id))return Promise.resolve(cache.get(id));
    // A detail request may supersede an invisible queued card.
    if(pending.has(id)){
      const old=pending.get(id);if(priority){old.active=()=>true;old.priority=true;const i=queue.indexOf(old);if(i>=0){queue.splice(i,1);queue.unshift(old);pump();}}
      return old.promise;
    }
    const job={id,active,priority};
    job.promise=new Promise((resolve,reject)=>{job.resolve=resolve;job.reject=reject;});
    pending.set(id,job);
    if(priority)queue.unshift(job);else queue.push(job);
    pump();return job.promise;
  }
  function showArt(box,row,priority=false){
    const stamp=String(row.id);box.dataset.current=stamp;
    box.replaceChildren(el('span','', 'Loading original…'));
    const stillCurrent=()=>box.isConnected&&box.dataset.current===stamp;
    (async()=>{
      const seed=priority?null:await D.thumbnail(row);
      if(!stillCurrent())return;
      const src=seed||await art(row.id,()=>stillCurrent()&&(priority||!box.closest?.('[hidden]')),priority);
      if(!stillCurrent())return;
      const image=el('img');image.alt='Original Orphan #'+row.id;image.src=src;image.decoding='async';
      if(!priority&&!seed)image.addEventListener('load',()=>D.rememberThumbnail(row,image),{once:true});
      box.replaceChildren(image);
      if(priority&&current?.id===row.id)$('#detail-status').textContent='Original artwork verified by CID.';
    })().catch(()=>{
      if(!box.isConnected||box.dataset.current!==stamp)return;
      const retry=el('span','','Artwork unavailable');box.replaceChildren(retry);
      if(priority&&current?.id===row.id)$('#detail-status').textContent='Artwork unavailable. Retry with Original / Save PNG. Metadata is still available.';
    });
  }
  let observer;
  if('IntersectionObserver' in window)observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      observer.unobserve(entry.target);
      const row=data.rows[Number(entry.target.dataset.id)-1];
      if(row&&entry.target.isConnected)showArt(entry.target,row);
    }
  },{rootMargin:'65px'});
  function rankText(row){return row.unique?'★ UNIQUE 1/1':'Our trait rank #'+row.rank+' / 1,107';}
  function card(row){
    const item=el('article','evo-card'+(row.unique?' unique':''));
    const open=el('button','evo-card-main');open.type='button';open.onclick=()=>openDetail(row);
    open.setAttribute('aria-label','View Orphan #'+row.id);
    const picture=el('div','evo-art');picture.dataset.id=row.id;picture.append(el('span','','Original #'+row.id));
    const info=el('div','evo-card-info');
    info.append(el('strong','','#'+row.id),el('small','',rankText(row)));
    open.append(picture,info);
    const actions=el('div','evo-card-bottom');
    const studio=el('a','','Create art');studio.href='shop.html?id='+row.id;studio.setAttribute('aria-label','Create art with Orphan '+row.id);
    const star=el('button');star.dataset.fav=row.id;setFav(star,row);star.onclick=()=>toggleFav(row);
    actions.append(studio,star);item.append(open,actions);
    if(observer)observer.observe(picture);else setTimeout(()=>showArt(picture,row),0);
    return item;
  }
  function grid(target,rows,empty){
    if(observer)for(const old of target.querySelectorAll('.evo-art'))observer.unobserve(old);
    target.replaceChildren();
    if(!rows.length){target.append(el('p','evo-empty',empty));return;}
    target.append(...rows.map(card));
  }
  function rerender(){
    const rows=data.filter({id,traits,mode,favorites,visited,rare});
    const pages=Math.max(1,Math.ceil(rows.length/PAGE));
    page=Math.min(page,pages-1);
    $('#result-count').textContent=rows.length.toLocaleString()+' Orphans found';
    grid($('#grid'),rows.slice(page*PAGE,(page+1)*PAGE),'Nothing matches. Clear a filter or try another number.');
    $('#pagination').hidden=pages===1;$('#page-count').textContent=(page+1)+' / '+pages;
    $('#prev').disabled=page===0;$('#next').disabled=page>=pages-1;
    pressed($('#all'),mode==='all');pressed($('#unique'),mode==='unique');pressed($('#rare'),rare);
    renderFilters();
  }
  function renderFilters(){
    $('#filter-count').textContent=traits.size?traits.size+' selected':'';
    $('#categories').replaceChildren(...data.categories.map(c=>btn(c.name,category===c.k,()=>{category=c.k;renderFilters();})));
    const c=data.categories[category];
    const vals=[...c.counts.entries()].sort((a,b)=>a[1]-b[1]||data.label(a[0]).localeCompare(data.label(b[0])));
    if(c.missing)vals.push([D.ABSENT,c.missing]);
    $('#values').replaceChildren(...vals.map(([v,n])=>btn(data.label(v)+' · '+n,traits.get(c.k)===v,()=>{
      if(traits.get(c.k)===v)traits.delete(c.k);else traits.set(c.k,v);
      page=0;rerender();
    })));
    $('#selected-filters').replaceChildren(...[...traits].map(([k,v])=>btn(data.categories[k].name+': '+data.label(v)+' ×',true,()=>{traits.delete(k);page=0;rerender();})));
  }
  function renderStats(){
    $('#variant-count').textContent=data.categories.reduce((n,c)=>n+c.counts.size,0);
    $('#stats-categories').replaceChildren(...data.categories.map(c=>btn(c.name,c.k===statsCategory,()=>{statsCategory=c.k;renderStats();})));
    const c=data.categories[statsCategory];
    const vals=[...c.counts.entries()].sort((a,b)=>b[1]-a[1]);
    if(c.missing)vals.push([D.ABSENT,c.missing]);
    $('#stats-list').replaceChildren(...vals.map(([v,n])=>{
      const b=el('button','evo-stat-row');b.type='button';
      b.append(el('strong','',data.label(v)),el('span','',n.toLocaleString()+' · '+(n/D.CAP*100).toFixed(2)+'%'));
      const track=el('div','evo-stat-track'),bar=el('div','evo-stat-bar');bar.style.width=(n/D.CAP*100)+'%';track.append(bar);b.append(track);
      b.onclick=()=>{traits.clear();traits.set(c.k,v);category=c.k;id='';$('#evo-id').value='';mode='all';page=0;switchView('browse');};
      return b;
    }));
  }
  function renderPass(){
    const rows=data.filter({mode:passMode,favorites,visited});
    const pages=Math.max(1,Math.ceil(rows.length/PAGE));passPage=Math.min(passPage,pages-1);
    grid($('#passport-grid'),rows.slice(passPage*PAGE,(passPage+1)*PAGE),passMode==='favorites'?'No favourites yet. Tap the star on any Orphan.':'No discoveries yet. Open an Orphan to start.');
    $('#passport-pagination').hidden=pages<=1;$('#pass-page').textContent=(passPage+1)+' / '+pages;
    $('#pass-prev').disabled=passPage===0;$('#pass-next').disabled=passPage>=pages-1;
    pressed($('#show-favorites'),passMode==='favorites');pressed($('#show-visited'),passMode==='visited');
  }
  function drawPassport(){
    window.OrphanPassport.draw($('#passport-card'),{discovered:visited.size,favorites:favorites.size,daily:passport.daily===utc()});
    $('#passport-download').disabled=false;
    $('#passport-share').disabled=!A.canSharePicture();
  }
  async function setupPassport(){
    if(!window.OrphanPassport)return;
    try{await Promise.all([document.fonts.load('96px Jersey'),document.fonts.load('700 36px Space')]);}catch{}
    passportCanvasReady=true;drawPassport();
  }
  async function savePassport(share){
    try{$('#passport-share-status').textContent=await A.savePicture($('#passport-card'),'rugged-orphan-passport.png',share);}
    catch{$('#passport-share-status').textContent='Could not save this image. Try Download PNG.';}
  }
  $('#passport-share').onclick=()=>savePassport(true);$('#passport-download').onclick=()=>savePassport(false);
  function refreshDaily(){
    if(!data)return;
    const token=D.dailyId();$('#daily-number').textContent='#'+token;$('#daily-date').textContent=utc()+' UTC · same Orphan for everyone';
    if(token!==dailyDisplayed){dailyDisplayed=token;showArt($('#daily-art'),data.rows[token-1]);}
    passportHeader();
  }
  function switchView(to){
    view=to;
    for(const name of ['browse','stats','passport']){ $('#'+name).hidden=name!==to;pressed($('[data-view="'+name+'"]'),name===to); }
    if(to==='browse')rerender();else if(to==='stats')renderStats();else {renderPass();if(!passportCanvasReady)setupPassport();}
  }
  function openDetail(row){
    current=row;
    visited.add(row.id);
    if(row.id===D.dailyId())passport.daily=utc();
    save();
    $('#detail-title').textContent='Orphan #'+row.id;
    $('#detail-rank').textContent=rankText(row)+(row.unique?' · original metadata':' · score '+row.score.toFixed(2)+' · not OpenSea rank');
    $('#detail-traits').replaceChildren(...[...row.traits].map(([k,v])=>el('span','evo-trait',data.categories[k].name+' · '+data.label(v)+' ('+data.categories[k].counts.get(v)+'/1111)')));
    $('#detail-status').textContent='Loading original artwork…';
    $('#detail-studio').href='shop.html?id='+row.id;
    $('#detail-original').href='nft.html?id='+row.id;
    $('#detail-os').href='https://opensea.io/item/ape_chain/'+D.CONTRACT+'/'+row.id;
    setFav($('#detail-fav'),row,true);
    if(!$('#detail').open)$('#detail').showModal();
    showArt($('#detail-picture'),row,true);
    if(view==='passport'&&passMode==='visited')renderPass();
  }
  $('#close').onclick=()=>$('#detail').close();
  $('#detail').addEventListener('close',()=>{current=null;$('#detail-picture').dataset.current='';});
  $('#detail-fav').onclick=()=>{if(current)toggleFav(current);};
  $('#random').onclick=()=>{
    // Uniform selection without financial reward or gambling.
    let x;do{x=crypto.getRandomValues(new Uint32Array(1))[0];}while(x>=Math.floor(2**32/D.CAP)*D.CAP);
    openDetail(data.rows[x%D.CAP]);
  };
  $('#daily').onclick=()=>openDetail(data.rows[D.dailyId()-1]);
  $('#evo-search').onsubmit=e=>{e.preventDefault();id=$('#evo-id').value?String($('#evo-id').valueAsNumber):'';mode='all';traits.clear();page=0;rerender();if(id&&data.rows[Number(id)-1])openDetail(data.rows[Number(id)-1]);};
  $('#all').onclick=()=>{mode='all';traits.clear();id='';$('#evo-id').value='';page=0;rerender();};
  $('#unique').onclick=()=>{mode=mode==='unique'?'all':'unique';traits.clear();id='';$('#evo-id').value='';page=0;rerender();};
  $('#rare').onclick=()=>{rare=!rare;page=0;rerender();};
  $('#clear').onclick=()=>{traits.clear();id='';$('#evo-id').value='';mode='all';page=0;rerender();};
  $('#prev').onclick=()=>{page--;rerender();$('#result-count').scrollIntoView({block:'start'});};
  $('#next').onclick=()=>{page++;rerender();$('#result-count').scrollIntoView({block:'start'});};
  $('#show-favorites').onclick=()=>{passMode='favorites';passPage=0;renderPass();};
  $('#show-visited').onclick=()=>{passMode='visited';passPage=0;renderPass();};
  $('#pass-prev').onclick=()=>{passPage--;renderPass();};
  $('#pass-next').onclick=()=>{passPage++;renderPass();};
  $('#reset-passport').onclick=()=>{if(confirm('Clear your local favourites and discoveries?')){favorites.clear();visited.clear();passport.daily='';save();passPage=0;renderPass();}};
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{if(data)switchView(b.dataset.view);});
  async function start(){
    $('#retry-index').hidden=true;$('#catalogue-status').textContent='Loading verified reveal index…';
    try{
      data=await D.load();$('#catalogue-status').textContent='Verified reveal index · 1,111 records · 4 unique 1/1s';
      $('#daily').disabled=$('#random').disabled=false;refreshDaily();
      passportHeader();switchView('browse');
      const q=new URLSearchParams(location.search).get('id');
      if(/^[1-9]\d{0,3}$/.test(q||'')&&Number(q)<=D.CAP)openDetail(data.rows[Number(q)-1]);
    }catch{ $('#catalogue-status').textContent='Catalogue unavailable. No unverified rarity data will be shown.';$('#retry-index').hidden=false; }
  }
  $('#retry-index').onclick=start;start();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDaily();});
  setInterval(refreshDaily,60000);
})();
