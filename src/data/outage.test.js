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
const {agreedPhoto,forgetMisses}=await import('./imagery-store.js');
const {FeatureSource}=await import('../world/feature-evidence.js');
const {COARSE}=await import('./imagery.js');

const signal=new AbortController().signal;
test('a photograph given up is settled for the whole visit, the same for every later tile',async t=>{
  let asked=0;
  const down=async()=>{asked++;throw new Error('NAIP HTTP 502');},up=async()=>{asked++;return new Blob(['jpg'],{type:'image/jpeg'});};
  assert.equal(await agreedPhoto('pgh,rgb',down,signal,()=>true),null);
  t.mock.method(Date,'now',()=>Date.prototype.valueOf.call(new Date())+6*3600e3);
  assert.equal(await agreedPhoto('pgh,rgb',up,signal,()=>true),null,'the service is back, but this block stays on the mosaic');
  assert.equal(asked,1,'and it is not asked again');
  const other=await agreedPhoto('pgh,other',up,signal,()=>true);
  assert.ok(other,'a block nobody has read yet takes the photograph once it answers');
  await forgetMisses();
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
