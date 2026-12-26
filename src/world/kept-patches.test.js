import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {frameOf} from '../data/frame.js';
import {transferables} from '../core/packets.js';

globalThis.__TILE_VERSION__='made by this';
const {PacketCache}=await import('./finished-tiles.js'),{serveWrites}=await import('./tile-store.js');
const {origin}=frameOf(41,-91),map={releaseName:'r1',knownRelease:async()=>'r1'},still={vx:0,vz:0};

test('far country made of all it reads comes back as it was; made without something, or in passing, it does not',async t=>{
  const cache=new PacketCache(),{port1,port2}=new MessageChannel(),sent=[],previous=globalThis.postMessage;
  globalThis.postMessage=(m,transfer=[])=>sent.push(structuredClone(m,{transfer}));
  t.after(()=>{port1.close();port2.close();if (previous) globalThis.postMessage=previous;else delete globalThis.postMessage;});
  serveWrites(port2,'made by this');
  cache.attach(port1);
  const written=new Promise(done=>port1.addEventListener('message',({data})=>{if (data.done) done();}));
  const give=(key,complete,player=still)=>{
    const patch={level:0,complete,terrain:{position:new Float32Array([1,2,3])},blocks:[]};
    cache.deliverPatch('r1',origin,{},{type:'horizon',key,patch},transferables(patch),player);
  };
  give('0:1,1',false);
  give('0:2,2',true,{vx:0,vz:30});
  give('0:0,0',true);
  assert.equal(sent.length,3,'the page has every one');
  assert.deepEqual([...sent[2].patch.terrain.position],[1,2,3]);
  await written;
  assert.equal(cache.pending,0);
  const kept=await cache.patch(map,origin,'0:0,0',{});
  assert.deepEqual(kept,sent[2].patch);
  assert.ok(cache.hasPatch('r1',origin,'0:0,0',{}));
  for (const [m,key,options] of [[map,'0:1,1',{}],[map,'0:2,2',{}],[{knownRelease:async()=>'r2'},'0:0,0',{}],[map,'0:0,0',{markets:true}],[map,'1:0,0',{}]])
    assert.equal(await cache.patch(m,origin,key,options),null,key);
});
