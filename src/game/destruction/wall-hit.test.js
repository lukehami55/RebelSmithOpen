import test from 'node:test';
import assert from 'node:assert/strict';
import {nearestWall,frameHit} from './wall-hit.js';

test('a blast in a door recess finds the wall behind the door, whichever way the footprint runs and however it is turned',()=>{
  const c=Math.cos(.6),s=Math.sin(.6),turn=([x,z])=>[x*c-z*s,x*s+z*c],ring=[[0,0],[40,0],[40,25],[0,25]].map(turn);
  for (const r of [ring,ring.slice().reverse()]) {
    const [x,z]=turn([18,-.4]),q=nearestWall(r,x,z),[wx,wz]=turn([18,0]);
    assert.ok(Math.abs(q.d-.4)<1e-6 && Math.hypot(q.x-wx,q.z-wz)<1e-6);
    assert.ok(q.nx*(x-wx)+q.nz*(z-wz)>.39,'it faces the blast');
  }
});

test('a hole in the middle of a wide door reaches its jamb and head, a small window is taken whole',()=>{
  const door=[[0,1.5,0,4.2,3,4]],q=frameHit(door,.3,1.4,.1,0,1,1.6);
  assert.ok(Math.abs(q.x)+1.6>2.1+.6,'past the jamb');
  assert.ok(q.y+1.6*.86>3,'over the head');
  assert.equal(frameHit([[0,1.5,0,1.1,1.3,0]],.1,1.5,.1,0,1,1.6),null);
  assert.equal(frameHit(door,5,1.4,.1,0,1,1.6),null);
});
