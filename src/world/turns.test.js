import test from 'node:test';
import assert from 'node:assert/strict';
import {Turns,breathe} from './turns.js';
import {atHand} from './scheduler.js';
import {compute,scheduleEvidence} from '../data/evidence-work.js';
import {sharedRead} from '../data/requests.js';

test('while the player waits for tiles, one they do not wait for lies still in its worker, begun or not, and goes on once they are in',async()=>{
  const turns=new Turns(),mine={tx:0,tz:0},other={tx:3,tz:0},done=[];
  await turns.take(other);
  turns.told({x:0,z:0,vx:0,vz:0,owed:true,deadlines:new Map([['0,0',-40]])});
  const back=turns.pause(other).then(()=>done.push('other')),survey=turns.take({priority:()=>5}).then(()=>done.push('survey'));
  await survey;
  turns.give(turns.running);
  await turns.take(mine);
  done.push('mine');
  turns.give(mine);
  await breathe();
  assert.deepEqual(done,['survey','mine']);
  turns.told({x:0,z:0,vx:0,vz:0,owed:false});
  await back;
  assert.deepEqual(done,['survey','mine','other']);
});

test('a turn that is never given back goes on to the next tile, one that is being used does not',async()=>{
  let now=0;
  const turns=new Turns({clock:()=>now}),lost={tx:0,tz:0},next={tx:1,tz:0};
  await turns.take(lost);
  const waiting=turns.take(next);
  // At work: every piece is another go.
  for (let k=0;k<12;k++) {now+=2000;assert.equal(turns.look(),false);turns.rest();turns.running=lost;turns.began=now;}
  for (let k=0;k<5;k++) {now+=2000;assert.equal(turns.look(),false);}
  assert.equal(turns.look(),true);
  await waiting;
  assert.equal(turns.running,next);
  turns.give(lost);
  assert.equal(turns.running,next,'the one that lost it has nothing to give');
});

test('what a tile nobody waits for has begun stays first in its worker, by the work put into it',async()=>{
  let now=0;
  const turns=new Turns({clock:()=>now}),begun={tx:2,tz:0},nearer={tx:1,tz:0};
  await turns.take(begun);
  now+=20000; // of a slow machine
  const other=turns.take(nearer).then(()=>'nearer'),on=turns.pause(begun).then(()=>'begun');
  assert.equal(await Promise.race([other,on]),'begun');
  turns.give(begun);
  assert.equal(await other,'nearer');
});

test('of the tiles nobody waits for only the reading that holds nothing up lies still',async()=>{
  const turns=new Turns(),later=new AbortController(),patch=new AbortController(),done=[],pending=new Map();
  scheduleEvidence(later.signal,turns,{tx:4,tz:0,tile:true});
  turns.told({x:0,z:0,vx:0,vz:0,owed:true});
  const survey=compute(later.signal,()=>done.push('survey'),{idle:true});
  await compute(later.signal,()=>done.push('under a lock'));
  // A file a patch of the far country reads along with such a tile.
  const read=signal=>compute(signal,()=>done.push('file'),{idle:true});
  const both=sharedRead(pending,'a',later.signal,read);
  await sharedRead(pending,'a',patch.signal,read);
  await both;
  assert.deepEqual(done,['under a lock','file']);
  turns.told({x:0,z:0,vx:0,vz:0,owed:false});
  await survey;
  assert.deepEqual(done,['under a lock','file','survey']);
});

test('where the machine is far behind only what comes next is worked on',async()=>{
  const jobs=[1,2,3,4,5].map(tx=>({tx,tz:0,stage:tx===2?'fetch':'evidence'})),player={x:0,z:0,vx:0,vz:0};
  assert.equal(atHand(jobs,player,2),Infinity,'a machine that keeps up works on all');
  assert.equal(atHand(jobs.slice(0,3),player,20),Infinity);
  player.limit=atHand(jobs,player,20);
  const turns=new Turns(),done=[];
  turns.told(player);
  const last=turns.take(jobs[4]).then(()=>done.push(5));
  await turns.take(jobs[3]);
  turns.give(jobs[3]);
  await breathe();
  assert.deepEqual(done,[]);
  turns.told({...player,limit:Infinity});
  await last;
});

test('of two tiles wanted equally soon one is made to its end before the other begins, whatever is heard between its pieces',async()=>{
  const turns=new Turns(),player={x:0,z:0,vx:0,vz:0,owed:true,deadlines:new Map([['0,0',-40],['1,0',-40]])},done=[];
  turns.told(player);
  const make=async(name,job)=>{await turns.take(job);for (let k=0;k<4;k++) {done.push(name);await turns.pause(job);}turns.give(job);};
  const both=[make('a',{tx:0,tz:0}),make('b',{tx:1,tz:0})];
  for (let k=0;k<6;k++) {await breathe();turns.told(player);}
  await Promise.all(both);
  assert.equal(done.join(''),'aaaabbbb');
});

test('a tile given up between two pieces leaves the turn to the next',async()=>{
  const turns=new Turns(),c=new AbortController(),gone={tx:0,tz:0,signal:c.signal},next={tx:1,tz:0};
  await turns.take(gone);
  const waiting=turns.take(next),paused=turns.pause(gone);
  c.abort(new Error('given up'));
  await assert.rejects(paused,/given up/);
  await waiting;
  assert.equal(turns.running,next);
});

test('the sources of the next tile are read between the pieces of one wanted equally soon',async()=>{
  const turns=new Turns(),a={tx:0,tz:0},done=[];
  turns.told({x:0,z:0,vx:0,vz:0,owed:true,deadlines:new Map([['0,0',-40],['1,0',-40]])});
  await turns.take(a);
  const read={priority:()=>turns.priority({tx:1,tz:0})},reading=turns.take(read).then(()=>{done.push('read');turns.give(read);});
  await turns.pause(a);
  done.push('a');
  await reading;
  turns.give(a);
  assert.deepEqual(done,['read','a']);
});
