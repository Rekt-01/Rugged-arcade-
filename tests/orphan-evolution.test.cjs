const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const D=require('../orphan-data.js');
const raw=JSON.parse(fs.readFileSync(path.join(__dirname,'../orphan-index.json')));
const data=D.build(raw);
test('all 1111 implicit token IDs and unique artwork CIDs',()=>{
 assert.equal(data.rows.length,1111);assert.deepEqual(data.rows.map(x=>x.id),Array.from({length:1111},(_,i)=>i+1));assert.equal(new Set(data.rows.map(x=>x.cid)).size,1111);
});
test('four original one-of-ones, not invented rarity',()=>assert.deepEqual(data.filter({mode:'unique'}).map(x=>x.id),[373,426,864,1035]));
test('all original trait counts reconcile, missing explicitly counted',()=>{for(const c of data.categories){assert.equal([...c.counts.values()].reduce((a,b)=>a+b,0)+c.missing,1111);for(const [v,n] of c.counts)assert.equal(data.filter({traits:new Map([[c.k,v]])}).length,n);assert.equal(data.filter({traits:new Map([[c.k,D.ABSENT]])}).length,c.missing);}});
test('normal rarity order, tied ranks and one-of-ones separated',()=>{const r=data.filter({rare:true});assert(r.slice(0,4).every(x=>x.unique&&x.rank===null));for(let i=5;i<r.length;i++){assert(r[i].score<=r[i-1].score+1e-8);assert(r[i].rank>=r[i-1].rank);}});
test('combined filter, exact token ID and passport filtering',()=>{
 const row=data.rows[5], traits=new Map(row.traits);const result=data.filter({traits});assert(result.some(x=>x.id===6));
 assert.deepEqual(data.filter({id:'6'}).map(x=>x.id),[6]);assert.deepEqual(data.filter({mode:'favorites',favorites:new Set([6,864])}).map(x=>x.id),[6,864]);
});
test('daily discovery cycles through every ID with no repeats',()=>{let days=[];for(let i=0;i<1111;i++)days.push(D.dailyId(new Date(Date.UTC(2027,0,1+i))));assert.equal(new Set(days).size,1111);assert(days.every(x=>x>=1&&x<=1111));});
test('faulty metadata rejected',()=>{for(const mutate of [x=>x.contract='wrong',x=>x.tokens.pop(),x=>x.tokens[0][0]='bad',x=>x.tokens[1][0]=x.tokens[0][0],x=>x.tokens[0][1].push([0,5]),x=>x.tokens[0][1][0][1]=999]){const x=structuredClone(raw);mutate(x);assert.throws(()=>D.build(x));}});

test('seeded thumbnails match exact token CIDs and are bounded PNG data',()=>{
 const j=JSON.parse(fs.readFileSync(path.join(__dirname,'../orphan-thumbs.json')));
 assert.equal(j.metadataRoot,D.REVEAL);
 assert(Object.keys(j.previews).length>=28);
 for(const [id,p] of Object.entries(j.previews)){assert.equal(p.cid,data.rows[Number(id)-1].cid);assert(/^data:image\/png;base64,/.test(p.src));assert(p.src.length<20000);}
});
