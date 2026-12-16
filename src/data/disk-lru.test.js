import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {DiskLRU} from './disk-lru.js';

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
