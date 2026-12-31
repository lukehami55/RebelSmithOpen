import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {frameOf} from '../data/frame.js';

globalThis.__TILE_VERSION__='test'; // a bundle has one; without it nothing is kept
const {completePacket,packetKey,PacketCache}=await import('./finished-tiles.js'),{tiles}=await import('./tile-store.js');

test('a tile that only lacks a detail is kept, and never read back when it is made again',async()=>{
  const {origin}=frameOf(41,-91),packet=degraded=>({degraded,lacks:[],meta:{timing:{},surveys:{photos:[{source:'naip',stamp:'1'}]}}});
  for (const detail of ['1 m survey','water levels','crop labels','ground along the road']) assert.equal(completePacket(packet([detail])),true,detail);
  for (const lost of ['lidar','homes table','photographs: stand-in','elevation in a hurry','stadium survey']) assert.equal(completePacket(packet(['1 m survey',lost])),false);
  const cache=new PacketCache(),map={knownRelease:async()=>'r'},db=await tiles.open();
  for (const [key,degraded] of [['5,5',['1 m survey']],['5,6',[]]]) tiles.put(db,packetKey('test','r',origin,key,{}),{saved:Date.now(),packet:{degraded,meta:{surveys:{photos:[]}}}},10);
  assert.deepEqual((await cache.lookup(map,origin,'5,5',{})).packet.degraded,['1 m survey']);
  assert.equal((await cache.lookup(map,origin,'5,5',{},true)).packet,undefined);
  assert.ok((await cache.lookup(map,origin,'5,6',{},true)).packet);
  db.close();
});
