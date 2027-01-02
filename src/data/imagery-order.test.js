import test from 'node:test';
import assert from 'node:assert/strict';

// The browser's shared store, as the workers see it (as in outage.test.js).
const stores=new Map();
const store=()=>{
  const held=new Map();
  return {async match(url) {const r=held.get(String(url));return r?r.clone():undefined;},async put(url,r) {held.set(String(url),r.clone());},
    async keys() {return [...held.keys()].map(url=>({url}));},async delete(url) {return held.delete(String(url?.url ?? url));}};
};
globalThis.caches={async open(name) {if (!stores.has(name)) stores.set(name,store());return stores.get(name);},async delete(name) {return stores.delete(name);}};
// Decoding: every picture is the same varied grey (no band left out, not blank).
globalThis.createImageBitmap=async ()=>({width:256,height:256,close() {}});
globalThis.OffscreenCanvas=class {
  constructor(w,h) {this.width=w;this.height=h;}
  getContext() {return {drawImage() {},getImageData(x,y,w,h) {
    const data=new Uint8ClampedArray(w*h*4);
    data.fill(60);data.fill(180,data.length/2);
    return {data};
  }};}
};
// The three servers, answering as each test says; every request is noted.
let asked=[],waiting={n:0},answer=()=>({status:200,ms:0});
const serverOf=url=>/basemap/.test(url)?'map':/geoplatform/.test(url)?'geo':/USGSNAIPImagery/.test(url)?'nmI':'nmP';
globalThis.fetch=async (url,{signal}={})=>{
  const who=serverOf(String(url)),band=new URL(url).searchParams.get('bandIds')?'cir':'rgb';
  asked.push(`${who} ${band}`);
  const {status,ms,version=''}=answer(who,band);
  const open=waiting;open.n++;
  try {await new Promise((done,fail)=>{const t=setTimeout(done,ms);signal?.addEventListener('abort',()=>{clearTimeout(t);fail(signal.reason);},{once:true});});} finally {open.n--;}
  return new Response(status===200?new Blob([`${who} ${band}${version}`],{type:'image/jpeg'}):'no',{status,headers:{'content-type':status===200?'image/jpeg':'text/plain'}});
};
const {frameOf,surveyKey}=await import('./frame.js');
const {heldPair,setVisit,currentVisit}=await import('./imagery-store.js');
const {origin}=frameOf(41.7508,-88.1535);
const signal=new AbortController().signal;

test('flight years settle by photo stamp across workers and mixed years stay unknown',async t=>{
  const {dateAbsences}=await import('./building-dates.js');
  const blocks=[0,1].map(i=>({bounds:[i*512,0,(i+1)*512,512],survey:'GeoPlatformNAIP',source:'naip',stamp:'flight-'+i}));
  const b={id:'one',box:[510,0,530,30]};
  const make=()=>({imagery:{blockAt:i=>blocks[i]},origin,vectors:{buildings:[b]},lidar:{year:2023,stats:{absentBuildings:['one']}}});
  let requests=0;
  t.mock.method(globalThis,'fetch',async url=>{
    const q=new URL(url);
    assert.equal(q.searchParams.get('spatialRel'),'esriSpatialRelIntersects');
    const first=JSON.parse(q.searchParams.get('geometry')).xmin===origin.centerLon;
    requests++;
    return Response.json({features:(first?[2022]:[2021,2022]).map(year=>({attributes:{year}}))});
  });
  const a=make(),other=make();
  await Promise.all([dateAbsences(a,signal),dateAbsences(other,signal)]);
  assert.equal(requests,2);
  for (const tile of [a,other]) {
    assert.equal(tile.imagery.yearOf([500,0,505,30]),2022);
    assert.equal(tile.imagery.yearOf(b.box),null);
  }
});
let n=0;
// A fresh copy of the worker module over the shared store.
const worker=async ()=>new (await import(`./imagery.js?worker-${++n}`)).ImagerySource();
const held=async (bx,bz)=>{
  const name=surveyKey(origin,bx,bz,512);
  const pair=await heldPair(`${name},pair,1024`,currentVisit(),'GeoPlatformNAIP');
  return [pair?.rgb?.from ?? null,pair?.cir?.from ?? null];
};

test('the preferred survey is taken however much faster the others are: they are never asked',async ()=>{
  await setVisit('a');asked=[];
  answer=who=>({status:200,ms:who==='geo'?400:0});
  await (await worker()).prepare(0,0,origin,signal);
  assert.deepEqual(await held(0,0),['GeoPlatformNAIP','GeoPlatformNAIP']);
  assert.deepEqual(asked.sort(),['geo cir','geo rgb']);
});

test('the first service is asked for the newest flight of a spot, for colour and infrared alike',async t=>{
  await setVisit('newest');
  const rules=[],real=globalThis.fetch;
  answer=()=>({status:200,ms:0});
  t.mock.method(globalThis,'fetch',(url,options)=>{rules.push(JSON.parse(new URL(url).searchParams.get('mosaicRule')));return real(url,options);});
  await (await worker()).prepare(31,17,origin,signal);
  assert.equal(rules.length,2);
  for (const r of rules) assert.deepEqual([r.sortField,r.sortValue,r.ascending,r.mosaicOperation],['year','0',false,'MT_FIRST']);
});

test('a different aligned origin reuses both bands only for the same ground',async()=>{
  await setVisit('aligned-first');
  answer=()=>({status:200});
  const other=frameOf(41.4,-88).origin;
  const [x,z]=origin.tile0.map((v,i)=>(v-other.tile0[i])/2);
  const first=await (await worker()).block(70,-50,origin,signal);
  await setVisit('aligned-return');
  asked=[];
  const second=await (await worker()).block(70+x,-50+z,other,signal);
  assert.deepEqual(asked,[]);
  assert.equal(second.stamp,first.stamp);
  assert.notDeepEqual(second.bounds,first.bounds);
  await (await worker()).prepare(70+x+1,-50+z,other,signal);
  assert.deepEqual(asked.sort(),['geo cir','geo rgb']);
});

// As if the photographs kept so far had been taken that many days ago.
const aged=async days=>{
  const kept=await caches.open('rebelsmith-photo-2');
  for (const {url} of await kept.keys()) {
    const r=await kept.match(url);
    await kept.put(url,new Response(await r.blob(),{headers:{...Object.fromEntries(r.headers),'x-at':String(Date.now()-days*864e5)}}));
  }
};

test('a refusal falls to the next in the fixed order, colour and infrared together, and is remembered for a week',async ()=>{
  await setVisit('b');asked=[];
  answer=who=>({status:who==='geo'?403:200,ms:0});
  await (await worker()).prepare(1,0,origin,signal);
  assert.deepEqual(await held(1,0),['USGSNAIPImagery','USGSNAIPImagery']);
  assert.ok(!asked.some(a=>a.startsWith('nmP')),'the third is not asked while the second answers');
  // The next visit shows the same place the same way, though the preferred survey answers again by now.
  await setVisit('c');asked=[];
  answer=()=>({status:200,ms:0});
  await (await worker()).prepare(1,0,origin,signal);
  assert.deepEqual(await held(1,0),['USGSNAIPImagery','USGSNAIPImagery']);
  assert.deepEqual(asked,[]);
  // After a week the preferred survey is asked again, and its answer kept for good.
  await aged(8);await setVisit('c2');
  assert.deepEqual(await held(1,0),[null,null],'a fallback photograph is not kept beyond its week');
  answer=()=>({status:200,ms:0});
  await (await worker()).prepare(1,0,origin,signal);
  assert.deepEqual(await held(1,0),['GeoPlatformNAIP','GeoPlatformNAIP']);
  await aged(80);await setVisit('d');
  assert.deepEqual(await held(1,0),['GeoPlatformNAIP','GeoPlatformNAIP'],'the preferred survey is kept for later visits');
});

test('colour from one server is never paired with infrared from another',async ()=>{
  await setVisit('e');asked=[];
  // GeoPlatform gives colour but its infrared keeps failing; The National Map's first gives both.
  answer=(who,band)=>({status:who==='geo' && band==='cir'?400:200,ms:0});
  await (await worker()).prepare(2,0,origin,signal);
  assert.deepEqual(await held(2,0),['USGSNAIPImagery','USGSNAIPImagery']);
});

test('a block reads which survey it is, for whatever is keyed by its photograph',async ()=>{
  await setVisit('f');
  answer=who=>({status:who==='geo'?503:200,ms:0});
  const source=await worker(),block=await source.block(3,0,origin,signal);
  assert.equal(block.source,'naip');
  assert.equal(block.survey,'USGSNAIPImagery');
  const {photoOf}=await import('../gen/ground/lots/grid.js');
  assert.match(photoOf(block),/^naip USGSNAIPImagery@[a-f0-9]{24}$/);
  answer=()=>({status:200,ms:0});
  await aged(8);await setVisit('g');
  assert.equal((await (await worker()).block(3,0,origin,signal)).survey,'GeoPlatformNAIP');
});

test('two local failures do not suppress the preferred server on other blocks, or for longer than a week',async ()=>{
  await setVisit('strikes');
  const source=await worker();
  answer=who=>({status:who==='nmP'?200:403});
  for (const bx of [4,5]) assert.equal((await source.block(bx,0,origin,signal)).survey,'USGSNAIPPlus');
  answer=()=>({status:200});
  assert.equal((await source.block(6,0,origin,signal)).survey,'GeoPlatformNAIP');
  await setVisit('soon');
  assert.equal((await source.block(4,0,origin,signal)).survey,'USGSNAIPPlus','a place looks the same when one comes back');
  await aged(8);await setVisit('recovered');
  assert.equal((await source.block(4,0,origin,signal)).survey,'GeoPlatformNAIP');
});

test('colour only from the first usable server survives scout preparation and a late worker',async ()=>{
  await setVisit('partial');
  answer=(_,band)=>({status:band==='cir'?403:200});
  await (await worker()).prepare(7,0,origin,signal);
  await setVisit('partial');
  asked=[];answer=()=>({status:200});
  const b=await (await worker()).block(7,0,origin,signal);
  assert.equal(b.source,'naip without infrared');
  assert.equal(b.survey,'GeoPlatformNAIP');
  assert.deepEqual(asked,[]);
  await setVisit('whole');
  assert.equal((await (await worker()).block(7,0,origin,signal)).source,'naip');
});

test('scout failure is retryable, a tile settles mosaic for its visit, a new visit can recover',async ()=>{
  await setVisit('outage');
  answer=who=>({status:who==='map'?200:503});
  const source=await worker();
  await assert.rejects(source.prepare(8,0,origin,signal),/503/);
  assert.equal((await source.block(8,0,origin,signal)).source,'basemap');
  asked=[];answer=()=>({status:200});
  assert.equal((await (await worker()).block(8,0,origin,signal)).survey,'basemap');
  assert.ok(asked.every(a=>a.startsWith('map')));
  await setVisit('after-outage');
  assert.equal((await source.block(8,0,origin,signal)).source,'naip');
});

test('a tile made again gets the photograph that should have come first, and so does everyone after it',async t=>{
  await setVisit('standin');
  answer=who=>({status:who==='geo'?503:200});
  const first=await (await worker()).block(19,0,origin,signal);
  assert.equal(first.survey,'USGSNAIPImagery');
  assert.equal(first.standin,true,'the tile says what it stands on');
  answer=()=>({status:200});asked=[];
  assert.equal((await (await worker()).block(19,0,origin,signal)).survey,'USGSNAIPImagery','another new tile agrees with its neighbour');
  assert.equal((await (await worker()).block(19,0,origin,signal,{again:true})).survey,'USGSNAIPImagery','it has only just been asked');
  assert.deepEqual(asked,[]);
  const later=Date.now()+60000;
  t.mock.method(Date,'now',()=>later);
  const second=await (await worker()).block(19,0,origin,signal,{again:true});
  assert.equal(second.survey,'GeoPlatformNAIP');assert.equal(second.standin,false);
  assert.deepEqual(asked,['geo rgb','geo cir'],'nothing else is asked');
  assert.equal((await (await worker()).block(19,0,origin,signal)).survey,'GeoPlatformNAIP');
  await setVisit('standin 2');
  assert.deepEqual(await held(19,0),['GeoPlatformNAIP','GeoPlatformNAIP']);
});

test('infrared that comes later is taken while the first service is still down, and is not the last word',async t=>{
  await setVisit('no infrared');
  answer=(who,band)=>({status:who==='nmI' && band==='rgb'?200:503});
  const first=await (await worker()).block(23,0,origin,signal);
  assert.equal(first.source,'naip without infrared');assert.equal(first.standin,true);
  answer=who=>({status:who==='geo'?503:200});
  let now=Date.now()+60000;
  t.mock.method(Date,'now',()=>now);
  const second=await (await worker()).block(23,0,origin,signal,{again:true});
  assert.equal(second.source,'naip');assert.equal(second.survey,'USGSNAIPImagery');assert.equal(second.standin,true);
  assert.equal((await (await worker()).block(23,0,origin,signal)).source,'naip','a tile made after it agrees');
  answer=()=>({status:200});now+=60000;
  assert.equal((await (await worker()).block(23,0,origin,signal,{again:true})).survey,'GeoPlatformNAIP');
});

test('separate legacy bands, even with conflicting provenance, cannot complete an atomic pair',async ()=>{
  const old=await caches.open('rebelsmith-photo-1'),current=await caches.open('rebelsmith-photo-2');
  const prefix=`https://photo.invalid/${surveyKey(origin,9,0,512)},`;
  await old.put(`https://photo.invalid/${origin.centerLat.toFixed(6)},${origin.centerLon.toFixed(6)},9,0,rgb,1024`,new Response('legacy'));
  await current.put(prefix+'cir,512',new Response('stale',{headers:{'x-from':'USGSNAIPPlus'}}));
  await setVisit('migration');
  assert.ok(!stores.has('rebelsmith-photo-1'));
  asked=[];answer=()=>({status:200});
  const source=await worker(),block=await source.block(9,0,origin,signal);
  assert.deepEqual(asked.sort(),['geo cir','geo rgb']);
  const url=prefix+'pair,1024',stored=await current.match(url);
  assert.equal(await stored.text(),'geo rgbgeo cir');
  await current.put(url,new Response('truncated',{headers:stored.headers}));
  await setVisit('repair');
  answer=()=>({status:200,version:'new'});
  const replacement=await (await worker()).block(9,0,origin,signal);
  assert.notEqual(replacement.stamp,block.stamp);
  assert.equal(replacement.survey,block.survey);
  asked=[];
  await setVisit('warm');
  assert.equal((await source.block(9,0,origin,signal)).stamp,replacement.stamp);
  assert.deepEqual(asked,[]);
});

test('cache write denial retains the complete fallback locally only within the visit',async t=>{
  await setVisit('quota');
  t.mock.method(await caches.open('rebelsmith-photo-2'),'put',async()=>{throw Error('quota');});
  answer=who=>({status:who==='geo'?403:200});
  await (await worker()).prepare(10,0,origin,signal);
  answer=()=>({status:200});
  assert.equal((await (await worker()).block(10,0,origin,signal)).survey,'USGSNAIPImagery');
  await setVisit('quota-retry');
  assert.equal((await (await worker()).block(10,0,origin,signal)).survey,'GeoPlatformNAIP');
});

test('cancellation commits neither a pair nor a miss, and request sizes have separate identities',async ()=>{
  await setVisit('cancel');
  const source=await worker(),controller=new AbortController();
  answer=()=>({status:200,ms:200});
  const job=source.prepare(11,0,origin,controller.signal);
  setTimeout(()=>controller.abort(),20);
  await assert.rejects(job,{name:'AbortError'});
  assert.deepEqual(await held(11,0),[null,null]);
  answer=()=>({status:200});
  assert.equal((await source.block(11,0,origin,signal,{size:256})).size,256);
  assert.deepEqual(await held(11,0),[null,null]);
  assert.equal((await source.block(11,0,origin,signal)).size,1024);
});

test('a preparation and a concurrent block reader agree even without Web Locks',async ()=>{
  await setVisit('local-lock');asked=[];
  answer=who=>({status:who==='geo'?403:200,ms:5});
  const source=await worker();
  const [,b]=await Promise.all([source.prepare(12,0,origin,signal),source.block(12,0,origin,signal)]);
  assert.equal(b.survey,'USGSNAIPImagery');
  assert.deepEqual(asked.sort(),['geo cir','geo rgb','nmI cir','nmI rgb']);
});

test('an old request finishing after reset cannot settle the new visit',async ()=>{
  const {agreedPair}=await import('./imagery-store.js');
  let started,finish;
  const ready=new Promise(resolve=>{started=resolve;}),reply=new Promise(resolve=>{finish=resolve;});
  await setVisit('old');
  const job=agreedPair('delayed','preferred',()=>{started();return reply;},signal,()=>true);
  await ready;
  await setVisit('new');
  finish({rgb:Object.assign(new Blob(['old']),{from:'backup'}),cir:null});
  await job;
  assert.equal(await heldPair('delayed','new','preferred'),null);
  assert.equal((await heldPair('delayed','old','preferred')).rgb.from,'backup');
});

test('a delayed tile request from a previous visit is refused by the scout',async ()=>{
  const {servePhotos}=await import('./imagery.js');
  const port={postMessage(m){this.reply=m;}};
  await setVisit('new-place');
  servePhotos(port,()=>assert.fail('old request reached the new source'));
  await port.onmessage({data:{id:17,visit:'old-place'}});
  assert.equal(port.reply.id,17);
  assert.match(port.reply.error,/previous visit/);
});

test('an undecodable or blank image falls through before it can be kept',async t=>{
  await setVisit('blank');
  const original=globalThis.createImageBitmap;
  t.mock.method(globalThis,'createImageBitmap',async blob=>{
    const text=await blob.text();
    if (text==='geo rgb') throw Error('invalid image');
    return {...await original(blob),blank:text==='nmI cir'};
  });
  const canvas=globalThis.OffscreenCanvas;
  t.mock.method(canvas.prototype,'getContext',function(){
    let blank=false;
    return {drawImage(b){blank=b.blank;},getImageData(x,y,w,h){
      const data=new Uint8ClampedArray(w*h*4);
      data.fill(60);if (!blank) data.fill(180,data.length/2);
      return {data};
    }};
  });
  answer=()=>({status:200});
  assert.equal((await (await worker()).block(13,0,origin,signal)).survey,'USGSNAIPPlus');
  assert.deepEqual(await held(13,0),['USGSNAIPPlus','USGSNAIPPlus']);
});

test('preparation, concurrent clients and crown reading share one decode per NAIP band',async t=>{
  await setVisit('one-decode');
  answer=()=>({status:200});
  const {ImagerySource,servePhotos}=await import('./imagery.js');
  const source=new ImagerySource(),decode=t.mock.method(globalThis,'createImageBitmap');
  await source.prepare(17,2,origin,signal);
  const replies=[],port={postMessage(m,transfer) {
    assert.equal(transfer.length,2);
    replies.push(structuredClone(m,{transfer}).block);
    assert.equal(m.block.rgb.byteLength,0);
    assert.equal(m.block.cir.byteLength,0);
  }};
  servePhotos(port,()=>({imagery:source}));
  await Promise.all([1,2].map(id=>port.onmessage({data:{id,visit:currentVisit(),bx:17,bz:2,origin}})));
  const held=source.retained(17,2,origin);
  assert.equal(decode.mock.callCount(),2);
  for (const b of replies) for (const band of ['rgb','cir']) {
    assert.ok(held[band].byteLength);
    assert.deepEqual(b[band],held[band]);
  }
});

test('cached survey stamps must agree with the current visit, even when a preferred pair exists',async()=>{
  const {ImagerySource,samePhotos}=await import('./imagery.js');
  const blocks=new ImagerySource();
  await setVisit('old-backup');
  answer=who=>({status:who==='geo'?403:200});
  const backup=await blocks.block(24,0,origin,signal);
  assert.ok(await samePhotos([backup],origin));
  await setVisit('soon-after');
  assert.ok(await samePhotos([backup],origin),'a tile made of a remembered fallback stands');
  await aged(8);await setVisit('new-preferred');
  assert.equal(await samePhotos([backup],origin),false);
  answer=()=>({status:200});
  const good=await blocks.block(24,0,origin,signal);
  assert.equal(await samePhotos([backup],origin),false);
  await setVisit('reload');
  assert.ok(await samePhotos([good],origin));
  assert.equal(await samePhotos([{...good,stamp:'another flight'}],origin),false);
});

test('a photograph given up at speed settles nothing: the mosaic stands in once, and the photograph is asked for again',async t=>{
  const {setTraveller}=await import('./hurry.js'),clock=performance.now.bind(performance);
  t.after(()=>setTraveller({x:0,z:0,vx:0,vz:0}));
  // Seconds go by twenty times as fast, and one drives at the block at 40 m/s while the servers think.
  t.mock.method(performance,'now',()=>clock()*20);
  setTraveller({x:40*512-100,z:256,vx:40,vz:0});
  await setVisit('speed');
  answer=who=>({status:200,ms:who==='map'?0:4000});
  const source=await worker(),block=await source.block(40,0,origin,signal);
  assert.equal(block.source,'basemap');
  assert.ok(block.late,'the tile made of it is made again when there is time');
  assert.deepEqual(await held(40,0),[null,null]);
  await source.prepare(40,0,origin,signal);
  assert.deepEqual(await held(40,0),[null,null],'nor does fetching ahead settle on it');
  setTraveller({x:0,z:0,vx:0,vz:0});
  answer=()=>({status:200});
  assert.equal((await source.block(40,0,origin,signal)).survey,'GeoPlatformNAIP');
});

test('a photograph is given up for the tile about to be reached, wherever the block lies, and not for one made again',async t=>{
  const {setTraveller}=await import('./hurry.js'),clock=performance.now.bind(performance);
  t.after(()=>setTraveller({x:0,z:0,vx:0,vz:0}));
  t.mock.method(performance,'now',()=>clock()*20);
  const x=44*512;
  setTraveller({x:x-100,z:128,vx:14,vz:0});
  await setVisit('town');
  answer=who=>({status:200,ms:who==='map'?0:2500});
  const source=await worker(),next=[x,0,x+256,256],beyond=[x+1024,0,x+1280,256];
  const [near,far,again]=await Promise.all([
    source.block(46,0,origin,signal,{box:next}), // a block far off, read for the next tile
    source.block(44,0,origin,signal,{box:beyond}), // the block ahead, read for a tile far off
    source.block(44,3,origin,signal,{box:next,again:true}),
  ]);
  assert.ok(near.late);
  assert.equal(near.source,'basemap');
  assert.ok(!far.late);
  assert.equal(far.source,'naip');
  assert.ok(!again.late,'it stands already');
});

test('a service that stands in for the first is waited for less long, unless a tile is made again on it',async()=>{
  const {patienceWith,PREFERRED}=await import('./imagery.js');
  assert.ok(patienceWith({name:PREFERRED},false)>30000,'slow is not down');
  assert.ok(patienceWith({name:'USGSNAIPPlus'},false)<20000);
  assert.equal(patienceWith({name:'USGSNAIPPlus'},true),patienceWith({name:PREFERRED},false));
});

// Time by hand: every wait runs in steps of half a second. While no request is out the machine is at work itself (reading, hashing), however long
// it takes on a busy day: that is let finish before the clock goes on.
const pause=setTimeout;
const slowly=async (t,job)=>{
  t.mock.timers.enable({apis:['setTimeout']});
  t.mock.method(AbortSignal,'timeout',limit=>{const c=new AbortController();setTimeout(()=>c.abort(new DOMException('time is up','TimeoutError')),limit);return c.signal;});
  waiting={n:0}; // what an earlier test left unanswered does not count
  let over=false,ms=0;
  const start=performance.now();let at=0;
  t.mock.method(performance,'now',()=>start+at);
  const done=job().then(value=>({value}),error=>({error})).finally(()=>{over=true;});
  for (;!over && ms<200000;ms+=500) {
    at+=500;t.mock.timers.tick(500);await new Promise(setImmediate);await new Promise(setImmediate);
    // Real time for the work between two answers, also while a service that never answers is being waited for.
    // On a busy computer the work takes longer: a pause that ends late is not counted, or this clock would run ahead of it.
    for (let i=0,late=0;i<(waiting.n?2:20) && !over && (i<2 || !waiting.n);i++) {
      const from=process.hrtime.bigint();
      await new Promise(done=>pause(done,5));
      if (Number(process.hrtime.bigint()-from)>25e6 && late++<20) i--;
    }
  }
  t.mock.timers.reset();performance.now.mock?.restore();
  return {...await done,ms};
};
test('a slow service that stands in is kept waiting beside the next one, and the first whole pair is taken',async t=>{
  await setVisit('beside');asked=[];
  answer=who=>who==='geo'?{status:403,ms:0}:{status:200,ms:who==='nmI'?26000:60000};
  const source=await worker(),{value,ms}=await slowly(t,()=>source.block(41,3,origin,signal));
  assert.equal(value.source,'naip');
  assert.equal(value.survey,'USGSNAIPImagery','what it had begun was not thrown away');
  assert.ok(ms>=26000 && ms<30000,`${ms}`);
  assert.equal(asked.filter(a=>a==='nmI rgb').length,1,'nor asked twice');
  assert.ok(asked.includes('nmP cir'),'the next was asked meanwhile');
  assert.equal(value.standin,true);
});
test('a first service that says nothing is not waited for alone: the next is asked beside it; one that answers in its usual time is asked alone',async t=>{
  await setVisit('silent');asked=[];
  answer=who=>({status:200,ms:who==='geo'?900000:2000});
  const silent=await slowly(t,async()=>(await worker()).block(47,3,origin,signal));
  assert.equal(silent.value.survey,'USGSNAIPImagery');assert.equal(silent.value.source,'naip');assert.equal(silent.value.standin,true);
  assert.ok(silent.ms>=10000 && silent.ms<=11500,`${silent.ms}`);
  assert.ok(!asked.some(a=>a.startsWith('nmP')));
  await setVisit('usual');asked=[];
  answer=who=>({status:200,ms:who==='geo'?3900:0});
  const usual=await slowly(t,async()=>(await worker()).block(49,3,origin,signal));
  assert.equal(usual.value.survey,'GeoPlatformNAIP');
  assert.deepEqual([...new Set(asked)].sort(),['geo cir','geo rgb'],'and nobody else');
});
test('one block tries the next service, and the others follow only when the first is still quiet then',async t=>{
  const many=(source,at)=>Promise.all([0,1,2,3,4].map(i=>source.block(61+2*i,at,origin,signal)));
  // It answers all at once after nine seconds (a computer that stalled): only the one block's pair was asked of the next.
  await setVisit('stall');asked=[];
  answer=who=>({status:200,ms:who==='geo'?9000:2000});
  const west={geo:[],nm:[]},fetched=globalThis.fetch;
  globalThis.fetch=(url,o)=>{const who=serverOf(String(url)).slice(0,2)==='nm'?'nm':'geo';west[who].push(Number(new URL(url).searchParams.get('bbox').split(',')[0]));return fetched(url,o);};
  const stall=await slowly(t,async()=>many(await worker(),3));
  globalThis.fetch=fetched;
  assert.deepEqual([...new Set(west.nm)],[Math.max(...west.geo)],'the block farthest from the player');
  assert.ok(stall.value.every(b=>b.survey==='GeoPlatformNAIP'));
  assert.equal(asked.filter(a=>a.startsWith('nm')).length,2,asked.join());
  // It never answers: the others follow as soon as the one has its pair, and the blocks after them do not wait at all.
  await setVisit('never');asked=[];
  answer=who=>({status:200,ms:who==='geo'?900000:2000});
  const source=await worker(),never=await slowly(t,()=>many(source,7));
  assert.deepEqual(never.value.map(b=>b.survey),Array(5).fill('USGSNAIPImagery'),`${never.ms} ${asked}`);
  assert.ok(never.ms>=12000 && never.ms<=14500,`${never.ms}`);
  const later=await slowly(t,()=>source.block(81,7,origin,signal));
  assert.equal(later.value.survey,'USGSNAIPImagery');assert.ok(later.ms<=3000,`${later.ms}`);
});
test('a silent service that is heard again is waited for again, by nobody\'s being asked twice',async t=>{
  await setVisit('back');asked=[];
  answer=who=>({status:200,ms:who==='geo'?12000:2000});
  const source=await worker();
  const {value}=await slowly(t,async()=>{
    const first=await source.block(91,3,origin,signal);
    await new Promise(done=>setTimeout(done,8000));
    asked=[];answer=()=>({status:200,ms:3000});
    return [first,await source.block(93,3,origin,signal)];
  });
  assert.deepEqual(value.map(b=>b.survey),['USGSNAIPImagery','GeoPlatformNAIP']);
  assert.ok(!asked.some(a=>a.startsWith('nm')),asked.join());
});
test('what the first service sends after the next one has been taken is thrown away whole: colour and infrared are of one service',async t=>{
  // Its colour is in time, its infrared is not; the next one brings both.
  await setVisit('late half');asked=[];
  answer=(who,band)=>({status:200,ms:who!=='geo'?2000:band==='rgb'?1000:12000});
  const {value}=await slowly(t,async()=>(await worker()).block(51,3,origin,signal));
  assert.equal(value.source,'naip');assert.equal(value.survey,'USGSNAIPImagery');
  const pair=await heldPair(`${surveyKey(origin,51,3,512)},pair,1024`,currentVisit(),'GeoPlatformNAIP');
  assert.deepEqual([pair.rgb.from,pair.cir.from],['USGSNAIPImagery','USGSNAIPImagery']);
  assert.equal(await pair.rgb.text(),'nmI rgb');assert.equal(await pair.cir.text(),'nmI cir');
});
test('how long the first service is waited for alone follows how long it lately took, within bounds',async()=>{
  const {besideFirst}=await import('./imagery.js');
  assert.equal(besideFirst([]),8000);
  assert.equal(besideFirst([900,1800,1200]),8000);
  assert.equal(besideFirst([6000,7000,800]),12000);
  assert.equal(besideFirst([30000,40000]),19000);
});
test('where the later one is there first it is taken for now, and the tile made again ends on the earlier one',async t=>{
  await setVisit('later-first');
  answer=who=>who==='geo'?{status:403,ms:0}:{status:200,ms:who==='nmI'?36000:3000};
  const first=await slowly(t,async()=>(await worker()).block(43,3,origin,signal));
  assert.equal(first.value.survey,'USGSNAIPPlus');
  assert.equal(first.value.source,'naip');
  assert.ok(first.ms<25000,`${first.ms}`);
});
test('services that hang are given up no later than one after the other, and colour alone is the last resort',async t=>{
  await setVisit('hang');
  answer=(who,band)=>who==='geo'?{status:400,ms:0}:who==='map'?{status:200,ms:0}:{status:200,ms:who==='nmI' && band==='rgb'?2000:900000};
  const {value,ms}=await slowly(t,async()=>(await worker()).block(45,3,origin,signal));
  assert.equal(value.source,'naip without infrared');
  assert.ok(ms<=39000,`${ms}`);
});

test('a far patch reads the photograph of its tiles: two pictures of one service, kept, and nothing of another year',async ()=>{
  const {widePhoto}=await import('./imagery.js'),box=[2048,1024,3072,2048];
  await setVisit('wide');asked=[];answer=()=>({status:200,ms:0});
  const four=await widePhoto(box,origin,signal);
  assert.deepEqual(asked.slice().sort(),['geo cir','geo rgb']);
  assert.deepEqual(four.map(b=>b.key),['4,2','5,2','4,3','5,3'],'the squares its tiles stand on');
  const {imagerySampler}=await import('./imagery.js'),im=imagerySampler(four);
  for (const x of [2048,2048.2,3071.9]) for (const z of [1024,2047.9]) assert.ok(im.color(x,z).every(Number.isFinite) && Number.isFinite(im.ndvi(x,z)),'read to its very edge');
  assert.ok(four.every(b=>b.source==='naip' && b.size===512 && !b.masked));
  await setVisit('wide again');asked=[];
  assert.ok(await widePhoto(box,origin,signal));
  assert.deepEqual(asked,[],'the next visit reads the same');
  asked=[];answer=who=>({status:who==='geo'?403:200,ms:0});
  await assert.rejects(widePhoto([4096,1024,5120,2048],origin,signal));
  assert.ok(asked.length && asked.every(a=>a.startsWith('geo')),'no other service is asked');
  const n=asked.length;
  await assert.rejects(widePhoto([4096,1024,5120,2048],origin,signal));
  assert.equal(asked.length,n,'settled for this visit');
  await setVisit('wide after');answer=()=>({status:200,ms:0});
  assert.ok(await widePhoto([4096,1024,5120,2048],origin,signal));
});

// The last test here: from now on everything is asked through a network worker.
test('a service is not called silent because this worker was too busy to hear it',async t=>{
  const {attachNet}=await import('./net.js');
  let heldBack=0,spoke=null,began=0;
  const port={postMessage(m) {
    const say=data=>{const late=Math.max(0,began+heldBack-performance.now());setTimeout(()=>port.onmessage({data:{id:m.id,...data}}),late);};
    if (m.cancel) return;
    // The network worker knows when the service last spoke, whoever is late in hearing it.
    if (m.spoke) {setTimeout(()=>port.onmessage({data:{id:m.id,ago:spoke===null?Infinity:performance.now()-spoke}}),100);return;}
    port.onmessage({data:{id:m.id,sent:true}});
    fetch(m.url).then(async r=>{if (/geoplatform/.test(m.url)) spoke=performance.now();say({status:r.status,headers:[...r.headers],body:await r.arrayBuffer()});});
  }};
  attachNet(port);
  const one=async (name,x,geo,late)=>{
    await setVisit(name);asked=[];spoke=null;heldBack=late;answer=who=>({status:200,ms:who==='geo'?geo:2000});
    const source=await worker(),got=await slowly(t,()=>{began=performance.now();return source.block(x,11,origin,signal);});
    return {...got,others:asked.filter(a=>a.startsWith('nm')).length};
  };
  const busy=await one('busy',61,6000,11000);
  assert.equal(busy.value.survey,'GeoPlatformNAIP');assert.equal(busy.others,0,'it spoke after six seconds; this worker heard it after eleven');
  const mute=await one('mute',63,900000,0);
  assert.equal(mute.value.survey,'USGSNAIPImagery');assert.equal(mute.others,2);
  assert.ok(mute.ms>=10000 && mute.ms<=12000,`${mute.ms}`);
});
