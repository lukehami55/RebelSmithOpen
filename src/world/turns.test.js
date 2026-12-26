import test from 'node:test';
import assert from 'node:assert/strict';
import {Turns,breathe} from './turns.js';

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
