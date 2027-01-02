/* DOM/event test doubles: exercise interactions without pretending to be a browser. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('../orphan-data.js');
const raw=JSON.parse(fs.readFileSync('orphan-index.json')),data=D.build(raw);
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.textContent='';this.dataset={};this.attributes={};this.style={};this.hidden=false;this.disabled=false;this.isConnected=true;this.value='';this.open=false;this.events={};}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){for(const node of this.children)node.isConnected=false;this.children=[...nodes];}
 setAttribute(name,value){this.attributes[name]=value;}
 addEventListener(name,fn){this.events[name]=fn;}
 querySelectorAll(sel){const result=[];for(const child of this.children){if(sel==='.evo-art'&&child.className==='evo-art')result.push(child);result.push(...child.querySelectorAll(sel));}return result;}
 showModal(){this.open=true;}
 close(){this.open=false;this.events.close?.();}
 scrollIntoView(){}
}
const html=fs.readFileSync('explorer.html','utf8'),nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element()]));
const tabs=['browse','stats','passport'].map(v=>Object.assign(new Element('button'),{dataset:{view:v}}));
const saved=new Map();
const allFav=()=>{const out=[];function visit(n){if(n.dataset.fav)out.push(n);for(const item of n.children)visit(item);}Object.values(nodes).forEach(visit);return out;};
const document={addEventListener(){},createElement:tag=>new Element(tag),querySelector:s=>s.startsWith('#')?nodes[s.slice(1)]:tabs.find(n=>s===('[data-view="'+n.dataset.view+'"]')),querySelectorAll:s=>s==='[data-view]'?tabs:s==='[data-fav]'?allFav():[]};
class Observer{observe(){} unobserve(){}}
const env={document,window:{OrphanData:{...D,load:async()=>data,thumbnail:async()=>null,rememberThumbnail:()=>null},Arcade:{lookup:async()=>({unavailable:true})},IntersectionObserver:Observer},IntersectionObserver:Observer,location:new URL('https://local.test/explorer.html'),localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)},URLSearchParams,crypto:require('node:crypto').webcrypto,confirm:()=>true,setTimeout,clearTimeout,setInterval:()=>0,Date};
const sleep=()=>new Promise(r=>setTimeout(r,10));
const ids=grid=>grid.children.filter(c=>c.tag==='article').map(c=>Number(c.children[0].children[1].children[0].textContent.slice(1)));
(async()=>{
 vm.runInNewContext(fs.readFileSync('explorer.js','utf8'),env);await sleep();
 assert.equal(nodes['result-count'].textContent,'1,111 Orphans found');assert.deepEqual(ids(nodes.grid),Array.from({length:12},(_,i)=>i+1));
 nodes.next.onclick();assert.deepEqual(ids(nodes.grid),Array.from({length:12},(_,i)=>i+13));
 nodes.unique.onclick();assert.deepEqual(ids(nodes.grid),[373,426,864,1035]);
 nodes.grid.children[0].children[0].onclick();assert(nodes.detail.open);assert.equal(nodes['detail-title'].textContent,'Orphan #373');assert.equal(nodes['detail-studio'].href,'shop.html?id=373');
 nodes['detail-fav'].onclick();nodes.close.onclick();tabs[2].onclick();assert.equal(nodes['passport-total'].textContent,'1 / 1,111');assert.deepEqual(ids(nodes['passport-grid']),[373]);
 tabs[1].onclick();assert.equal(nodes['stats-list'].children.length,data.categories[0].counts.size+1);
 nodes['stats-list'].children[0].onclick();assert.equal(nodes.browse.hidden,false);assert.notEqual(nodes['result-count'].textContent,'1,111 Orphans found');
 nodes.clear.onclick();nodes['evo-id'].value='6';nodes['evo-id'].valueAsNumber=6;nodes['evo-search'].onsubmit({preventDefault(){}});assert.equal(nodes['detail-title'].textContent,'Orphan #6');nodes.close.onclick();
 nodes.daily.onclick();assert.equal(nodes['detail-title'].textContent,'Orphan #'+D.dailyId());assert(nodes['daily-state'].textContent.includes('Discovered'));nodes.close.onclick();
 nodes.random.onclick();assert(/^Orphan #\d{1,4}$/.test(nodes['detail-title'].textContent));nodes.close.onclick();
 tabs[2].onclick();nodes['show-visited'].onclick();assert(ids(nodes['passport-grid']).includes(373));assert(ids(nodes['passport-grid']).includes(6));
 const p=JSON.parse(saved.get('rugged-orphans:passport:v1'));assert(p.favorites.includes(373)&&p.visited.includes(6));
 nodes['reset-passport'].onclick();assert.equal(nodes['passport-total'].textContent,'0 / 1,111');
 console.log('PASS: pagination, 1/1 view, details, studio handoff, trait statistics filtering, search, daily, random, local passport and reset.');
})().catch(e=>{console.error(e);process.exitCode=1;});
