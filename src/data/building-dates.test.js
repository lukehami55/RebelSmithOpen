// The flight year of a photograph, asked of the service that gives the photographs, which may hang.
import test from 'node:test';
import assert from 'node:assert/strict';
const stores=new Map(),store=()=>{
  const held=new Map();
  return {async match(url) {const r=held.get(String(url));return r?r.clone():undefined;},async put(url,r) {held.set(String(url),r.clone());},
    async keys() {return [...held.keys()].map(url=>({url}));},async delete(url) {return held.delete(String(url?.url ?? url));}};
};
globalThis.caches={async open(name) {if (!stores.has(name)) stores.set(name,store());return stores.get(name);},async delete(name) {return stores.delete(name);}};
const {attachNet}=await import('./net.js'),{setVisit}=await import('./imagery-store.js'),{setTraveller}=await import('./hurry.js');
const {dateAbsences}=await import('./building-dates.js'),{attachPhotos,ImagerySource}=await import('./imagery.js'),{frameOf}=await import('./frame.js');
const {origin}=frameOf(44.9778,-93.265),signal=new AbortController().signal,still={x:0,z:0,vx:14,vz:0};
// The line to the network worker: asked, what was asked of it; years: does the catalogue answer, after ms; ago: how long ago the service last spoke to anybody.
const line=({after=Infinity,ago=()=>Infinity}={})=>{
  const port={asked:[],cancelled:0,postMessage(m) {
    if (m.cancel) {port.cancelled++;return;}
    if (m.spoke) {setTimeout(()=>port.onmessage({data:{id:m.id,ago:ago()}}),1);return;}
    port.asked.push(m);
    if (after<Infinity) setTimeout(()=>port.onmessage({data:{id:m.id,status:200,headers:[],body:JSON.stringify({features:[{attributes:{year:2022}}]})}}),after);
  }};
  attachNet(port);
  return port;
};
const blocks=stamp=>[0,1].map(i=>({bounds:[i*512,0,(i+1)*512,512],survey:'GeoPlatformNAIP',source:'naip',stamp:stamp+i}));
const tileOf=(b,box=[510,0,530,30])=>({imagery:{blockAt:i=>b[i]},origin,vectors:{buildings:[{id:'one',box}]},lidar:{year:2023,stats:{absentBuildings:['one']}},box});

test('a tile behind photographs that hang has its houses dated or not within three and a half seconds',async()=>{
  await setVisit('hung');setTraveller(still);
  const port=line(),t=performance.now(),b=blocks('hung'),both=[tileOf(b),tileOf(b)];
  assert.deepEqual(await Promise.all(both.map(tile=>dateAbsences(tile,signal))),[false,false],'it says what it lacks');
  const s=(performance.now()-t)/1000;
  assert.ok(s>3.3 && s<4.5,`${s.toFixed(1)} s`);
  assert.equal(both[0].imagery.yearOf(both[0].box),null);
  assert.equal(port.asked.length,2,'once for each photograph, however many tiles want it');
  assert.equal(port.cancelled,2,'and it does not stay in the line');
});

test('a year that comes later gives the tile made again what it would have had at once',async t=>{
  await setVisit('later');setTraveller(still);
  const b=blocks('later');line();
  assert.equal(await dateAbsences(tileOf(b),signal),false);
  const now=Date.now()+30000;
  t.mock.method(Date,'now',()=>now);
  line({after:5});
  const again=tileOf(b);
  assert.equal(await dateAbsences(again,signal,true),true);
  await setVisit('at once');
  const fresh=tileOf(blocks('at once'));
  assert.equal(await dateAbsences(fresh,signal),true);
  assert.equal(again.imagery.yearOf(again.box),2022);
  assert.equal(fresh.imagery.yearOf(fresh.box),2022);
});

test('a service that answers others is only slow: its year is waited for, and asked once',async()=>{
  await setVisit('slow line');setTraveller(still);
  const port=line({after:4500,ago:()=>200}),tile=tileOf(blocks('slow'));
  assert.equal(await dateAbsences(tile,signal),true);
  assert.equal(tile.imagery.yearOf(tile.box),2022);
  assert.equal(port.asked.length,2);assert.equal(port.cancelled,0);
});

test('a service left alone by the one who reads the photographs is not asked for a year either, but for a tile made again',async t=>{
  await setVisit('left alone');setTraveller(still);
  const photos={postMessage(m) {if (m.id) setTimeout(()=>photos.onmessage({data:{id:m.id,block:null,resting:{GeoPlatformNAIP:60000}}}),1);}};
  attachPhotos(photos);
  await new ImagerySource().block(0,0,origin,signal);
  const port=line({after:5}),b=blocks('alone'),began=performance.now();
  assert.equal(await dateAbsences(tileOf(b),signal),false);
  assert.ok(performance.now()-began<200);assert.equal(port.asked.length,0);
  assert.equal(await dateAbsences(tileOf(b),signal,true),true);assert.equal(port.asked.length,2);
  // Heard again, it is asked as ever.
  const back={postMessage(m) {if (m.id) setTimeout(()=>back.onmessage({data:{id:m.id,block:null,resting:{}}}),1);}};
  attachPhotos(back);
  await new ImagerySource().block(1,0,origin,signal);
  assert.equal(await dateAbsences(tileOf(blocks('back')),signal),true);
});
