import test from 'node:test';
import assert from 'node:assert/strict';
import {idm,worthChanging,curveSpeed} from './idm.js';
import {signalState} from './signals.js';

test('a free car settles at its desired speed',()=>{
  let v=0;
  for (let i=0;i<6000;i++) v+=idm(v,13)/60;
  assert.ok(Math.abs(v-13)<.1);
});
test('a follower settles behind a slow leader with a time gap',()=>{
  let x=0,v=13,lead=60;
  for (let i=0;i<12000;i++) {lead+=6/60;const gap=lead-x-4.6;v=Math.max(0,v+idm(v,13,gap,6)/60);x+=v/60;assert.ok(gap>0,'no collision');}
  assert.ok(Math.abs(v-6)<.1);
  const gap=lead-x-4.6;
  assert.ok(gap>6 && gap<16,`gap ${gap}`);
});
test('stops short of a standing obstacle',()=>{
  let x=0,v=20;
  for (let i=0;i<3000;i++) {v=Math.max(0,v+idm(v,20,90-x,0)/60);x+=v/60;}
  assert.ok(x<90 && x>84,`x ${x}`);
});
test('lane changes must be both useful and safe',()=>{
  assert.ok(worthChanging({own:-1,target:1,followerAfter:-.5}));
  assert.ok(!worthChanging({own:-1,target:1,followerAfter:-4}));
  assert.ok(!worthChanging({own:1,target:1.1,followerAfter:0}));
  assert.ok(curveSpeed(1/12)<6);
});
test('signals never show green both ways and repeat deterministically',()=>{
  for (let t=0;t<200;t+=.25) {
    const a=signalState('n1',0,t),b=signalState('n1',1,t);
    assert.ok(a==='red' || b==='red',`${t} ${a} ${b}`);
    assert.equal(a,signalState('n1',0,t+42.4));
  }
});
