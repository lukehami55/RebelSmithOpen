import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {DiskLRU} from './disk-lru.js';

test('an aborted snapshot releases the sender budget once and leaves no partial entry',async()=>{
  const store=new DiskLRU('abort',{bytes:10,count:1}),db=await store.open();
  let tx,acks=0;
  const abortable={transaction(...args){return tx=db.transaction(...args);}};
  const release=()=>acks++;
  assert.equal(store.put(db,'oversize',1,11,{settled:release}),false);
  assert.equal(store.put(abortable,'key',1,10,{settled:release}),true);
  assert.equal(store.pending,10);
  assert.equal(acks,0);
  tx.abort();
  assert.equal(await store.get('key'),undefined);
  assert.equal(store.pending,0);
  assert.equal(acks,1);
  db.close();
});

test('opportunistic writes can fill spare space but cannot evict by bytes or count',async()=>{
  const store=new DiskLRU('spare',{bytes:10,count:2}),db=await store.open(),results=[];
  const spare={spare:true,settled:ok=>results.push(ok)};
  store.put(db,'home',1,6);
  assert.equal(await store.get('home'),1);
  store.put(db,'large',2,5,spare);
  assert.equal(await store.get('large'),undefined);
  store.put(db,'along',3,3,spare);
  assert.equal(await store.get('along'),3);
  store.put(db,'third',4,1,spare);
  assert.equal(await store.get('third'),undefined);
  assert.deepEqual(results,[false,true,false]);
  assert.equal(await store.get('home'),1);
  assert.equal(await store.get('along'),3);
  assert.equal(store.pending,0);
  db.close();
});

test('two workers evict by last use, accounting for replacements and byte and count limits',async()=>{
  const config={bytes:10,count:2},a=new DiskLRU('budget',config),b=new DiskLRU('budget',config);
  const db=await a.open(),other=await b.open();
  a.put(db,'one',1,3);
  b.put(other,'two',2,4);
  assert.equal(await b.get('one'),1);
  a.put(db,'three',3,3);
  assert.equal(await b.get('two'),undefined);
  b.put(other,'one',11,7);
  assert.equal(await a.get('three'),3);
  a.put(db,'three',33,4);
  assert.equal(await b.get('one'),undefined);
  assert.equal(await b.get('three'),33);
  assert.equal(a.put(db,'large',0,11),false);
  assert.equal(a.pending,0);
  db.close();other.close();
});

test('the database snapshots a transferable before postMessage and caps outstanding writes',async()=>{
  const options={bytes:100,count:4,writing:8},a=new DiskLRU('transfer',options),db=await a.open();
  const band=new Uint16Array([0,42,65535]);
  assert.equal(a.put(db,'packet',{band},band.byteLength),true);
  const sent=structuredClone(band,{transfer:[band.buffer]});
  assert.equal(band.byteLength,0);
  assert.equal(a.put(db,'busy',{},4),false);
  const b=new DiskLRU('transfer',options);
  const hit=await b.get('packet');
  assert.deepEqual(hit.band,sent);
  hit.band[1]=7;
  assert.deepEqual((await a.get('packet')).band,sent);
  assert.equal(a.put(db,'bad',()=>{},1),false);
  assert.equal(await b.get('bad'),undefined);
  db.close();(await b.open()).close();
});

test('what is to be kept goes last, however long ago it was used, and a spare write stops at its own mark',async()=>{
  const store=new DiskLRU('keep',{bytes:10,count:9,spare:6,writing:99}),db=await store.open(),keep=new Set(['home','door']);
  store.put(db,'home',1,3,{keep});
  store.put(db,'door',2,3,{keep});
  for (const k of ['a','b','c','d']) store.put(db,k,k,3,{keep});
  assert.equal(await store.get('home'),1);
  assert.equal(await store.get('door'),2);
  assert.equal(await store.get('c'),undefined);
  assert.equal(await store.get('d'),'d');
  // Nothing else left to give: the oldest of what was kept.
  store.put(db,'large','l',7,{keep});
  assert.equal(await store.get('home'),undefined);
  assert.equal(await store.get('door'),2);
  assert.equal(await store.get('large'),'l');
  const done=new Promise(settled=>store.put(db,'passing',1,1,{settled,spare:true}));
  assert.equal(await done,false);
  db.close();
});

test('a store the browser refuses more room lives within what it had, and still takes new entries',async()=>{
  const store=new DiskLRU('quota',{bytes:100,count:9}),db=await store.open();
  for (const k of ['a','b','c','d']) store.put(db,k,k,10);
  assert.equal(await store.get('d'),'d');
  // A transaction that ends as Chrome ends one it has no room for.
  const full={transaction(...args) {
    const tx=db.transaction(...args);
    Object.defineProperty(tx,'error',{get:()=>({name:'QuotaExceededError'})});
    queueMicrotask(()=>tx.abort());
    full.transaction=(...a)=>db.transaction(...a);
    return tx;
  }};
  const ok=await new Promise(settled=>store.put(full,'e','e',10,{settled}));
  assert.equal(ok,false);
  assert.equal(await store.get('a'),undefined);
  assert.equal(await store.get('b'),'b');
  assert.equal(store.bytes,30);
  store.put(db,'f','f',10);
  assert.equal(await store.get('f'),'f');
  db.close();
});

test('a sweep lets go of what no reader will ask for and keeps the totals right',async()=>{
  const store=new DiskLRU('sweep',{bytes:10,count:9}),db=await store.open();
  store.put(db,'old 1',1,4);store.put(db,'new 1',2,4);
  await store.sweep(db,key=>key.startsWith('new'));
  assert.equal(await store.get('old 1'),undefined);
  store.put(db,'new 2',3,6);
  assert.equal(await store.get('new 1'),2,'the swept bytes are free');
  assert.equal(await store.get('new 2'),3);
  db.close();
});
