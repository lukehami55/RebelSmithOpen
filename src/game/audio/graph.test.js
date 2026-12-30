import test from 'node:test';
import assert from 'node:assert/strict';
import {createAudio} from '../audio.js';
import {LOOPS} from './synth.js';

// The whole graph on a stand-in for the browser's: every sound asked for has a recording behind it.
function fakeContext(started) {
  const param=()=>({value:0,setTargetAtTime(v) {assert.ok(Number.isFinite(v));this.value=v;},setValueAtTime(v) {this.value=v;},linearRampToValueAtTime(v) {this.value=v;}});
  const node=()=>({gain:param(),pan:param(),frequency:param(),Q:param(),playbackRate:param(),threshold:param(),ratio:param(),attack:param(),release:param(),knee:param(),connect(n) {return n;},disconnect() {}});
  return class {
    constructor() {this.sampleRate=8000;this.state='running';this.currentTime=0;this.destination=node();}
    createBuffer(c,n,rate) {const d=new Float32Array(n);return {duration:n/rate,length:n,getChannelData:()=>d};}
    createBufferSource() {return {...node(),start(at) {this.at=at;assert.ok(this.buffer?.duration>0,'a source without a recording');started.push(this);},stop() {}};}
    createOscillator() {return {...node(),start() {},stop() {}};}
    createGain() {return node();}createBiquadFilter() {return node();}createStereoPanner() {return node();}createDynamicsCompressor() {return node();}
    resume() {return Promise.resolve();}close() {return Promise.resolve();}
  };
}

test('driving among traffic, beside a train and with the drone up starts every loop with a recording behind it',()=>{
  const was=[globalThis.AudioContext,globalThis.Worker],started=[];
  globalThis.AudioContext=fakeContext(started);globalThis.Worker=undefined;
  try {
    const audio=createAudio({hour:()=>12});
    audio.unlock();
    const base={listener:{x:0,y:1.5,z:0,fx:0,fz:1},speed:12,rpm:3200,gear:2,throttle:.7,boosting:false,carDistance:0,slide:0,vy:0,effort:.3,altitude:0,droneDistance:4,droneOn:true,town:.5,green:.4,time:1,surface:'road',wet:0};
    const traffic=[{mode:'drive',x:4,y:0,z:9,v:10},{mode:'drive',type:'semi',trailer:{x:4,y:0,z:30},x:4,y:0,z:22,v:6}];
    const trip={x:25,y:0,z:0,head:305,start:100,end:600,speed:0,list:[{s:0,x:0,y:0,z:0},{s:610,x:610,y:0,z:0}]};
    for (const mode of ['drive','walk','fly']) for (let i=0;i<20;i++) audio.update(.1,{...base,mode,time:i*.1,gear:1+(i>>3),throttle:i%10/10,traffic,trains:{trip,length:88}});
    assert.ok(started.length>20);
    audio.dispose();
  } finally {[globalThis.AudioContext,globalThis.Worker]=was;}
});

test('field audio needs visible, unpaused play and rejoins the shared bus after unmute',async t=>{
  const was=[globalThis.AudioContext,globalThis.Worker,globalThis.document],started=[],requests=[],doc=new EventTarget();
  globalThis.document=doc;
  globalThis.AudioContext=class extends fakeContext(started) {
    async decodeAudioData(url) {return {duration:30,url};}
  };
  globalThis.Worker=undefined;
  t.mock.method(globalThis,'fetch',async url=>{
    requests.push(url);
    return {ok:true,arrayBuffer:async()=>url};
  });
  const audio=createAudio({world:{},hour:()=>12});
  try {
    const st={listener:{x:0,y:2,z:0,fx:0,fz:1},mode:'drive',surface:'road',speed:0,rpm:900,throttle:0,gear:1,carDistance:1,slide:0,effort:0,altitude:0,town:0,green:0,wet:1,time:1,inCar:true,rain:1};
    const step=async()=>{audio.update(.15,st);await new Promise(r=>setImmediate(r));};
    await import('./field.js');
    audio.unlock();
    audio.setPaused(true);await step();audio.setPaused(false);
    audio.setMuted(true);await step();audio.setMuted(false);
    doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));await step();
    doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));
    audio.setShares({around:0});await step();
    assert.equal(requests.length,0);
    audio.setShares({around:1});await step();await step();await step();
    assert.equal(requests.filter(x=>x.endsWith('roof.ogg')).length,1);
    assert.ok(started.some(s=>s.loop && s.loopEnd-s.loopStart===29));
    for (let i=0;i<10;i++) await step();
    audio.blast(400,2,0);
    const hit=started.find(s=>/shock2?\.ogg$/.test(s.buffer.url));
    assert.ok(started.some(s=>s.buffer.duration===.55 && s.at===400/343));
    assert.equal(hit.at,400/343+.023);
    assert.ok(started.some(s=>/echo2?\.ogg$/.test(s.buffer.url) && s.at>hit.at));
    assert.ok(!started.some(s=>s.buffer.url?.endsWith('shower.ogg')));
    for (const [kind,take] of [['glass','pane'],['timber','splinter'],['crash','metal'],['crumble','structure']]) {
      audio.play(kind,{x:10,y:2,z:0});
      assert.ok(started.some(s=>s.buffer.url?.endsWith(take+'.ogg') && s.at===10/343));
    }
  } finally {
    audio.dispose();
    [globalThis.AudioContext,globalThis.Worker,globalThis.document]=was;
  }
});

/** A browser that lets nothing sound before a gesture, with a worker that answers when asked to. */
function stage({fail=false}={}) {
  const started=[],made=[],jobs=[],was=[globalThis.AudioContext,globalThis.Worker];
  globalThis.AudioContext=class extends fakeContext(started) {
    constructor() {super();this.state='suspended';this.calls=[];made.push(this);}
    suspend() {this.calls.push('suspend');this.state='suspended';return Promise.resolve();}
    resume() {this.calls.push('resume');this.state='running';return Promise.resolve();}
  };
  globalThis.Worker=fail?class {constructor() {throw Error('no worker');}}:class {
    postMessage(data) {jobs.push(data);}
    terminate() {}
    answer() {for (const key of jobs[0].loops) this.onmessage({data:{key,data:LOOPS[key](8000)}});}
    constructor() {made.worker=this;}
  };
  return {started,made,jobs,end() {[globalThis.AudioContext,globalThis.Worker]=was;}};
}
const quiet={listener:{x:0,y:2,z:0,fx:0,fz:1},mode:'drive',surface:'road',speed:9,rpm:900,throttle:0,gear:1,carDistance:1,slide:0,effort:0,altitude:0,town:0,green:0,wet:0,time:1};

test('the sound is made ready while loading, and stays silent and suspended until a gesture',()=>{
  const s=stage(),audio=createAudio({hour:()=>12});
  try {
    assert.equal(audio.prepare(),false);
    assert.equal(s.made.length,1);assert.deepEqual(s.made[0].calls,['suspend']);
    assert.equal(audio.prepare(),false);assert.equal(audio.prepare(),false); // waits for the worker, makes nothing itself
    assert.deepEqual(s.jobs.map(j=>j.loops),[Object.keys(LOOPS)]);
    s.made.worker.answer();
    assert.equal(audio.prepare(),true);assert.equal(audio.prepare(),true);
    // A page nobody touches: no source started, nothing resumed, no one-shot rendered.
    for (let i=0;i<20;i++) audio.update(.1,quiet);
    audio.play('boom');audio.blast(5,0,5);
    assert.equal(s.started.length,0);assert.deepEqual(s.made[0].calls,['suspend']);assert.equal(s.jobs.length,1);assert.ok(!audio.running);
    audio.unlock();
    assert.equal(s.made.length,1);assert.deepEqual(s.made[0].calls,['suspend','resume']);
    const loops=s.started.length;
    assert.ok(loops>8 && s.started.every(x=>x.loop));assert.equal(s.jobs.length,2);assert.ok(s.jobs[1].kinds.length);
    audio.unlock();
    assert.equal(s.started.length,loops);assert.equal(s.jobs.length,2);
  } finally {audio.dispose();s.end();}
});

test('a gesture before, or in the middle of, the preparing finishes it at once and starts the same loops',()=>{
  const counts=[],alone=[]; // (without a worker the engine's own recordings start at once as well)
  for (const steps of [0,1,2,3]) for (const fail of [false,true]) {
    const s=stage({fail}),audio=createAudio({hour:()=>12});
    try {
      for (let i=0;i<steps;i++) audio.prepare();
      audio.unlock();
      assert.equal(s.made.length,1);assert.equal(s.made[0].state,'running');assert.equal(audio.prepare(),true);
      (fail?alone:counts).push(s.started.length);
    } finally {audio.dispose();s.end();}
    assert.equal(audio.prepare(),true);assert.equal(s.made.length,1); // not made again once put away
  }
  for (const c of [counts,alone]) assert.ok(c[0]>8 && c.every(n=>n===c[0]),String(c));
});
