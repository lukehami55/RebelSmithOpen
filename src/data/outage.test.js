import test from 'node:test';
import assert from 'node:assert/strict';

// The browser's shared store, as the workers see it.
const stores=new Map();
const store=()=>{
  const held=new Map();
  return {async match(url) {const r=held.get(String(url));return r?r.clone():undefined;},async put(url,r) {held.set(String(url),r.clone());},
    async keys() {return [...held.keys()].map(url=>({url}));},async delete(url) {return held.delete(String(url?.url ?? url));}};
};
globalThis.caches={async open(name) {if (!stores.has(name)) stores.set(name,store());return stores.get(name);},async delete(name) {return stores.delete(name);}};
const {UNKNOWN,agreedPhoto,agreedMosaic,setVisit}=await import('./imagery-store.js');
// Each worker loads its own copy of the module: two copies over the one shared store are two workers.
const second=await import('./imagery-store.js?second-worker');
const {FeatureSource}=await import('../world/feature-evidence.js');
const {COARSE}=await import('./imagery.js');

const signal=new AbortController().signal;
test('a photograph that did not come is unknown for every tile for a while, then asked for again',async t=>{
  let asked=0;
  const down=async()=>{asked++;throw new Error('NAIP HTTP 502');},up=async()=>{asked++;return new Blob(['jpg'],{type:'image/jpeg'});};
  assert.equal(await agreedPhoto('pgh,rgb',down,signal,()=>true),UNKNOWN);
  assert.equal(await agreedPhoto('pgh,rgb',up,signal,()=>true),UNKNOWN,'the tiles beside it are made alike');
  assert.equal(asked,1);
  t.mock.method(Date,'now',()=>Date.prototype.valueOf.call(new Date())+6*3600e3);
  assert.ok(await agreedPhoto('pgh,rgb',up,signal,()=>true),'the service is back');
  const other=await agreedPhoto('pgh,other',up,signal,()=>true);
  assert.ok(other,'a block nobody has read yet takes the photograph once it answers');
  await setVisit('next-place');
  assert.ok(await agreedPhoto('pgh,rgb',up,signal,()=>true),'a new place asks again');
});
test('a cancelled read settles nothing',async()=>{
  const controller=new AbortController(),gone=async()=>{controller.abort();throw new Error('aborted');};
  await assert.rejects(agreedPhoto('pgh,cancelled',gone,controller.signal,()=>true));
  assert.ok(await agreedPhoto('pgh,cancelled',async()=>new Blob(['jpg']),signal,()=>true));
});

const mosaic=fail=>({coarse:async (bx,bz)=>{if (fail(bx,bz)) throw new Error('Basemap HTTP 503');return {key:`${bx},${bz}`,bounds:[bx*COARSE,bz*COARSE,(bx+1)*COARSE,(bz+1)*COARSE],size:4,rgb:new Uint8ClampedArray(64)};}});
test('a mosaic block that will not come is left out and said to be lost; the tile is not failed',async()=>{
  const source=new FeatureSource(null,mosaic(bx=>bx===0));
  const blocks=await source.blocks([[0,0],[1,0]],null,signal);
  assert.deepEqual([...blocks.keys()],['1,0']);
  assert.equal(blocks.lost,true);
  const all=await new FeatureSource(null,mosaic(()=>false)).blocks([[0,0],[1,0]],null,signal);
  assert.equal(all.size,2);
  assert.equal(all.lost,false);
  const kept=await source.gather({vectors:{},padded:[0,0,256,256],origin:null,started:Promise.resolve(blocks),signal,kinds:[],view:false});
  assert.equal(kept.lost,true,'the tile hears of it, to be made again out of sight');
});
test('a cancelled tile is still cancelled while the mosaic is down',async()=>{
  const controller=new AbortController(),source=new FeatureSource(null,{coarse:async ()=>{controller.abort();throw new Error('x');}});
  await assert.rejects(source.blocks([[0,0]],null,controller.signal));
});

// What a tile reads for a block: the photograph, or the stand-in every worker agreed on.
const read=async (store,name,fetchBlob)=>await store.agreedPhoto(name,fetchBlob,signal,()=>true)?'photograph':'mosaic';
test('a worker that hears of the new place late cannot undo what another settled: neighbours read one block alike',async()=>{
  const first={agreedPhoto,setVisit};
  let asked=0;
  const down=async()=>{asked++;throw new Error('NAIP HTTP 502');},up=async()=>{asked++;return new Blob(['jpg'],{type:'image/jpeg'});};
  await first.setVisit('visit-1');
  const west=await read(first,'pit,7,-20,rgb',down);
  // The second worker's reset arrives only now, and the service has come back meanwhile.
  await second.setVisit('visit-1');
  const east=await read(second,'pit,7,-20,rgb',up);
  assert.equal(west,'mosaic');
  assert.equal(east,west,'the tile beside it reads the same block the same way: no seam');
  assert.equal(asked,1);
  // An earlier visit's record is cleared by the late reset; this visit's never is.
  const misses=await caches.open('rebelsmith-photo-miss-2');
  await misses.put('https://photo.invalid/visit-0/left-by-an-earlier-page',new Response(''));
  await second.setVisit('visit-1');
  const keys=(await (await caches.open('rebelsmith-photo-miss-2')).keys()).map(k=>k.url);
  assert.ok(keys.every(u=>u.includes('/visit-1/')),keys.join());
  assert.ok(keys.some(u=>u.endsWith('pit,7,-20,rgb')));
});
test('the mosaic is settled for a while: gone without, tiles go without alike, then ask again; had, a failure is never taken as an answer',async t=>{
  await setVisit('visit-2');await second.setVisit('visit-2');
  let asked=0;
  const fail=async()=>{asked++;throw new Error('Basemap HTTP 503');},pixels=async()=>{asked++;return new Uint8ClampedArray(16).fill(9);};
  assert.equal(await agreedMosaic('patch 0:3,-5',fail,signal),UNKNOWN,'the outage: the far patch is made on its defaults, not left a void');
  assert.equal(await second.agreedMosaic('patch 0:3,-5',pixels,signal),UNKNOWN,'another worker, a moment later');
  assert.equal(asked,1);
  assert.equal(await agreedMosaic('off the coast',async()=>{throw Object.assign(new Error('Basemap HTTP 404'),{none:true});},signal),null,'no picture there is an answer');
  const later=Date.now()+60000;
  t.mock.method(Date,'now',()=>later);
  assert.ok(await second.agreedMosaic('patch 0:3,-5',pixels,signal),'the service is back');
  assert.equal(await agreedMosaic('off the coast',pixels,signal),null);
  assert.ok(await second.agreedMosaic('patch 0:4,-5',pixels,signal),'a patch not yet made takes the picture');
  await assert.rejects(agreedMosaic('patch 0:4,-5',fail,signal),/503/,'had once, a failure is not an answer');
  assert.ok(await agreedMosaic('patch 0:4,-5',pixels,signal));
  const controller=new AbortController();
  await assert.rejects(agreedMosaic('patch 0:5,-5',async()=>{controller.abort();throw new Error('x');},controller.signal));
  assert.ok(await agreedMosaic('patch 0:5,-5',pixels,signal),'a cancelled read settles nothing');
});
