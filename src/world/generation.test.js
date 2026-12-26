import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {GenerationPool,SILENCE} from './generation.js';

const load=(key,epoch=1)=>({type:'load',key,epoch});
const net={postMessage({port}) {port.close();}};

test('a terminated thread is replaced and its unanswered tile finishes',{timeout:60000},async t=>{
  // Terminate the actual thread without an error event, as with a hung tab.
  // Advance just the watchdog clock so this doesn't take two minutes in CI.
  const threads=[],result=Promise.withResolvers();
  t.after(()=>Promise.all(threads.map(worker=>worker.terminate())));
  const pool=new GenerationPool({tiles:1,distance:0,net,receive:result.resolve,create() {
    const worker=new Worker(`
      const {parentPort,workerData}=require('node:worker_threads');
      let visit;
      parentPort.on('message',m=>{
        if (m.type==='reset') visit=m.visit;
        if (m.type==='load' && workerData.reply) parentPort.postMessage({type:'tile',epoch:m.epoch,key:m.key,visit});
      });`,{eval:true,workerData:{reply:threads.length>=2}});
    worker.on('message',data=>worker.onmessage({data}));
    worker.on('error',result.reject);
    threads.push(worker);
    return worker;
  }});
  const slot=pool.tiles[0],old=slot.worker;
  slot.postMessage({type:'reset',visit:'one'});
  slot.postMessage(load('1,2'));
  await old.terminate();
  const now=performance.now()+SILENCE+1;
  pool.scout.last=now;
  pool.check(now);
  assert.notEqual(slot.worker,old);
  assert.deepEqual(await result.promise,{type:'tile',epoch:1,key:'1,2',visit:'one'});
  assert.equal(slot.jobs.size,0);
  assert.equal(pool.restarts,1);
});

function fixture(options={}) {
  const received=[];
  const pool=new GenerationPool({tiles:2,distance:1,net,...options,lidar:true,canopy:true,receive:m=>received.push(m),create:()=>({
    sent:[],terminate() {this.dead=true;},
    postMessage(m) {m.port?.close();this.sent.push(m);},
    reply(data) {this.onmessage({data});},
  })});
  return {pool,received,slot:pool.tiles[0]};
}

test('a crash restores channels, visit and player before only the current outstanding jobs',()=>{
  const {pool,slot,received}=fixture(),old=slot.worker,other=pool.tiles[1].worker;
  slot.postMessage(load('old',0));
  slot.postMessage({type:'reset',visit:'two'});
  slot.postMessage({type:'player',player:{x:4}});
  for (const key of ['cancelled','ready','failed','busy']) slot.postMessage(load(key));
  slot.postMessage({type:'cancel',key:'cancelled'});
  old.reply({type:'tile',key:'ready',epoch:1});
  old.reply({type:'failed',key:'failed',epoch:1});
  old.reply({type:'tile',key:'busy',epoch:0});
  old.onerror({preventDefault(){},message:'deliberate crash'});
  old.reply({type:'tile',key:'busy',epoch:1});
  pool.check(performance.now());
  assert.ok(old.dead);
  assert.equal(received.length,3);
  assert.equal(pool.tiles[1].worker,other);
  assert.deepEqual(slot.worker.sent.map(m=>m.type),['net','sched','photos','lidar','canopy','reset','player','load']);
  assert.deepEqual(slot.worker.sent.at(-1),load('busy'));
});

test('a new network worker starts every worker again on a line to it, with what it still owed',()=>{
  const {pool,slot}=fixture({split:true}),old=pool.slots.map(s=>s.worker),lines=[];
  slot.postMessage({type:'reset',visit:'one'});
  slot.postMessage(load('1,2'));
  pool.renew({postMessage(m) {m.port.close();lines.push(m.slot);}});
  pool.check(performance.now());
  assert.ok(old.every(w=>w.dead));
  assert.deepEqual(lines.sort(),pool.slots.map(s=>s.id).sort());
  assert.deepEqual(slot.worker.sent.slice(-2).map(m=>m.type),['reset','load']);
  assert.equal(pool.broken,false);
});

test('a worker file that never arrives is told of, and tried again at once when the player asks',()=>{
  const {pool,slot}=fixture();
  let now=performance.now();
  for (let k=0;k<4;k++) {
    assert.equal(pool.broken,false);
    for (const s of pool.slots) s.worker.onerror({preventDefault(){}});
    pool.check(now+=10000);
  }
  assert.equal(pool.broken,true);
  slot.worker.onerror({preventDefault(){}});
  pool.retry();
  assert.equal(pool.broken,false);
  assert.equal(slot.stalled(performance.now()),true);
  pool.check(performance.now());
  slot.worker.reply({type:'stage',key:'x',epoch:1});
  assert.equal(slot.retries,0);
});

test('progress renews only its own deadline, and idle workers never time out',()=>{
  const {pool,slot}=fixture(),old=slot.worker;
  slot.postMessage(load('busy'));
  slot.postMessage(load('stuck'));
  slot.jobs.get('busy').at-=SILENCE+1;
  slot.worker.reply({type:'stage',key:'busy',epoch:1,stage:'build'});
  pool.check(performance.now());
  assert.equal(pool.restarts,0);
  slot.jobs.get('stuck').at-=SILENCE+1;
  pool.check(performance.now());
  assert.ok(old.dead);
  assert.equal(pool.restarts,1);
  assert.deepEqual(slot.worker.sent.slice(-2),[load('busy'),load('stuck')]);
});

test('scout failure renews dependent ports and staged detail, leaving horizon workers running',()=>{
  const {pool,slot}=fixture(),distance=pool.distance[0],old=distance.worker;
  const detail={type:'detail',key:'1,1',part:'trim',epoch:1};
  slot.postMessage(detail);
  pool.scout.postMessage({type:'scout',bx:1,bz:2,epoch:1});
  pool.scout.postMessage({type:'sheet',epoch:1});
  pool.scout.worker.reply({type:'scouted',key:'1,2',epoch:1});
  pool.scout.terminate();
  pool.check(performance.now());
  assert.equal(pool.restarts,3);
  assert.equal(distance.worker,old);
  assert.equal(slot.worker.sent.at(-1),detail);
  assert.deepEqual([...pool.scout.jobs.keys()],['sheet']);
  distance.postMessage({type:'horizon',key:'patch',epoch:1});
  distance.terminate();
  pool.check(performance.now());
  assert.equal(distance.worker.sent.at(-1).key,'patch');
});

test('land prefetch recovers independently and restarted tile workers reconnect to the writer',()=>{
  let connected=0;
  const writer={postMessage({port}) {connected++;port.close();}};
  const {pool,slot}=fixture({split:true,writer}),[photos,land]=pool.scouts;
  assert.equal(connected,3,'two that make tiles, one that makes far country');
  const job={type:'scout',part:'land',bx:1,bz:2,epoch:1};
  land.postMessage(job);
  const now=performance.now()+SILENCE+1;
  photos.last=now;
  pool.check(now);
  assert.equal(pool.restarts,1);
  assert.equal(land.worker.sent.at(-1),job);
  assert.equal(connected,3,'two that make tiles, one that makes far country');
  land.worker.reply({type:'scouted',key:'1,2',epoch:1});
  slot.postMessage(load('busy'));
  slot.terminate();
  pool.check(now);
  assert.equal(connected,4);
  assert.deepEqual(slot.worker.sent.map(m=>m.type),['net','sched','writer','photos','lidar','canopy','load']);
  pool.distance[0].terminate();
  pool.check(now);
  assert.equal(connected,5);
  assert.deepEqual(pool.distance[0].worker.sent.map(m=>m.type),['net','sched','writer']);
});
