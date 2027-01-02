// The photo services refuse, or say nothing at all, while the player waits behind the loading screen: a route of blocks is had all the same,
// and soon. The clock here is not the real one: it only moves on when everybody waits, to the next moment somebody waits for, so that what
// the computer itself takes does not count.
import nodeTest from 'node:test';
import assert from 'node:assert/strict';

const stores=new Map();
const store=()=>{
  const held=new Map();
  return {async match(url) {const r=held.get(String(url));return r?r.clone():undefined;},async put(url,r) {held.set(String(url),r.clone());},
    async keys() {return [...held.keys()].map(url=>({url}));},async delete(url) {return held.delete(String(url?.url ?? url));}};
};
globalThis.caches={async open(name) {if (!stores.has(name)) stores.set(name,store());return stores.get(name);},async delete(name) {return stores.delete(name);}};
globalThis.createImageBitmap=async ()=>({width:256,height:256,close() {}});
globalThis.OffscreenCanvas=class {
  constructor(w,h) {this.width=w;this.height=h;}
  getContext() {return {drawImage() {},getImageData(x,y,w,h) {const data=new Uint8ClampedArray(w*h*4);data.fill(60);data.fill(180,data.length/2);return {data};}};}
};
const realLater=setTimeout,realStart=Date.now();
let time=0,ids=0;
const timers=new Map();
performance.now=()=>time;
Date.now=()=>realStart+time;
globalThis.setTimeout=(f,ms=0,...a)=>{timers.set(++ids,{at:time+ms,run:()=>f(...a)});return ids;};
globalThis.setInterval=(f,ms,...a)=>{timers.set(++ids,{at:time+ms,every:ms,run:()=>f(...a)});return ids;};
globalThis.clearTimeout=globalThis.clearInterval=id=>{timers.delete(id);};
AbortSignal.timeout=ms=>{const c=new AbortController();setTimeout(()=>c.abort(new DOMException('The operation was aborted due to timeout','TimeoutError')),ms);return c.signal;};
/** What a job brings, while the clock goes on. */
async function during(job) {
  let over=false;
  const end=Promise.resolve(job).finally(()=>{over=true;});
  end.catch(()=>{});
  while (!over) {
    // All that needs no clock first: the store, the pictures, the stamps.
    for (let i=0;i<40 && !over;i++) await new Promise(done=>setImmediate(done));
    await new Promise(done=>realLater(done,2));
    for (let i=0;i<40 && !over;i++) await new Promise(done=>setImmediate(done));
    if (over) break;
    if (!timers.size) continue;
    // (What falls within a third of a second goes together: on a busy computer every turn of this loop takes its time.)
    time=Math.max(time,Math.min(...[...timers.values()].map(t=>t.at))+300);
    for (const [id,t] of [...timers].sort((a,b)=>a[1].at-b[1].at)) if (t.at<=time && timers.has(id)) {if (t.every) t.at=time+t.every;else timers.delete(id);t.run();}
  }
  return end;
}
const test=(name,f)=>nodeTest(name,t=>during(f(t)));
// answer(who) -> {status, s: after how many seconds}; s Infinity: nothing is ever heard.
const when=[];
let asked=[],answer=()=>({status:200,s:0});
globalThis.fetch=async (url,{signal}={})=>{
  const who=/basemap/.test(url)?'map':/geoplatform/.test(url)?'geo':/USGSNAIPImagery/.test(url)?'nmI':'nmP',{status,s}=answer(who);
  asked.push(who);when.push(who+'@'+(time/1000).toFixed(1));
  await new Promise((done,fail)=>{
    const t=s<Infinity?setTimeout(done,s*1000):null;
    signal?.addEventListener('abort',()=>{clearTimeout(t);fail(signal.reason);},{once:true});
  });
  return new Response(status===200?new Blob([who],{type:'image/jpeg'}):'no',{status,headers:{'content-type':status===200?'image/jpeg':'text/plain'}});
};
const {frameOf}=await import('./frame.js'),{setVisit}=await import('./imagery-store.js'),{setTraveller}=await import('./hurry.js');
const SMALL={size:64}; // (small pictures: only the waiting is measured)
const {origin}=frameOf(44.9778,-93.265),signal=new AbortController().signal,still={x:0,z:0,vx:0,vz:0},waits={...still,waited:true,owed:true};
let n=0;
const worker=async ()=>new (await import(`./imagery.js?down-${++n}`)).ImagerySource();
/** A route: the blocks of its first tiles at once, then, as each tile comes to know its streets, three more one after the other. */
async function route(source,at) {
  const t=performance.now(),first=await Promise.all([0,1,2,3].map(i=>source.block(at+i,0,origin,signal,SMALL))),rest=[];
  const begun=(performance.now()-t)/1000;
  for (const i of [4,5,6]) rest.push(await source.block(at+i,0,origin,signal,SMALL));
  return {blocks:[...first,...rest],begun,all:(performance.now()-t)/1000};
}
const surveys=r=>[...new Set(r.blocks.map(b=>b.survey))].join();

test('every photo service refuses, each after ten seconds: the route stands on the mosaic within twenty',async()=>{
  await setVisit('refused');setTraveller(waits);asked=[];
  answer=who=>who==='map'?{status:200,s:.2}:{status:504,s:10};
  const source=await worker(),r=await route(source,0);
  assert.equal(surveys(r),'basemap');
  assert.ok(r.begun<20,`first tiles after ${r.begun.toFixed(1)} s`);
  assert.ok(r.all<r.begun+6,`the others ${(r.all-r.begun).toFixed(1)} s later: a service that is down is not waited for block by block`);
  assert.ok(r.blocks.every(b=>b.standin),'each is made again out of sight once a photograph is to be had');
});

test('nothing at all is heard from any photo service: the same, and they are left alone for a while',async()=>{
  await setVisit('silent');setTraveller(waits);asked=[];
  answer=who=>who==='map'?{status:200,s:.2}:{status:200,s:Infinity};
  const source=await worker(),r=await route(source,10);
  assert.equal(surveys(r),'basemap');
  assert.ok(r.begun<20,`first tiles after ${r.begun.toFixed(1)} s`);
  assert.ok(r.all<r.begun+6,`the others ${(r.all-r.begun).toFixed(1)} s later`);
  assert.ok(asked.filter(a=>a==='geo').length<=8,'asked for the first four blocks, and not again for each further one');
});

test('the first service answers after nine seconds and the next is dead: its photographs are waited for and taken',async()=>{
  await setVisit('slow');setTraveller(waits);asked=[];
  answer=who=>who==='geo'?{status:200,s:9}:who==='map'?{status:200,s:.2}:{status:504,s:10};
  const r=await route(await worker(),20);
  assert.equal(surveys(r),'GeoPlatformNAIP');
  assert.ok(r.begun<13,`first tiles after ${r.begun.toFixed(1)} s`);
  assert.ok(r.blocks.every(b=>!b.standin && !b.degraded));
});

test('a service that has just answered is slow, not down: it may take twenty-five seconds and no other is asked meanwhile',async()=>{
  await setVisit('busy evening');setTraveller(waits);
  const source=await worker();
  answer=()=>({status:200,s:1});
  await source.block(30,0,origin,signal,SMALL);
  asked=[];answer=who=>({status:200,s:who==='geo'?25:0});
  // (It answers something else meanwhile, as a busy service does.)
  const [block]=await Promise.all([source.block(31,0,origin,signal,SMALL),new Promise(done=>setTimeout(()=>{const was=answer;answer=()=>({status:200,s:1});done(source.block(32,0,origin,signal,SMALL).then(()=>{answer=was;}));},12000))]);
  assert.equal(block.survey,'GeoPlatformNAIP');assert.equal(block.standin,false);
  assert.deepEqual([...new Set(asked)],['geo'],when.join(' '));
});

test('the first says nothing and the second answers: its photograph is taken, and for the next blocks at once',async()=>{
  await setVisit('second');setTraveller(waits);asked=[];
  answer=who=>who==='geo'?{status:200,s:Infinity}:{status:200,s:1};
  const r=await route(await worker(),40);
  assert.equal(surveys(r),'USGSNAIPImagery');
  assert.ok(r.begun<20 && r.all<r.begun+9,`${r.begun.toFixed(1)} s, all ${r.all.toFixed(1)} s`);
  assert.ok(r.blocks.every(b=>b.standin),'and is no last word');
});

test('even the mosaic is dead: the tiles are told so within half a minute, and are made without',async()=>{
  await setVisit('nothing');setTraveller(waits);
  answer=()=>({status:503,s:5});
  const source=await worker(),t=performance.now();
  await assert.rejects(source.block(50,0,origin,signal,SMALL),/neither photograph nor mosaic/);
  assert.ok((performance.now()-t)/1000<30);
});

test('the photographs are back later: a tile made again has the right one, and so has every block after it',async()=>{
  await setVisit('back');setTraveller(waits);
  answer=who=>who==='map'?{status:200,s:.2}:{status:504,s:0};
  const source=await worker(),r=await route(source,60);
  assert.equal(surveys(r),'basemap');
  setTraveller(still);answer=()=>({status:200,s:.5});
  await new Promise(done=>setTimeout(done,40000));
  assert.equal((await source.block(60,0,origin,signal,SMALL)).survey,'basemap','a tile beside it that is only now made reads what its neighbour read');
  const again=await source.block(60,0,origin,signal,{...SMALL,again:true});
  assert.equal(again.survey,'GeoPlatformNAIP');assert.equal(again.standin,false);
  asked=[];
  assert.equal((await source.block(68,0,origin,signal,SMALL)).survey,'GeoPlatformNAIP','having answered, it is asked first again');
});

test('the first service is silent, is left alone for a minute, and answers again: a player still waiting gets its photographs',async()=>{
  await setVisit('a minute later');setTraveller(waits);
  const source=await worker();
  answer=who=>who==='geo'?{status:200,s:Infinity}:{status:200,s:1};
  await route(source,80);
  answer=()=>({status:200,s:1});asked=[];
  await source.block(87,0,origin,signal,SMALL);
  assert.ok(!asked.includes('geo'),'still left alone');
  await new Promise(done=>setTimeout(done,62000));
  asked=[];
  const block=await source.block(88,0,origin,signal,SMALL);
  assert.equal(block.survey,'GeoPlatformNAIP');assert.equal(block.standin,false);
  assert.deepEqual(asked,['geo','geo'],'and nobody else is asked');
});

for (const [how,bad,at] of [['refuses',{status:504,s:3},250],['says nothing for',{status:200,s:Infinity},260]])
  test(`a service that works ${how} one block: it is asked for the next all the same`,async()=>{
    await setVisit('one slip '+how);setTraveller(waits);
    const source=await worker(),good=()=>({status:200,s:1});
    answer=good;
    await source.block(at,0,origin,signal,SMALL);
    await new Promise(done=>setTimeout(done,40000)); // (long enough that it does not count as having just answered)
    answer=who=>who==='geo'?bad:good();
    assert.equal((await source.block(at+1,0,origin,signal,SMALL)).survey,'USGSNAIPImagery');
    answer=good;asked=[];
    assert.equal((await source.block(at+2,0,origin,signal,SMALL)).survey,'GeoPlatformNAIP');
    assert.deepEqual(asked,['geo','geo']);
  });

test('a service that has answered and then falls silent holds up the blocks after it once, and no more',async()=>{
  await setVisit('falls silent');setTraveller(waits);
  const source=await worker();
  answer=()=>({status:200,s:1});
  await source.block(95,0,origin,signal,SMALL);
  answer=who=>who==='map'?{status:200,s:.2}:{status:200,s:Infinity};
  const r=await route(source,100);
  assert.equal(surveys(r),'basemap');
  // (Its two sisters are asked only once it is known to be silent: theirs is the second wait.)
  assert.ok(r.begun<32 && r.all<r.begun+22,`${r.begun.toFixed(1)} s, all ${r.all.toFixed(1)} s`);
});

test('all is well: of each block colour and infrared are asked of the first service, once, and nothing else of anybody',async()=>{
  await setVisit('well');setTraveller(waits);asked=[];
  answer=()=>({status:200,s:3});
  const source=await worker(),t=performance.now(),blocks=await Promise.all(Array.from({length:48},(_,i)=>source.block(110+i,0,origin,signal,SMALL)));
  assert.equal(asked.length,96);assert.ok(asked.every(a=>a==='geo'));
  assert.ok(blocks.every(b=>b.survey==='GeoPlatformNAIP' && !b.standin && !b.degraded));
  assert.ok((performance.now()-t)/1000<12,'twenty blocks at a time, three seconds each');
});

test('a busy evening, twenty seconds a picture, and more blocks than are asked for at once: none of them is given up while it waits in line',async()=>{
  await setVisit('long line');setTraveller(waits);asked=[];
  let k=0;
  answer=who=>({status:200,s:who==='geo'?k++<4?2:18:60});
  const source=await worker(),blocks=await Promise.all(Array.from({length:48},(_,i)=>source.block(170+i,0,origin,signal,SMALL)));
  assert.deepEqual([...new Set(blocks.map(b=>b.survey))],['GeoPlatformNAIP']);
  assert.equal(asked.filter(a=>a==='map').length,0);
});

test('one square of the mosaic is refused among good ones: it is asked for again, as it always was',async()=>{
  await setVisit('mosaic slip');setTraveller(waits);
  let slips=1;
  const source=await worker();
  answer=who=>who==='map'?{status:200,s:.2}:{status:504,s:0};
  await source.block(230,0,origin,signal,SMALL);
  answer=who=>who==='map' && slips-->0?{status:503,s:.1}:who==='map'?{status:200,s:.2}:{status:504,s:0};
  assert.equal((await source.block(240,0,origin,signal,SMALL)).survey,'basemap');
});

test('on the way, a service that has failed six times running is passed over for a minute, then asked again',async()=>{
  await setVisit('driving');setTraveller(still);
  const source=await worker();
  answer=who=>({status:who==='geo'?503:200,s:0});
  for (const i of [70,71,72]) assert.equal((await source.block(i,0,origin,signal,SMALL)).survey,'USGSNAIPImagery');
  asked=[];
  assert.equal((await source.block(73,0,origin,signal,SMALL)).standin,true);
  assert.ok(!asked.includes('geo'));
  answer=()=>({status:200,s:0});
  await new Promise(done=>setTimeout(done,61000));
  assert.equal((await source.block(74,0,origin,signal,SMALL)).survey,'GeoPlatformNAIP');
});

// Behind the loading screen and on the way the services are asked differently, but what is known of them is one thing.
test('found silent behind the loading screen, a service holds up nobody on the way either, and the other way round',async()=>{
  const silent=who=>who==='map'?{status:200,s:.2}:{status:200,s:Infinity};
  await setVisit('one record');setTraveller(waits);answer=silent;
  const source=await worker();
  await route(source,300);
  setTraveller(still);asked=[];
  let t=performance.now();
  assert.equal((await source.block(308,0,origin,signal,SMALL)).survey,'basemap');
  assert.ok((performance.now()-t)/1000<3,'on the way nobody waits for it again');
  assert.ok(asked.every(a=>a==='map'),asked.join());
  await setVisit('the other way');answer=who=>who==='geo'?{status:200,s:Infinity}:{status:200,s:1};
  const other=await worker();
  assert.equal((await other.block(310,0,origin,signal,SMALL)).survey,'USGSNAIPImagery');
  setTraveller(waits);asked=[];t=performance.now();
  assert.equal((await other.block(311,0,origin,signal,SMALL)).survey,'USGSNAIPImagery');
  assert.ok((performance.now()-t)/1000<3);
  assert.ok(!asked.includes('geo'),asked.join());
});

test('on the way, with a service that answers, two pictures a block are asked of the first and nothing of anybody else',async()=>{
  await setVisit('well on the way');setTraveller({...still,vx:14});asked=[];
  let k=0;answer=()=>({status:200,s:1+k++*7%5});
  const source=await worker(),blocks=await Promise.all(Array.from({length:48},(_,i)=>source.block(330+i,0,origin,signal,SMALL)));
  assert.equal(asked.length,96);assert.ok(asked.every(a=>a==='geo'));
  assert.ok(blocks.every(b=>b.survey==='GeoPlatformNAIP' && !b.standin && !b.degraded));
});

test('ground made on the mosaic because the player was there first is made again with its photograph',async()=>{
  await setVisit('made again');
  const x=400*512,tile=[x,0,x+256,256];
  setTraveller({x:x-60,z:128,vx:14,vz:0});answer=who=>({status:200,s:who==='map'?.2:20});
  const source=await worker(),t=performance.now(),first=await source.block(400,0,origin,signal,{...SMALL,box:tile});
  assert.ok((performance.now()-t)/1000<9);
  assert.equal(first.survey,'basemap');assert.ok(first.late);
  const again=await source.block(400,0,origin,signal,{...SMALL,box:tile,again:true});
  assert.equal(again.survey,'GeoPlatformNAIP');assert.ok(!again.late && !again.standin);
});
