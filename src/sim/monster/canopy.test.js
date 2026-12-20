import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanopy,past} from './canopy.js';

const tree=(x,z,h=20,r=5)=>({x,z,h,r,gy:0});
test('a crown before the eye hides what is behind it, however thin it is and wherever on the way it stands',()=>{
  for (const d of [8,27,51,73]) assert.ok(past([tree(0,d,20,2)],0,12,0,0,12,120,20)<.5,String(d));
  assert.equal(past([tree(0,20),tree(0,40),tree(1,60)],0,12,0,0,12,120,20),0);
});
test('beside, over and behind it, and at the giant’s own feet, it hides nothing',()=>{
  assert.equal(past([tree(9,30)],0,12,0,0,12,120),1);
  assert.equal(past([tree(0,30)],0,32,0,0,40,120),1);
  assert.equal(past([tree(0,-10)],0,12,0,0,12,120),1);
  assert.equal(past([tree(0,112)],0,12,0,0,12,120,20),1);
});
test('a stand keeps clear of the trees about it',()=>{
  const canopy=createCanopy({groundAt:()=>({y:0}),solids:{crowns(x,z,r,out) {out.push({x:10,z:0,h:20,r:5});}}});
  assert.equal(canopy.near(0,15,0,9),true);assert.equal(canopy.near(0,30,0,9),false);assert.equal(canopy.near(0,15,0,3),false);
});
