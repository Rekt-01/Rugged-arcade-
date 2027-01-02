/* Integration harness using existing native canvas in a controlled environment.
   Run from repo root with downloaded, CID-verified originals in SAMPLE_DIR.
   This is not a browser or iOS emulation. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {Image,createCanvas,GlobalFonts}=require('@napi-rs/canvas');
const {webcrypto}=require('node:crypto');
GlobalFonts.registerFromPath('jersey.woff2','Jersey');GlobalFonts.registerFromPath('space.woff2','Space');
const sample=process.env.SAMPLE_DIR||'/tmp/orphan-sample';
const raw=JSON.parse(fs.readFileSync('orphan-index.json'));
const cids=new Map([6,373,426,864,1035].map(i=>[raw.tokens[i-1][0],i]));
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn){for(let i=0;i<200;i++){if(fn())return;await delay(15);}throw Error('timed out');}
function node(value=''){
 return {value,disabled:false,hidden:false,textContent:'',firstChild:{nodeValue:''},options:[],handlers:{},add(x){this.options.push(x);if(this.options.length===1)this.value=x.value;},setAttribute(){},addEventListener(k,v){this.handlers[k]=v;},append(){},click(){},remove(){}};
}
class Reader{async readAsDataURL(blob){this.result='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');this.onload();}}
const lookupEnv={window:{Arcade:{},crypto:webcrypto},document:{querySelector:()=>null},location:new URL('https://local.test/explorer.html'),navigator:{userAgent:'test'},Image,FileReader:Reader,AbortController,TextDecoder,URL,File,crypto:webcrypto,Date,setTimeout,clearTimeout,sessionStorage:{getItem:()=>null,setItem(){},removeItem(){}},fetch:async(url)=>{if(url.includes('orphan-index.json'))return new Response(fs.readFileSync('orphan-index.json'),{headers:{'content-type':'application/json'}});const cid=url.split('/').pop(),id=cids.get(cid);if(!id)throw Error('Fixture absent');return new Response(fs.readFileSync(path.join(sample,id+'.png')),{headers:{'content-type':'image/png'}});}};
vm.runInNewContext(fs.readFileSync('collection.js','utf8'),lookupEnv);
(async()=>{
 const A=lookupEnv.window.Arcade;
 for(const id of [6,373,426,864,1035]){const result=await A.lookup(id);assert(result.img&&result.img.naturalWidth>0);assert.deepEqual(JSON.parse(JSON.stringify(result.traits)),raw.tokens[id-1][1].map(([k,v])=>({trait_type:raw.traitTypes[k],value:raw.traitValues[v]})));console.log('Verified existing lookup',id,result.img.naturalWidth,result.img.naturalHeight);}
 // Corrupted image is never returned by the existing verifier.
 const realFetch=lookupEnv.fetch;
 lookupEnv.fetch=async url=>url.includes('orphan-index.json')?realFetch(url):new Response(Buffer.from('corrupt'),{headers:{'content-type':'image/png'}});
 const bad=await A.lookup(6);assert(!bad.img&&bad.unavailable);lookupEnv.fetch=realFetch;
 const selectors=['nick','stat','theme','layout','studioStatus','format','save','send','photo','mascot','upload','studioNumber','studioFinder','studioLookup'];
 const n=Object.fromEntries(selectors.map(k=>[k,node()]));
 n.theme.value='0';n.theme.options=Array.from({length:5},(_,i)=>({value:String(i),textContent:'Theme '+i}));
 n.layout.value='card';const canvas=createCanvas(1600,900);
 n.card=canvas;const formats=['card','banner','pfp','wallpaper'].map(value=>Object.assign(node(),{dataset:{format:value}}));
 const a={lookup:A.lookup,medals:()=>[],get:()=>null,put(){},games:[],best:()=>0,streak:()=>0};
 let shareFile;
 const env={window:{Arcade:a},document:{querySelector:s=>n[s.slice(1)],querySelectorAll:()=>formats,fonts:{load:async()=>[]},body:{append(){}},createElement:()=>node()},navigator:{userAgent:'iPhone',platform:'iPhone',canShare:()=>true,share:async({files})=>{shareFile=files[0]}},location:new URL('https://local.test/shop.html?id=6'),history:{replaceState(){}},Image,URL,URLSearchParams,File,Option:class{constructor(text,value){this.textContent=text;this.value=value;}},atob,setTimeout,clearTimeout};
 vm.runInNewContext(fs.readFileSync('studio.js','utf8'),env);
 await waitFor(()=>n.studioStatus.textContent.includes('Using the public art'));
 assert.equal(n.save.disabled,false);
 n.nick.value='RUGGED';n.nick.handlers.input();
 for(const [fmt,w,h] of [['card',1600,900],['banner',1500,500],['pfp',1080,1080],['wallpaper',1080,1920]]){
   formats.find(b=>b.dataset.format===fmt).onclick();
   assert.equal(canvas.width,w);assert.equal(canvas.height,h);shareFile=null;
   await n.save.onclick();
   assert(shareFile);assert.equal(shareFile.name,'rugged-orphans-6-'+fmt+'.png');
   const b=Buffer.from(await shareFile.arrayBuffer());
   assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);
   fs.writeFileSync(path.join(sample,'preview-'+fmt+'.png'),b);
   console.log('Verified native-canvas PNG and mocked iPhone share',fmt,w,h,b.length);
 }
 const badge=require('../passport-card.js');const pass=createCanvas(1,1);
 badge.draw(pass,{discovered:25,favorites:3,daily:true});assert.equal(badge.tier(25),'RUG SURVIVOR');
 const p=pass.toBuffer('image/png');assert.equal(p.readUInt32BE(16),1080);assert.equal(p.readUInt32BE(20),1080);
 fs.writeFileSync(path.join(sample,'preview-passport.png'),p);
 console.log('Verified local Passport 1080 x 1080 achievement PNG');
 console.log('PASS: real original bytes, corruption rejection, all four studio export paths and passport.');
})().catch(e=>{console.error(e);process.exitCode=1;});
