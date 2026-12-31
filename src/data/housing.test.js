import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {EDITION,homesIn,housingAssets,housingFor,inTown} from './housing.js';
// Each worker loads its own copy of the module.
import * as second from './housing.js?second-worker';
import {frameOf} from './frame.js';

const table=readFileSync(new URL('../../public/assets/buildings/homes.bin',import.meta.url));
const at=async (lat,lon,dx=0)=>{
  const real=globalThis.fetch;
  globalThis.fetch=async (url,{headers})=>{
    assert.match(url,/buildings\/homes\.bin\?\w+$/);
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

test('a hall of a university is known by a point inside its outline, and no other is',async()=>{
  const v=new DataView(table.buffer,table.byteOffset),n=v.getUint16(4,true)*v.getUint16(6,true)+1,cols=v.getUint16(6,true),south=v.getInt16(8,true),west=v.getInt16(10,true),off=k=>v.getUint32(12+4*k,true);
  assert.equal(table.toString('latin1',0,4),'HOM2');
  const start=12+8*n+10*off(n-1);assert.equal(table.length,start+5*off(2*n-1));
  const real=globalThis.fetch;
  globalThis.fetch=async(url,{headers})=>{const [a,b]=headers.range.slice(6).split('-').map(Number);return new Response(table.subarray(a,b+1),{status:206});};
  housingAssets('http://local.test/halls/');
  try {
    let some=0;
    for (let k=0;k<n-1 && some<12;k+=29) if (off(n+k+1)>off(n+k)) {
      const o=start+5*off(n+k),lat=south+Math.floor(k/cols)+v.getUint16(o,true)/65536,lon=west+k%cols+v.getUint16(o+2,true)/65536,{origin,home}=frameOf(lat,lon),ring=(r,x=0)=>[[-r,-r],[r,-r],[r,r],[-r,r]].map(([a,b])=>[home.x+a+x,home.z+b]);
      const h=await housingFor([home.x-20,home.z-20,home.x+20,home.z+20],origin,new AbortController().signal);
      if (!h) continue;
      some++;assert.deepEqual(h.hall(ring(3)),{age:['old','mid','new'][table[o+4]>>6],sure:(table[o+4]&63)/63});assert.equal(h.hall(ring(1,250)),null);
      // The tile beside it says the same of a hall that reaches over.
      assert.deepEqual((await housingFor([home.x+100,home.z-20,home.x+140,home.z+20],origin,new AbortController().signal))?.hall(ring(3)) ?? null,h.hall(ring(3)));
    }
    assert.ok(some>5,String(some));
  } finally {globalThis.fetch=real;}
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

test('the table goes by a name of its contents: what is kept of an older one is not read as this one',()=>{
  assert.equal(EDITION,createHash('sha256').update(table).digest('hex').slice(0,8));
});

const chicago=frameOf(41.8,-87.7),box=[chicago.home.x-128,chicago.home.z-128,chicago.home.x+128,chicago.home.z+128],signal=new AbortController().signal;
/** The page's own server: `fails` answers that are none, then the table. */
function server(t,fails=0) {
  const real=globalThis.fetch,asked=[];
  t.after(()=>{globalThis.fetch=real;});
  globalThis.fetch=async(url,{headers})=>{
    asked.push(url);
    if (fails-->0) {if (fails%2) throw new TypeError('Failed to fetch');return new Response('',{status:503});}
    const [a,b]=headers.range.slice(6).split('-').map(Number);
    return new Response(table.subarray(a,b+1),{status:206});
  };
  return asked;
}
/** Time that passes as fast as the work allows: the clock and the timers together. */
function hurry(t) {
  t.mock.timers.enable({apis:['setTimeout']});
  let now=1000;
  t.mock.method(performance,'now',()=>now);
  return async ms=>{for (let left=ms;left>0;left-=250) {now+=250;t.mock.timers.tick(250);for (let i=0;i<12;i++) await null;await new Promise(done=>{setImmediate(done);});}};
}
const state=job=>{const s={};job.then(homes=>{s.homes=homes;},error=>{s.error=error.message;});return s;};

test('a table that fails at first is asked for again, and the tile gets the homes it would have had',async t=>{
  const pass=hurry(t),asked=server(t,3);
  housingAssets('http://local.test/late/');
  const tile=state(homesIn(housingFor(box,chicago.origin,signal),signal));
  await pass(3000);
  assert.equal(tile.homes,undefined);
  await pass(6000);
  assert.ok(tile.homes.year(chicago.home.x,chicago.home.z)>1850);
  assert.equal(asked.length,3+4,'the head, its index and one cell, of homes and of halls');
});

test('a table that does not come: the far tile waits, the near one is made without, and so is the one beside it in another worker',async t=>{
  const pass=hurry(t);
  server(t,Infinity);
  for (const m of [housingAssets,second.housingAssets]) m('http://local.test/none/');
  let gap=2000;
  const far=state(homesIn(housingFor(box,chicago.origin,signal),signal,{near:()=>gap<400})),near=state(homesIn(housingFor(box,chicago.origin,signal),signal));
  await pass(15000);
  assert.deepEqual([near,far],[{},{}],'both wait at first');
  await pass(8000);
  assert.match(near.error,/homes table/);
  assert.deepEqual(far,{});
  // The table is back, and has come to the other worker: its near tile, the neighbour of the one made without, is made like it.
  server(t);
  await new Promise(done=>{setImmediate(done);});
  const beside=()=>second.homesIn(second.housingFor(box,chicago.origin,signal),signal);
  const alike=state(beside());
  await pass(1500);
  assert.match(alike.error,/homes table/);
  const again=state(second.homesIn(second.housingFor(box,chicago.origin,signal),signal,{again:true}));
  await pass(13000);
  assert.ok(again.homes,'made again out of sight, it has its homes');
  assert.ok(far.homes,'and so has the one that waited');
  await pass(8000);
  const later=state(beside());
  await pass(500);
  assert.ok(later.homes);
});

test('a far tile that comes near waits no longer, and none waits for ever',async t=>{
  const pass=hurry(t);
  server(t,Infinity);
  housingAssets('http://local.test/never/');
  let gap=2000;
  const comes=state(homesIn(housingFor(box,chicago.origin,signal),signal,{near:()=>gap<400})),stays=state(homesIn(housingFor(box,chicago.origin,signal),signal,{near:()=>false}));
  await pass(40000);
  assert.deepEqual(comes,{});
  gap=300;
  await pass(2000);
  assert.match(comes.error,/homes table/);
  assert.deepEqual(stays,{});
  await pass(52000);
  assert.match(stays.error,/homes table/);
});
