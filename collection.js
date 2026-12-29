/* Public ApeChain reads only. A token lookup never requests wallet access. */
(() => {
  'use strict';
  const $=sel=>document.querySelector(sel);
  const contract='0xcc8b4ec802b81e5d70f2e5085c53b9166e9dc516';
  const unrevealed='ipfs://bafkreifjcxsg2tykc4lhc3h6zaaxgjnpuar5l3cgxgrftvzrug4pu5n5k4';
  const gateways=['https://gateway.pinata.cloud/ipfs/','https://ipfs.io/ipfs/'];
  const cap=1111;
  async function get(url,options={},wait=5400) {
    const cancel=new AbortController();
    const timer=setTimeout(()=>cancel.abort(),wait);
    try {
      const r=await fetch(url,{...options,signal:cancel.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if(!r.ok)throw Error('Network');
      return await r.json();
    } finally {clearTimeout(timer);}
  }
  async function call(data) {
    for(const url of ['https://rpc.apechain.com','https://apechain.drpc.org']) {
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
  async function ipfsImage(src) {
    const img=new Image();
    img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';
    img.src=src;
    let timer;
    try {
      await Promise.race([img.decode(),new Promise((_,reject)=>{timer=setTimeout(reject,6500);})]);
      return img;
    }finally{clearTimeout(timer);}
  }
  async function lookup(id) {
    if(!Number.isInteger(id)||id<1||id>cap)throw Error('Enter a number from 1 to 1,111.');
    const hex=await call('c87b56dd'+id.toString(16).padStart(64,'0'));
    if(!hex)return {missing:true};
    const uri=string(hex);
    if(uri===unrevealed)return {waiting:true};
    const file=path(uri);
    if(file) {
      for(const gateway of gateways) {
        try {
          const info=await get(gateway+file,{},4800);
          const picture=path(info.image);
          if(!picture)break;
          const img=await ipfsImage(gateway+picture);
          const traits=Array.isArray(info.attributes)?info.attributes.slice(0,12):[];
          return {img,traits};
        }catch{}
      }
    }
    return {unavailable:true};
  }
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
    const link=$('#link');
    if(link)link.hidden=true;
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
      make.href='shop.html?id='+id; make.hidden=false;
      if(found.img) {
        found.img.alt=base; found.img.id='portrait';art.replaceWith(found.img);
        result.textContent='Artwork from the public token metadata.';
        for(const trait of found.traits) {
          if(!trait || !trait.trait_type || trait.value==null) continue;
          const t=document.createElement('span');t.className='chip';
          t.textContent=(trait.trait_type+' · '+trait.value).slice(0,72);
          $('#traits').append(t);
        }
      } else {
        result.textContent=found.waiting?'Minted. The reveal hasn’t happened yet. Use the arcade mascot with this number for now.':'Minted. Artwork is unavailable, so we’re showing the arcade mascot.';
      }
    } catch {
      result.textContent='Couldn’t check this number right now. Try again or open the collection on OpenSea.';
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
