import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {housingAssets,housingFor,inTown} from './housing.js';
import {frameOf} from './frame.js';

const table=readFileSync(new URL('../../public/assets/buildings/homes.bin',import.meta.url));
const at=async (lat,lon,dx=0)=>{
  const real=globalThis.fetch;
  globalThis.fetch=async (url,{headers})=>{
    assert.match(url,/buildings\/homes\.bin$/);
    const [a,b]=headers.range.slice(6).split('-').map(Number);
    return new Response(table.subarray(a,b+1),{status:206});
  };
  housingAssets('http://local.test/assets/'+Math.random()+'/');
  try {
    const {origin,home}=frameOf(lat,lon),box=[home.x-64+dx,home.z-64,home.x+320+dx,home.z+320];
    const h=await housingFor(box,origin,new AbortController().signal);
    return h?.at(home.x+300,home.z+100) ?? null;
  } finally {globalThis.fetch=real;}
};

test('a town block group carries its age and what its homes are made of',async()=>{
  const g=await at(41.8,-87.7);
  assert.equal(g.state,17);
  assert.ok(g.year>1850 && g.year<2023 && g.brick>=0 && g.brick+g.stucco<=1.01 && g.low<=1 && g.split<=.25,JSON.stringify(g));
});

test('Connecticut is in the table, and the open country finds its far centre',async()=>{
  assert.equal((await at(41.4,-72.9)).state,9);
  assert.ok(await at(48.32,-122.03));
  assert.ok(await at(41.9,-101.7));
});

test('two tiles that share a house name the same group for it',async()=>{
  for (const [lat,lon] of [[48.32,-122.03],[41.8,-87.7],[41.9,-101.7]]) assert.equal((await at(lat,lon)).key,(await at(lat,lon,-256)).key);
});

test('a street in a town is known by the people around it, a farm road by their absence',()=>{
  const ring=(n,r)=>Array.from({length:n},(_,k)=>({x:Math.cos(k)*r,z:Math.sin(k)*r}));
  assert.equal(inTown(ring(3,2500),0,0),true);
  assert.equal(inTown(ring(2,2500),0,0),false);
  assert.equal(inTown(ring(9,5000),0,0),false);
});
test('a tile given up on the way does not take the homes of the others with it',async t=>{
  const real=globalThis.fetch;
  t.after(()=>{globalThis.fetch=real;});
  globalThis.fetch=async(url,init)=>{
    await new Promise((done,fail)=>{setTimeout(done,20);init.signal?.addEventListener('abort',()=>fail(init.signal.reason));});
    const [a,b]=init.headers.range.slice(6).split('-').map(Number);
    return new Response(table.subarray(a,b+1),{status:206});
  };
  housingAssets('http://local.test/again/');
  const {origin,home}=frameOf(39.0997,-94.5786),box=[home.x-128,home.z-128,home.x+128,home.z+128],gone=new AbortController();
  const first=housingFor(box,origin,gone.signal),second=housingFor(box,origin,new AbortController().signal);
  first.catch(()=>{});
  setTimeout(()=>gone.abort(),5);
  await assert.rejects(first);
  assert.ok((await second)?.year(home.x,home.z)>1800);
});
