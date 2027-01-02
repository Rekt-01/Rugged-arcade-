/* Public ApeChain reads only. A token lookup never requests wallet access. */
(() => {
  'use strict';
  const $=sel=>document.querySelector(sel);
  const contract='0xcc8b4ec802b81e5d70f2e5085c53b9166e9dc516';
  const unrevealed='ipfs://bafkreifjcxsg2tykc4lhc3h6zaaxgjnpuar5l3cgxgrftvzrug4pu5n5k4';
  const gateways=['https://ipfs.filebase.io/ipfs/','https://gateway.pinata.cloud/ipfs/'];
  const cacheKey='rugged-orphans:last-art:v3';
  const maxImageBytes=12*1024*1024;
  // Immutable reveal directory: all 1,111 named records verified against the IPFS DAG.
  const revealRoot='QmSPo5XfQfuS7iRTayU2WCZZP3igyUEnRG6x6n8kcX85aa';
  let indexPromise;
  const cap=1111;
  async function get(url,options={},wait=9000) {
    const cancel=new AbortController();
    const timer=setTimeout(()=>cancel.abort(),wait);
    try {
      const r=await fetch(url,{...options,signal:cancel.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if(!r.ok)throw Error('Network');
      return await r.json();
    } finally {clearTimeout(timer);}
  }
  async function call(data) {
    for(const url of ['https://rpc.apechain.com','https://rpc.apechain.com/http','https://apechain.drpc.org']) {
      try {
        const response=await get(url,{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_call',params:[{to:contract,data:'0x'+data},'latest']})
        });
        if(response.error?.data==='0xa14c4b50')return null;
        if(/^0x[0-9a-f]{64,}$/i.test(response.result))return response.result.slice(2);
      } catch {}
    }
    throw Error('ApeChain unavailable');
  }
  async function supply(){
    const reload=$('#reload');
    if(reload) { reload.disabled=true; $('#sync').textContent='Reading ApeChain…'; }
    try {
      const hex=await call('18160ddd');
      const value=Number.parseInt(hex,16);
      if(!Number.isInteger(value)||value<0||value>cap) throw Error();
      $('[data-supply]').textContent=value.toLocaleString('en-US')+' / 1,111';
      $('[data-supply-label]').textContent='minted';
      if(reload) {
        $('progress').hidden=false; $('progress').value=value;
        $('#sync').textContent='On-chain supply · '+(100*value/cap).toFixed(1)+'% · Updated '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
      }
    } catch {
      $('[data-supply]').textContent='1,111';
      $('[data-supply-label]').textContent='Orphans';
      if(reload) {
        $('progress').hidden=true;
        $('#sync').textContent='Live count unavailable. The collection has 1,111 total slots.';
      }
    } finally { if(reload)reload.disabled=false; }
  }
  // Restrict NFT resources to public IPFS paths through HTTPS gateways.
  function path(uri) {
    if(typeof uri!=='string')return null;
    const match=uri.match(/^(?:ipfs:\/\/(?:ipfs\/)?|https:\/\/[a-z0-9.-]+\/ipfs\/)((?:Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{20,110})(?:\/[a-z0-9._%~-]+)*)$/i);
    if(!match||match[1].includes('..')||match[1].length>700)return null;
    return match[1];
  }
  function string(hex) {
    if(hex.length<128 || parseInt(hex.slice(0,64),16)!==32)return '';
    const n=parseInt(hex.slice(64,128),16);
    if(!n || n>2048 || hex.length<128+2*n)return '';
    return new TextDecoder().decode(Uint8Array.from(hex.slice(128,128+2*n).match(/../g),v=>parseInt(v,16)));
  }
  // Hedge a slow gateway with a second one. Fetch metadata and artwork independently;
  // a gateway that serves JSON is not necessarily the quickest one to serve the image.
  async function gatewayRead(file,read,timeout=24000) {
    const controllers=gateways.map(()=>new AbortController());
    const jobs=gateways.map((gateway,i)=>(async()=>{
      const controller=controllers[i];
      if(i)await new Promise(resolve=>setTimeout(resolve,700));
      if(controller.signal.aborted)throw Error('Cancelled');
      const timer=setTimeout(()=>controller.abort(),timeout);
      try {
        const response=await fetch(gateway+file,{
          signal:controller.signal, mode:'cors', credentials:'omit', referrerPolicy:'no-referrer'
        });
        if(!response.ok)throw Error('Gateway '+response.status);
        return await read(response);
      }finally{clearTimeout(timer);}
    })());
    try{return await Promise.any(jobs);}
    finally{controllers.forEach(controller=>controller.abort());}
  }
  async function decodedImage(src) {
    const img=new Image();
    img.src=src;
    await img.decode();
    if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth>8192||img.naturalHeight>8192)throw Error('Invalid image');
    return img;
  }
  // Every original image is a raw SHA-256 CID. Reject corrupted or wrong images.
  async function verifyArtwork(file,blob) {
    if(!/^bafkrei[a-z2-7]{52}$/.test(file))return;
    if(!window.crypto?.subtle)throw Error('Secure image verification unavailable');
    const alphabet='abcdefghijklmnopqrstuvwxyz234567',bytes=[];
    let bits=0,value=0;
    for(const ch of file.slice(1)){
      value=(value<<5)|alphabet.indexOf(ch);bits+=5;
      if(bits>=8){bits-=8;bytes.push((value>>bits)&255);value&=(1<<bits)-1;}
    }
    const hash=new Uint8Array(await window.crypto.subtle.digest('SHA-256',await blob.arrayBuffer()));
    if(bytes.length!==36||bytes[0]!==1||bytes[1]!==85||bytes[2]!==18||bytes[3]!==32||hash.some((v,i)=>v!==bytes[i+4]))throw Error('Artwork CID verification failed');
  }
  async function artwork(picture) {
    return gatewayRead(picture,async response=>{
      const size=Number(response.headers.get('content-length'));
      if(size>maxImageBytes)throw Error('Image too large');
      const blob=await response.blob();
      if(!['image/png','image/jpeg','image/webp'].includes(blob.type)||!blob.size||blob.size>maxImageBytes)throw Error('Invalid image type or size');
      await verifyArtwork(picture,blob);
      // A local data URL is export-safe on canvas and reusable on the next page.
      const src=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=()=>reject(Error('Image read failed'));
        reader.readAsDataURL(blob);
      });
      return decodedImage(src);
    });
  }
  function cleanTraits(info) {
    return Array.isArray(info.attributes)?info.attributes.slice(0,12).filter(t=>t&&typeof t.trait_type==='string'&&['string','number'].includes(typeof t.value)).map(t=>({trait_type:t.trait_type.slice(0,72),value:String(t.value).slice(0,72)})):[];
  }
  async function cached(id) {
    try {
      const row=JSON.parse(sessionStorage.getItem(cacheKey)||'null');
      if(!row||row.id!==id||Date.now()-row.at>6*60*60*1000||typeof row.src!=='string'||row.src.length>1500000||!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(row.src))return null;
      return {img:await decodedImage(row.src),traits:cleanTraits({attributes:row.traits})};
    }catch{return null;}
  }
  function remember(id,img,traits) {
    try {
      if(img.src.length<1500000)sessionStorage.setItem(cacheKey,JSON.stringify({id,at:Date.now(),src:img.src,traits}));
      else sessionStorage.removeItem(cacheKey);
    }catch{}
  }
  async function revealEntry(id) {
    try {
      if(!indexPromise)indexPromise=get(new URL('orphan-index.json?v=1',location.href).href,{},10000).then(index=>{
        if(index.contract!==contract||index.metadataRoot!==revealRoot||!Array.isArray(index.tokens)||index.tokens.length!==cap||!Array.isArray(index.traitTypes)||!Array.isArray(index.traitValues))throw Error('Invalid reveal index');
        return index;
      }).catch(e=>{indexPromise=null;throw e;});
      const index=await indexPromise, row=index.tokens[id-1];
      if(!Array.isArray(row)||!/^bafkrei[a-z2-7]{52}$/.test(row[0])||!Array.isArray(row[1]))throw Error('Invalid reveal entry');
      return {image:'ipfs://'+row[0],attributes:row[1].map(([k,v])=>({trait_type:index.traitTypes[k],value:index.traitValues[v]}))};
    }catch{return null;}
  }
  async function lookup(id) {
    if(!Number.isInteger(id)||id<1||id>cap)throw Error('Enter a number from 1 to 1,111.');
    const hit=await cached(id);
    if(hit)return hit;
    // Prefer the website's verified reveal snapshot. Retain the on-chain route
    // if the index cannot load (e.g. during an update or a network failure).
    const entry=await revealEntry(id);
    if(entry){
      try{
        const img=await artwork(path(entry.image)),traits=cleanTraits(entry);
        remember(id,img,traits);
        return {img,traits};
      }catch{return {unavailable:true};}
    }
    const hex=await call('c87b56dd'+id.toString(16).padStart(64,'0'));
    if(!hex)return {missing:true};
    const uri=string(hex);
    if(uri===unrevealed)return {waiting:true};
    const file=path(uri);
    if(!file)return {unavailable:true};
    try {
      const info=await gatewayRead(file,async response=>{
        const json=await response.json();
        if(!path(json.image))throw Error('Invalid NFT metadata');
        return json;
      },18000);
      const img=await artwork(path(info.image));
      const traits=cleanTraits(info);
      remember(id,img,traits);
      return {img,traits};
    }catch{return {unavailable:true};}
  }
  function shareable() {
    try{return typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[new File(['test'],'picture.png',{type:'image/png'})]});}
    catch{return false;}
  }
  function imageFile(canvas,name) {
    const data=canvas.toDataURL('image/png');
    if(!data.startsWith('data:image/png;base64,'))throw Error('PNG export failed');
    const bytes=Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0));
    return new File([bytes],name,{type:'image/png'});
  }
  function downloadFile(file) {
    const url=URL.createObjectURL(file),link=document.createElement('a');
    link.href=url;link.download=file.name;
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  const ios=/iPad|iPhone|iPod/i.test(navigator.userAgent)||(/Mac/i.test(navigator.platform||'')&&navigator.maxTouchPoints>1);
  window.Arcade.savePicture=async(canvas,name,preferShare=false)=>{
    const file=imageFile(canvas,name);
    if(preferShare&&shareable()&&navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file]});return 'Choose Save Image in the share menu to save to Photos.';}
      catch(e){if(e.name==='AbortError')return '';throw e;}
    }
    downloadFile(file);
    return ios?'PNG downloaded. Open it in Files, then Share → Save Image.':'PNG downloaded.';
  };
  window.Arcade.canSharePicture=shareable;
  window.Arcade.lookup=lookup;
  if($('[data-supply]')) {
    supply();
    window.addEventListener('pageshow',e=>{if(e.persisted)supply();});
  }
  if(!$('#finder'))return;
  $('#reload').onclick=supply;
  $('#contract').onclick=()=>window.Arcade.copy(contract,'Collection contract copied');
  $('#finder').onsubmit=async e=>{
    e.preventDefault();
    const id=$('#number').valueAsNumber;
    const result=$('#result'), make=$('#make'),item=$('#item'),art=$('#portrait');
    const base='Orphan #'+id;
    const link=$('#link'),download=$('#downloadArt'),savePhoto=$('#saveArt'),saveStatus=$('#saveStatus');
    if(link)link.hidden=true;
    if(download)download.hidden=true;
    if(savePhoto)savePhoto.hidden=true;
    if(saveStatus)saveStatus.textContent='';
    $('#finder button').disabled=true;
    $('#number').readOnly=true;
    $('#traits').replaceChildren(); make.hidden=item.hidden=true;
    art.src='IMG_5633.png';art.alt='Arcade mascot';
    $('#orphan').textContent=base;
    result.textContent='Checking ApeChain…';
    try {
      const found=await lookup(id);
      if(found.missing) {
        result.textContent='No token found for this number. Try another Orphan.';
        return;
      }
      item.href='https://opensea.io/item/ape_chain/'+contract+'/'+id;
      item.hidden=false;
      if(link) {
        const url=new URL('nft.html',location.href);
        url.searchParams.set('id',id);
        link.onclick=()=>window.Arcade.copy(url.href,'Orphan link copied');
        link.hidden=false;
      }
      if(found.img) {
        make.href='shop.html?id='+id; make.hidden=false;
        found.img.alt=base; found.img.id='portrait';art.replaceWith(found.img);
        result.textContent='Artwork from the public token metadata.';
        const saveArt=async share=>{
          try{
            const canvas=document.createElement('canvas');
            canvas.width=found.img.naturalWidth;canvas.height=found.img.naturalHeight;
            canvas.getContext('2d').drawImage(found.img,0,0);
            saveStatus.textContent=await window.Arcade.savePicture(canvas,'rugged-orphan-'+id+'.png',share);
          }catch{saveStatus.textContent='Couldn’t save the picture. Try Download PNG again.';}
        };
        if(download){download.hidden=false;download.onclick=()=>saveArt(false);}
        if(savePhoto){savePhoto.hidden=!window.Arcade.canSharePicture();savePhoto.onclick=()=>saveArt(true);}
        for(const trait of found.traits) {
          if(!trait || !trait.trait_type || trait.value==null) continue;
          const t=document.createElement('span');t.className='chip';
          t.textContent=(trait.trait_type+' · '+trait.value).slice(0,72);
          $('#traits').append(t);
        }
      } else {
        result.textContent=found.waiting?'This token is not revealed yet.':'Artwork did not load from either IPFS gateway. Tap Look up to retry. No placeholder will be exported as your NFT.';
      }
    } catch {
      result.textContent='Couldn’t check this number right now. Tap Look up again or open the collection on OpenSea.';
    } finally {
      $('#finder button').disabled=false;
      $('#number').readOnly=false;
      if(result.getBoundingClientRect().bottom > innerHeight && scrollY<360) {
        $('.lookup').scrollIntoView({block:'start'});
      }
    }
  };
  const id=new URLSearchParams(location.search).get('id');
  if(/^[1-9]\d{0,3}$/.test(id) && Number(id)<=cap) {
    $('#number').value=id;
    $('#finder').requestSubmit();
  }
})();
