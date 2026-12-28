import test from 'node:test';
import assert from 'node:assert/strict';
import {Owed} from './owed.js';

/** A clock of its own: run() lets the next timer go. */
function rig(over={}) {
  const timers=[],kept=[],state={free:true,made:0};
  const owed=new Owed({free:()=>state.free,keep:(job,patch)=>kept.push([job.key,patch]),alone:work=>work(),
    make:async()=>{state.made++;return 'whole';},later:(f,ms)=>{const t={f,ms};timers.push(t);return t;},forget:t=>{const i=timers.indexOf(t);if (i>=0) timers.splice(i,1);},...over});
  const run=ms=>{const i=timers.findIndex(t=>t.ms===ms);assert.ok(i>=0,`a timer of ${ms}`);return timers.splice(i,1)[0].f();};
  return {owed,timers,kept,state,run};
}

test('what is owed is made once, for the store, and only while nothing else is wanted',async()=>{
  const {owed,timers,kept,state,run}=rig();
  owed.add({key:'a'});owed.add({key:'a'});
  assert.equal(timers.length,1);
  state.free=false;
  await run(20000);
  assert.equal(state.made,0,'a tile is wanted');
  state.free=true;
  await run(20000);
  assert.deepEqual(kept,[['a','whole']]);
  assert.equal(timers.length,0,'nothing more to do');
});

test('a tile wanted meanwhile ends it at once, and that is no failed try',async()=>{
  let signal;
  const {owed,kept,state,run}=rig({make:(job,s)=>{signal=s;return new Promise((_,no)=>s.addEventListener('abort',()=>no(s.reason)));}});
  owed.add({key:'a'});
  for (let n=0;n<5;n++) {
    const paid=run(20000);
    run(500);
    assert.equal(signal.aborted,false);
    state.free=false;run(500);
    assert.equal(signal.aborted,true);
    await paid;
    state.free=true;
  }
  assert.equal(owed.jobs.size,1);
  assert.equal(kept.length,0);
});

test('a service that stays away is given up after three tries, others have their turn between, and another place forgets all',async()=>{
  const asked=[],{owed,timers,kept,run}=rig({make:async job=>{asked.push(job.key);return null;}});
  owed.add({key:'a'});owed.add({key:'b'});
  for (let n=0;n<6;n++) await run(20000);
  assert.deepEqual(asked,['a','b','a','b','a','b']);
  assert.equal(timers.length,0);
  owed.add({key:'c'});
  owed.clear();
  assert.equal(timers.length+owed.jobs.size+kept.length,0);
});

test('the timers of the browser itself are called as it wants them, on no other object',async t=>{
  // Node lets any object call them. A browser throws "Illegal invocation", and no worker got past its first place.
  const own={setTimeout:globalThis.setTimeout,clearTimeout:globalThis.clearTimeout},timers=new Map(),kept=[];
  t.after(()=>Object.assign(globalThis,own));
  const strict=work=>function(...args) {if (this!==undefined && this!==globalThis) throw new TypeError('Illegal invocation');return work(...args);};
  let id=0;
  globalThis.setTimeout=strict((f,ms)=>{timers.set(++id,{f,ms});return id;});
  globalThis.clearTimeout=strict(n=>{timers.delete(n);});
  const owed=new Owed({free:()=>true,make:async()=>'whole',keep:job=>kept.push(job.key),alone:work=>work()});
  owed.clear();
  owed.add({key:'a'});
  const [[first,timer]]=timers;
  timers.delete(first);
  await timer.f();
  assert.deepEqual(kept,['a']);
  owed.add({key:'b'});owed.clear();
  assert.equal(timers.size,0);
});
