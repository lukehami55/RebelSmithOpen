import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {GenerationPool,GRACE,QUIET,SILENCE} from './generation.js';
import {BEAT,Turns} from './turns.js';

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

test('a tile that waits in its worker for longer than the silence allowed, behind others the worker is busy with, does not cost the worker',async()=>{
  // As on a busy PC: four tiles of forty seconds each share a worker. The last to have its turn was said to be built at the start.
  const {pool,slot}=fixture(),old=slot.worker,turns=new Turns({clock:()=>now}),done=[],start=performance.now(),keys=['0,0','1,0','2,0','3,0'];
  let now=start;
  turns.player={x:0,z:0,vx:0,vz:0};
  const jobs=new Map(keys.map((key,tx)=>[key,{tx,tz:0}]));
  for (const key of keys) {
    slot.postMessage(load(key));
    turns.take(jobs.get(key)).then(()=>done.push(key));
    old.reply({type:'stage',key,epoch:1,stage:'build'});
  }
  const clock=performance.now;
  performance.now=()=>now;
  try {
    for (let k=1;k<=keys.length;k++) {
      for (let t=0;t<40000;t+=BEAT) {
        now+=BEAT;
        old.reply({type:'beat',building:[...slot.jobs.keys()].map(key=>({key,epoch:1}))});
        pool.scout.last=now;
        pool.check(now);
      }
      await new Promise(setImmediate);
      const key=done.at(-1);
      turns.give(jobs.get(key));
      old.reply({type:'tile',key,epoch:1});
    }
    await new Promise(setImmediate);
  } finally {performance.now=clock;}
  assert.deepEqual(done,keys);
  assert.equal(pool.restarts,0);
  assert.equal(slot.worker,old);
});

test('one tile that got stuck in a worker that is well is asked for again there, alone',()=>{
  const {pool,slot}=fixture(),old=slot.worker;
  for (const key of ['busy','stuck']) slot.postMessage(load(key));
  for (const job of slot.jobs.values()) job.at-=SILENCE+1;
  old.reply({type:'beat',building:[{key:'busy',epoch:1}]});
  pool.check(performance.now());
  assert.equal(pool.restarts,0);
  assert.equal(pool.repeats,1);
  assert.deepEqual(old.sent.slice(-2),[{type:'cancel',key:'stuck',mend:false},load('stuck')]);
  pool.check(performance.now());
  assert.equal(pool.repeats,1);
});

test('a worker that used to beat and has fallen silent is replaced long before the general silence, though not at the first look',()=>{
  const {pool,slot}=fixture(),old=slot.worker;
  slot.postMessage(load('1,2'));
  old.reply({type:'beat',building:[{key:'1,2',epoch:1}]});
  let now=performance.now()+QUIET-1000;
  pool.check(now);
  pool.check(now+=2000);
  assert.equal(slot.worker,old,'the page may have been asleep');
  pool.check(now+=GRACE+1);
  assert.ok(old.dead);
  assert.ok(now-performance.now()<SILENCE/2);
  assert.deepEqual(slot.worker.sent.at(-1),load('1,2'));
});

test('a far patch and the sketch of it are two jobs, each done with its own answer',()=>{
  const {pool}=fixture(),slot=pool.distance[0];
  slot.postMessage({type:'sketch',key:'0:1,1',epoch:1});
  slot.postMessage({type:'horizon',key:'0:1,1',epoch:1});
  slot.worker.reply({type:'sketch',key:'0:1,1',epoch:1});
  assert.deepEqual([...slot.jobs.values()].map(j=>j.message.type),['horizon']);
  slot.worker.reply({type:'horizon',key:'0:1,1',epoch:1});
  assert.equal(slot.jobs.size,0);
});

test('when the scout is replaced, tile workers that are well are not ended: they begin anew what they have in hand, on new lines',()=>{
  const {pool,slot}=fixture(),old=slot.worker,scout=pool.scout.worker,other=pool.tiles[1].worker;
  slot.postMessage({type:'reset',visit:'one'});
  slot.postMessage(load('1,2'));
  old.reply({type:'beat',building:[]});
  const sent=old.sent.length;
  pool.scout.terminate();
  pool.check(performance.now());
  assert.ok(scout.dead);
  assert.equal(slot.worker,old);
  assert.ok(!old.dead);
  assert.deepEqual(old.sent.slice(sent).map(m=>m.type),['photos','lidar','canopy','reset','load']);
  assert.ok(other.dead,'one that has never been heard of may hang with the scout');
});

test('helpers come last, know the visit, finish what they hold and go',()=>{
  const {pool}=fixture(),[a,b]=pool.tiles,visit={type:'reset',visit:'one'};
  pool.enlist(2,[visit]);
  assert.equal(pool.tiles.length,4);
  assert.deepEqual(pool.tiles.slice(0,2),[a,b]);
  assert.equal(new Set(pool.tiles.map(s=>s.id)).size,4);
  const [,,c,d]=pool.tiles,[cw,dw]=[c.worker,d.worker];
  assert.deepEqual(cw.sent.map(m=>m.type),['net','sched','photos','lidar','canopy','reset']);
  d.postMessage(load('1,2'));
  pool.dismiss();
  assert.equal(pool.tiles.length,4); // the last is still at a tile
  dw.reply({type:'tile',key:'1,2',epoch:1});
  pool.dismiss();
  assert.deepEqual(pool.tiles,[a,b]);
  assert.ok(cw.dead && dw.dead && !a.worker.dead);
  pool.dismiss(true);
  assert.deepEqual(pool.tiles,[a,b]); // those that stay are never sent away
  pool.enlist(1,[visit]);
  pool.tiles[2].postMessage(load('3,4'));
  pool.dismiss(true); // the player left: whatever they hold
  assert.deepEqual(pool.tiles,[a,b]);
});
