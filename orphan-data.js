/* Catalogue derived solely from the immutable, DAG-verified reveal index.
   No wallets, network writes, analytics or marketplace rarity claims. */
(function(root){
  'use strict';
  const CAP=1111, CONTRACT='0xcc8b4ec802b81e5d70f2e5085c53b9166e9dc516';
  const REVEAL='QmSPo5XfQfuS7iRTayU2WCZZP3igyUEnRG6x6n8kcX85aa';
  const ABSENT='__absent__';
  const INDEX_SHA256='5395cf5a1cdfaaddf0e223d7d610e732cf16e76deb9c94fd708104cc4f8cab7c';
  function build(raw){
    if(raw.contract!==CONTRACT||raw.metadataRoot!==REVEAL||raw.tokens?.length!==CAP||
       !Array.isArray(raw.traitTypes)||!Array.isArray(raw.traitValues)||
       new Set(raw.traitTypes).size!==raw.traitTypes.length||
       raw.traitTypes.some(v=>typeof v!=='string')||raw.traitValues.some(v=>typeof v!=='string'))throw Error('Invalid reveal index');
    const uniqueKey=raw.traitTypes.indexOf('1-of-1');
    if(uniqueKey<0)throw Error('Missing unique traits');
    const cids=new Set();
    const rows=raw.tokens.map((row,i)=>{
      if(!Array.isArray(row)||!/^bafkrei[a-z2-7]{52}$/.test(row[0])||cids.has(row[0])||!Array.isArray(row[1]))throw Error('Invalid token '+(i+1));
      cids.add(row[0]);
      const traits=new Map();
      for(const pair of row[1]){
        if(!Array.isArray(pair)||pair.length!==2)throw Error('Invalid trait');
        const [k,v]=pair;
        if(!Number.isInteger(k)||!Number.isInteger(v)||!raw.traitTypes[k]||typeof raw.traitValues[v]!=='string'||traits.has(k))throw Error('Invalid trait index');
        traits.set(k,v);
      }
      return {id:i+1,cid:row[0],traits,unique:traits.has(uniqueKey),score:0,rank:null};
    });
    const ordinary=rows.filter(r=>!r.unique);
    if(rows.filter(r=>r.unique).length!==4||ordinary.length!==1107)throw Error('Unique count mismatch');
    const categories=raw.traitTypes.map((name,k)=>{
      const counts=new Map();
      for(const r of rows)if(r.traits.has(k)){const v=r.traits.get(k);counts.set(v,(counts.get(v)||0)+1);}
      return {k,name,counts,missing:CAP-[...counts.values()].reduce((a,b)=>a+b,0)};
    });
    const normalCounts=categories.map(({k})=>{
      const counts=new Map();
      for(const r of ordinary){const v=r.traits.has(k)?r.traits.get(k):ABSENT;counts.set(v,(counts.get(v)||0)+1);}
      return counts;
    });
    for(const r of ordinary){
      r.score=categories.reduce((s,c)=>c.k===uniqueKey?s:s+ordinary.length/normalCounts[c.k].get(r.traits.has(c.k)?r.traits.get(c.k):ABSENT),0);
    }
    const sorted=ordinary.slice().sort((a,b)=>b.score-a.score||a.id-b.id);
    let last=null,rank=0;
    for(let i=0;i<sorted.length;i++){if(last===null||Math.abs(last-sorted[i].score)>1e-8)rank=i+1;sorted[i].rank=rank;last=sorted[i].score;}
    const label=(v)=>v===ABSENT?'Not listed':raw.traitValues[v];
    const filter=({id='',traits=new Map(),mode='all',favorites=new Set(),visited=new Set(),rare=false}={})=>{
      let list=rows.filter(r=>(!id||String(r.id)===id)&&
        (mode!=='unique'||r.unique)&&(mode!=='favorites'||favorites.has(r.id))&&(mode!=='visited'||visited.has(r.id))&&
        [...traits].every(([k,v])=>v===ABSENT?!r.traits.has(k):r.traits.get(k)===v));
      if(rare)list.sort((a,b)=>Number(b.unique)-Number(a.unique)||(a.rank??0)-(b.rank??0)||a.id-b.id);
      return list;
    };
    return {rows,categories,label,filter,ordinary:ordinary.length,uniqueKey};
  }
  function dailyId(now=new Date()){
    const day=Math.floor(now.getTime()/86400000);
    // 137 and 1111 are coprime: every token appears once before repeating.
    return ((day*137+17)%CAP+CAP)%CAP+1;
  }
  let promise;
  function load(){
    if(!promise)promise=(async()=>{
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
      try{
        const r=await fetch('orphan-index.json?v=1',{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
        if(!r.ok)throw Error('Index unavailable');
        const bytes=await r.arrayBuffer();
        const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
        if(digest!==INDEX_SHA256)throw Error('Reveal index checksum mismatch');
        return build(JSON.parse(new TextDecoder().decode(bytes)));
      } finally{clearTimeout(timer);}
    })().catch(e=>{promise=null;throw e;});
    return promise;
  }
  // Small, CID-pinned thumbnail seeds and bounded device-local thumbnail reuse.
  // Never used by the original-image loader or any download/export.
  const thumbKey='rugged-orphans:thumbs:v2';
  let seedPromise,thumbs=new Map(),flushTimer;
  try{
    if(typeof localStorage!=='undefined'){
      const stored=JSON.parse(localStorage.getItem(thumbKey)||'{}');
      if(stored.root===REVEAL&&Array.isArray(stored.rows))for(const [id,p] of stored.rows.slice(-64))if(validPreview(p))thumbs.set(id,p);
    }
  }catch{}
  function validPreview(p){return p&&typeof p.cid==='string'&&typeof p.src==='string'&&p.src.length<20000&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(p.src);}
  function seeds(){
    if(!seedPromise)seedPromise=(async()=>{
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
      try{
        const r=await fetch('orphan-thumbs.json?v=2',{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
        if(!r.ok)throw Error();
        const j=await r.json();return j.metadataRoot===REVEAL&&j.previews&&typeof j.previews==='object'?j.previews:{};
      }catch{return {};}finally{clearTimeout(timer);}
    })();
    return seedPromise;
  }
  async function thumbnail(row){
    const a=thumbs.get(row.id);
    if(validPreview(a)&&a.cid===row.cid){thumbs.delete(row.id);thumbs.set(row.id,a);return a.src;}
    const b=(await seeds())[row.id];
    return validPreview(b)&&b.cid===row.cid?b.src:null;
  }
  function rememberThumbnail(row,img){
    try{
      const c=document.createElement('canvas');c.width=c.height=160;
      const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0,160,160);
      const p={cid:row.cid,src:c.toDataURL('image/png')};if(!validPreview(p))return null;
      thumbs.delete(row.id);thumbs.set(row.id,p);while(thumbs.size>64)thumbs.delete(thumbs.keys().next().value);
      clearTimeout(flushTimer);
      flushTimer=setTimeout(()=>{try{localStorage.setItem(thumbKey,JSON.stringify({root:REVEAL,rows:[...thumbs]}));}catch{}},400);
      return p.src;
    }catch{return null;}
  }
  const api={build,load,dailyId,thumbnail,rememberThumbnail,CAP,CONTRACT,REVEAL,ABSENT};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.OrphanData=api;
})(typeof window==='object'?window:globalThis);
