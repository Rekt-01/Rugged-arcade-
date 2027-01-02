(() => {
  'use strict';
  const a=window.Arcade, $=sel=>document.querySelector(sel);
  const card=$('#card'),ctx=card.getContext('2d');
  const nick=$('#nick'),stat=$('#stat'),theme=$('#theme'),layout=$('#layout');
  const status=text=>$('#studioStatus').textContent=text;
  const count=a.medals().filter(m=>m[2]).length;
  const palettes=[
    ['#180f2d','#643681','#ffdb52','#ff9465'],
    ['#080f45','#135dd8','#68e9ff','#80bcff'],
    ['#2d081c','#b82b57','#ffc1cc','#ff7969'],
    ['#071922','#006957','#6effc0','#bbff70'],
    ['#21102e','#8920a0','#fff39b','#ff74c5']
  ];
  const mascot=new Image();
  let selected,serial='',version=0,ready=false;
  const stats=[['Club motto','RUGGED BUT STILL HERE'],['Arcade badges',count+' / 9 BADGES'],['Streak',a.streak()+' DAY STREAK']];
  for(const game of a.games) {
    const n=a.best(game.id);
    if(n)stats.push([game.name,game.name.toUpperCase()+'   /   '+a.formatted(game,n).toUpperCase()]);
  }
  stats.forEach(([label],i)=>stat.add(new Option(label,String(i))));
  theme.options[3].disabled=!a.get('fixed');
  theme.options[4].disabled=count<3;
  for(const opt of theme.options) if(opt.disabled) opt.textContent+=' · Locked';
  nick.value=(a.get('name')||'').slice(0,16);
  nick.addEventListener('change',()=>a.put('name',nick.value));
  function draw(){
    if(!ready||!selected)return;
    const banner=layout.value==='banner',pfp=layout.value==='pfp',wallpaper=layout.value==='wallpaper';
    const W=card.width=(pfp||wallpaper)?1080:banner?1500:1600,H=card.height=pfp?1080:wallpaper?1920:banner?500:900;
    const [base,lighter,accent,alt]=palettes[theme.value];
    $('#format').textContent=W+' × '+H;
    const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const word=(s,x,y,px,color,max,display=true)=>{
      ctx.font=display?px+'px Jersey,monospace':'700 '+px+'px Space,sans-serif';
      ctx.fillStyle=color;
      ctx.fillText(s,x,y,max);
    };
    const gradient=ctx.createRadialGradient(W*.79,H*.62,0,W*.6,H*.62,W*.68);
    gradient.addColorStop(0,lighter);gradient.addColorStop(1,base);
    rect(0,0,W,H,gradient);
    for(let i=0;i<W;i+=48)rect(i,0,2,H,'#ffffff0d');
    for(let i=0;i<H;i+=48)rect(0,i,W,2,'#ffffff0d');
    for(let i=0;i<38;i++) {
      const x=42+(i*383)%Math.floor(W-90),y=44+((i*i+5)*67)%Math.floor(H-100);
      if(x<W*.60)continue;
      rect(x-9,y,22,4,'#ffffff88');rect(x,y-9,4,22,'#ffffff88');
    }
    if(pfp||wallpaper){
      // Original square artwork, unfiltered. Keep the top of a wallpaper
      // uncluttered for the phone's clock and notification UI.
      const size=pfp?820:900,x=(W-size)/2,y=pfp?110:590;
      rect(x-12,y-12,size+24,size+24,'#0e0919');
      rect(x-6,y-6,size+12,size+12,accent);
      rect(x,y,size,size,base);
      const side=Math.min(selected.naturalWidth,selected.naturalHeight);
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(selected,(selected.naturalWidth-side)/2,(selected.naturalHeight-side)/2,side,side,x,y,size,size);
      const title=serial?'ORPHAN #'+serial:'RUGGED ORPHANS';
      word(title,70,pfp?77:530,pfp?75:94,accent,W-140);
      if(wallpaper){
        word(nick.value.trim().toUpperCase()||'RUGGED BUT STILL HERE',70,1630,104,'#fff9e8',W-140);
        rect(70,1675,W-140,5,accent);
        word(stats[stat.value][1],70,1745,35,alt,W-140,false);
      }else{
        word(nick.value.trim().toUpperCase()||'RUGGED ORPHANS',70,1005,56,'#fff9e8',W-140);
      }
      return;
    }
    const size=banner?399:630;
    const x=banner?1024:878,y=banner?50:136;
    ctx.save();ctx.translate(x+size/2,y+size/2);ctx.rotate(-.048);
    rect(-size/2+12,-size/2+14,size,size,'#100814');
    rect(-size/2-6,-size/2-6,size+12,size+12,accent);
    rect(-size/2,-size/2,size,size,base);
    for(let i=0;i<9;i++)rect(-size/2,-size/2+size*i/9,size,size/18,lighter+'74');
    const side=Math.min(selected.naturalWidth,selected.naturalHeight);
    ctx.imageSmoothingEnabled=selected!==mascot && side>150;
    ctx.drawImage(selected,(selected.naturalWidth-side)/2,(selected.naturalHeight-side)/2,side,side,-size/2,-size/2,size,size);
    ctx.restore();
    // Offset banner text to keep the lower-left profile photo clear.
    const left=banner?337:90, width=banner?620:730;
    const name=nick.value.trim().toUpperCase()||'ANON';
    word('RUGGED ORPHANS',left,banner?121:163,banner?62:87,accent,width);
    word(name,left+5,banner?278:414,banner?155:216,'#100b20',width);
    word(name,left,banner?269:402,banner?155:216,'#fff9e8',width);
    rect(left,banner?305:470,width,5,accent);
    word(stats[stat.value][1],left,banner?375:570,banner?33:39,'#fff9ee',width,false);
    word(serial?'ORPHAN #'+serial+'   /   APECHAIN':'RUGGED CLUB   /   APECHAIN',left,banner?431:657,banner?23:32,alt,width,false);
    if(!banner) {
      rect(0,H-90,W,92,accent);
      word('WWW.RUGGEDORPHANS.XYZ',90,H-31,49,base,800);
      word('PLAYER CARD   //   FREE PLAY',W-565,H-35,28,base,500,false);
    }
    for(const xx of [20,W-67])for(const yy of [20,H-67]) {
      if(!banner&&yy>100)continue;
      rect(xx,yy===20?yy:H-27,47,7,accent);
      rect(xx===20?xx:W-27,yy,7,47,accent);
    }
  }
  function setFormat(value){
    if(!['card','banner','pfp','wallpaper'].includes(value))return;
    layout.value=value;
    document.querySelectorAll('[data-format]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.format===value)));
    draw();
  }
  document.querySelectorAll('[data-format]').forEach(b=>b.onclick=()=>setFormat(b.dataset.format));
  setFormat(new URLSearchParams(location.search).get('format')||'card');
  [nick,theme,layout,stat].forEach(el=>el.addEventListener('input',draw));
  function use(image,id='',msg='') {
    selected=image;serial=id;
    status(msg);draw();
    if(ready)save.disabled=send.disabled=false;
  }
  $('#photo').onclick=()=>$('#upload').click();
  $('#mascot').onclick=()=>{version++;use(mascot);};
  $('#upload').onchange=async e=>{
    const f=e.target.files[0]; if(!f)return;
    e.target.value='';
    if(!['image/jpeg','image/webp','image/png'].includes(f.type)||f.size>12*1024*1024) {
      status('Choose a JPG, PNG or WebP under 12 MB.');return;
    }
    const now=++version;
    save.disabled=send.disabled=true;
    const url=URL.createObjectURL(f);
    try {
      const img=new Image();img.src=url;await img.decode();
      if(now===version)use(img,'','Your photo is centre-cropped and stays in this tab.');
    } catch { if(now===version)use(mascot,'','Couldn’t open this photo. Try a JPG or PNG.'); }
    finally {URL.revokeObjectURL(url);}
  };
  const filename=()=>'rugged-orphans-'+(serial?serial+'-':'')+layout.value+'.png';
  const save=$('#save'),send=$('#send');
  const ios=/iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (/Mac/i.test(navigator.platform||'') && navigator.maxTouchPoints>1);
  function canShareFile(image) {
    try {return typeof navigator.share==='function' &&
      typeof navigator.canShare==='function' && navigator.canShare({files:[image]});}
    catch {return false;}
  }
  let fileSharing=false;
  try {fileSharing=canShareFile(new File(['test'],'card.png',{type:'image/png'}));}
  catch {}
  const saveToPhotos=ios&&fileSharing;
  function downloadImage(){
    const name=filename();
    try {
      card.toBlob(blob=>{
        if(!blob){status('Can’t export this image. Retry the artwork or select another picture.');return;}
        const url=URL.createObjectURL(blob);
        const link=document.createElement('a'); link.href=url;link.download=name;
        document.body.append(link);link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),60000);
        if(ios)status('To save to Photos, open the PNG in Files and choose Share → Save Image.');
      },'image/png');
    } catch {status('Can’t export this image. Retry the artwork or select another picture.');}
  }
  async function shareImage(){
    let image;
    try {
      // Encode synchronously so Safari still has the tap's user activation
      // when opening the native file share sheet.
      const data=card.toDataURL('image/png');
      if(!data.startsWith('data:image/png;base64,'))throw Error('PNG export failed');
      const bytes=Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0));
      image=new File([bytes],filename(),{type:'image/png'});
    } catch {status('Can’t export this image. Retry the artwork or select another picture.');return;}
    if(!canShareFile(image)){
      status(saveToPhotos?'Photos sharing unavailable here. Tap Download instead.':'Sharing unavailable. Save the PNG instead.');
      return;
    }
    try {
      if(saveToPhotos)status('Choose Save Image in the share menu.');
      await navigator.share({files:[image]});
    } catch(e) {
      if(e.name==='AbortError')status('');
      else status(saveToPhotos?'Photos sharing unavailable here. Tap Download instead.':'Sharing unavailable. Save the PNG instead.');
    }
  }
  save.onclick=saveToPhotos?shareImage:downloadImage;
  // Duplicate access to the same guarded save path below editing controls.
  const bottom=$('#save-bottom'),downloadBottom=$('#download-bottom');
  if(bottom&&downloadBottom){
    bottom.onclick=()=>{if(!save.disabled)save.onclick();};
    downloadBottom.onclick=()=>{if(!save.disabled)downloadImage();};
    const sync=()=>{bottom.disabled=downloadBottom.disabled=save.disabled;};
    if(typeof MutationObserver!=='undefined')new MutationObserver(sync).observe(save,{attributes:true,attributeFilter:['disabled']});
    sync();
  }
  if(saveToPhotos){
    save.firstChild.nodeValue='Save image';
    send.textContent='Download';
    send.hidden=false;
    send.onclick=downloadImage;
  } else if(fileSharing) {
    send.hidden=false;
    send.onclick=shareImage;
  }
  async function loadToken(id) {
    if(!Number.isInteger(id)||id<1||id>1111){status('Enter an Orphan number from 1 to 1,111.');return;}
    const now=++version;
    $('#studioNumber').value=String(id);
    selected=mascot;serial='';draw();
    save.disabled=send.disabled=true;
    status('Loading Orphan #'+id+'…');
    try {
      const result=await a.lookup(id);
      if(now!==version)return;
      if(result.img){
        use(result.img,id,'Using the public art for Orphan #'+id+'.');
        const url=new URL(location.href);url.searchParams.set('id',id);
        try{history.replaceState(null,'',url.href);}catch{}
      }else{
        status((result.missing?'Token not found.':result.waiting?'This token is not revealed yet.':'Artwork could not load.')+' Retry Load NFT or explicitly choose Mascot / Choose photo.');
      }
    }catch{
      if(now===version)status('Couldn’t load Orphan #'+id+'. Retry Load NFT or choose another picture.');
    }
  }
  $('#studioFinder').onsubmit=e=>{
    e.preventDefault();
    if(ready)loadToken($('#studioNumber').valueAsNumber);
  };
  async function init(){
    mascot.src='IMG_5633.png';
    await Promise.all([mascot.decode(),document.fonts.load('96px Jersey').catch(()=>{}),document.fonts.load('700 36px Space').catch(()=>{})]);
    ready=true;
    if(!selected)selected=mascot;
    draw();
    save.disabled=send.disabled=false;
    $('#studioLookup').disabled=false;
    const id=Number(new URLSearchParams(location.search).get('id'));
    if(!id||version)return;
    await loadToken(id);
  }
  init().catch(()=>status('Couldn’t load the studio. Refresh to try again.'));
})();
