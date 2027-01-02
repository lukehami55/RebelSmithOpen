import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {frameOf} from '../data/frame.js';
import {transferables} from '../core/packets.js';

globalThis.__TILE_VERSION__='made by this';
const {PacketCache,packetKey}=await import('./finished-tiles.js'),{serveWrites}=await import('./tile-store.js');
const {origin}=frameOf(41,-91),map={releaseName:'r1',knownRelease:async()=>'r1'},still={vx:0,vz:0};

test('far country made of all it reads comes back as it was; made without something, or in passing, it does not',async t=>{
  const cache=new PacketCache(),{port1,port2}=new MessageChannel(),sent=[],previous=globalThis.postMessage;
  globalThis.postMessage=(m,transfer=[])=>sent.push(structuredClone(m,{transfer}));
  t.after(()=>{port1.close();port2.close();if (previous) globalThis.postMessage=previous;else delete globalThis.postMessage;});
  serveWrites(port2,'made by this');
  cache.attach(port1);
  const written=new Promise(done=>port1.addEventListener('message',({data})=>{if (data.done) done();}));
  const give=(key,complete,player=still,nearly=false)=>{
    const patch={level:0,complete,nearly,terrain:{position:new Float32Array([1,2,3])},blocks:[]};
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

  // Only its crops wanting: kept as it stood. Made once more for the store: the page hears nothing, and the next visit has the whole one.
  const next=()=>new Promise(done=>port1.addEventListener('message',function on({data}) {if (data.done) {port1.removeEventListener('message',on);done();}}));
  let wrote=next();
  give('0:3,3',false,still,true);
  await wrote;
  assert.equal(sent.length,4);
  assert.equal((await cache.patch(map,origin,'0:3,3',{})).nearly,true);
  wrote=next();
  const whole={level:0,complete:true,nearly:false,terrain:{position:new Float32Array([4,5,6])},blocks:[]};
  cache.keepPatch('r1',origin,{},'0:3,3',whole,transferables(whole));
  await wrote;
  assert.equal(sent.length,4,'the page is not told');
  const now=await cache.patch(map,origin,'0:3,3',{});
  assert.deepEqual([now.complete,now.nearly,...now.terrain.position],[true,false,4,5,6]);
});

test('far country without windows is not stored for a game that looks from on high, nor taken from a store that holds it',async()=>{
  const cache=new PacketCache(),sent=[],{origin}=frameOf(41,-91),block=face=>({complete:true,blocks:[{tx:0,tz:0,position:new Float32Array(3),...(face?{face:new Int16Array(4)}:{})}]});
  cache.attach({postMessage:m=>sent.push(m.key)});
  cache.keepPatch('r1',origin,{facades:true},'0:1,1',block(false),[]);
  assert.equal(sent.length,0);
  cache.keepPatch('r1',origin,{facades:true},'0:1,1',block(true),[]);
  cache.keepPatch('r1',origin,{},'0:1,1',block(false),[]);
  assert.equal(sent.length,2);assert.notEqual(sent[0],sent[1],'the other games keep theirs under a key of its own');
  const {patches}=await import('./tile-store.js'),db=await patches.open(),key=face=>packetKey('made by this','r1',origin,`0:${face?8:7},0`,{facades:true});
  for (const face of [false,true]) await new Promise(settled=>patches.put(db,key(face),{saved:Date.now(),packet:block(face)},10,{settled}));
  cache.keys=null;
  assert.equal(await cache.patch(map,origin,'0:7,0',{facades:true}),null,'made anew');
  assert.ok((await cache.patch(map,origin,'0:8,0',{facades:true})).blocks[0].face);
});

test('far country of an older visit, its high-rises without windows, is not read back by any game; what is made now keeps them',async()=>{
  const cache=new PacketCache(),{patches}=await import('./tile-store.js'),db=await patches.open(),{origin}=frameOf(41,-91);
  const block=bays=>({complete:true,blocks:[{tx:0,tz:0,position:new Float32Array(3),...(bays?{bays:Uint8Array.from([1,9,0,20])}:{})}]});
  const store=(version,key,packet)=>new Promise(settled=>patches.put(db,packetKey(version,'r1',origin,key,{}),{saved:Date.now(),packet},10,{settled}));
  // Another generator made it: the name of ours is worked out from the code that makes the walls (tile-version.test.js).
  await store('the release before','0:5,0',block(false));
  await store('made by this','0:6,0',block(true));
  // A suburb where nothing stands tall has no such bytes, and is as good as any.
  await store('made by this','0:6,1',block(false));
  assert.equal(await cache.patch(map,origin,'0:5,0',{}),null);
  assert.deepEqual([...(await cache.patch(map,origin,'0:6,0',{})).blocks[0].bays],[1,9,0,20]);
  assert.ok(await cache.patch(map,origin,'0:6,1',{}));
});
