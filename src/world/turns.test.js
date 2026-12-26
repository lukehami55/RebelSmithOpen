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
