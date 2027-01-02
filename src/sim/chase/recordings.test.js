import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {FILES,createRecordings,falloff} from './recordings.js';

/** An audio context that only keeps account. */
function silent() {
  const sources=[],param=()=>({value:0,setValueAtTime(v) {this.value=v;},setTargetAtTime(v) {this.value=v;},cancelScheduledValues() {}});
  const node=more=>({connect(o) {return o;},disconnect() {},...more});
  const ctx={currentTime:0,decodeAudioData:data=>data===null?Promise.reject(new Error('no sound')):Promise.resolve({duration:1,data}),
    createGain:()=>node({gain:param()}),createStereoPanner:()=>node({pan:param()}),
    createBufferSource() {const s=node({context:ctx,playbackRate:param(),started:null,stopped:null,start(t) {s.started=t;},stop(t) {s.stopped=t;}});sources.push(s);return s;}};
  return {ctx,sources,bus:node({context:ctx})};
}
const ear={x:0,y:0,z:0,fx:0,fz:1},settle=()=>new Promise(done=>setTimeout(done,5));
async function ready(missing=[]) {
  const s=silent(),r=createRecordings({random:()=>.5,fetching:url=>missing.some(m=>url.includes('/'+m))?Promise.reject(new Error('404')):Promise.resolve({url})});
  await r.load();r.decode(s.ctx);await settle();
  return {...s,r};
}

test('every recording that is asked for is there',()=>{
  const have=new Set(readdirSync(new URL('../../../public/assets/game/getaway/',import.meta.url)));
  assert.equal(FILES.length,27);
  for (const f of FILES) assert.ok(have.has(f+'.ogg'),f);
});

test('loud and high as it comes near, softer and lower as the truck drives away, and from its own side',async()=>{
  const {r,bus}=await ready(),dt=1/60;
  r.update(ear,dt);
  const alarm=r.start(bus,'alarm',{x:0,y:0,z:4},{gain:.34}),near=alarm.level;
  assert.ok(Math.abs(near-.34*falloff(4))<1e-6);
  let level=near;
  for (let i=1;i<=240;i++) {r.update({...ear,z:-i*20*dt},dt);assert.ok(alarm.level<level);level=alarm.level;}
  assert.ok(level<near*.35,`${level} of ${near}`);
  assert.ok(alarm.pitch<.96 && alarm.pitch>.9,`pitch ${alarm.pitch}`);
  for (let i=0;i<120;i++) r.update({...ear,z:-80+i*20*dt},dt);
  assert.ok(alarm.pitch>1.04);
  // Ahead is +z here, so what stands at +x is to the left.
  r.update(ear,dt);
  const a=r.start(bus,'door',{x:9,y:0,z:0}),b=r.start(bus,'door',{x:-9,y:0,z:0});
  assert.ok(a.pan*b.pan<0 && Math.abs(a.pan)>.6);
});

test('sound takes its time over a distance; the same take never comes twice running',async()=>{
  const {r,bus}=await ready();
  r.update(ear,1/60);
  assert.equal(r.start(bus,'crash',{x:3,y:0,z:0}).source.started,0);
  assert.ok(Math.abs(r.start(bus,'crash',{x:100,y:0,z:0}).source.started-100/343)<1e-6);
  assert.equal(r.start(bus,'crash',{x:900,y:0,z:0}),null);
  let last='';
  for (let i=0;i<12;i++) {const v=r.start(bus,'road',{x:1,y:0,z:0});assert.notEqual(v.file,last);last=v.file;}
});

test('a missing or broken file is not heard and holds nothing up; silence ends all of it',async()=>{
  const {r,bus,sources}=await ready(['alarm','road1','yelp']);
  assert.ok(r.settled);
  r.update(ear,1/60);
  assert.equal(r.start(bus,'alarm',{x:0,y:0,z:1}),null);
  assert.ok(r.start(bus,'door',{x:0,y:0,z:1}) && r.start(bus,'tourer',{x:0,y:0,z:1},{loop:true}));
  r.silence();
  assert.equal(r.live.size,0);
  assert.ok(sources.every(s=>s.stopped!==null && s.stopped<.2));
  assert.equal(r.start(bus,'door',{x:0,y:0,z:1}),null); // until there is an ear again
});
