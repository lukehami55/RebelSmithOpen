import assert from 'node:assert/strict';
import test from 'node:test';
import {dividerOffset,sharedArrow} from './divided-entry.js';

const axis=(s,r)=>[s,r],grey=v=>[v,v,v];
test('a narrow divider requires sustained contrast on both sides of its axis',()=>{
  assert.equal(dividerOffset((s,r)=>grey(Math.abs(r-.5)<=.5?190:146),axis),.5);
  assert.equal(dividerOffset((s,r)=>grey(Math.abs(r)<.75 && s<38?200:126),axis),null);
  assert.equal(dividerOffset(()=>grey(200),axis),null);
  assert.equal(dividerOffset(()=>null,axis),null);
  assert.equal(dividerOffset((s,r)=>grey(Math.abs(r)<.75?165:52),axis),null);
});
test('a shared arrow needs a shaft and a left branch, away from the shoulder',()=>{
  const at=d=>({x:d,z:0,dx:1,dz:0});
  const read=rule=>sharedArrow({color:(x,z)=>grey(rule(x,z)?220:120)},at,0,8,32);
  assert.equal(read((x,z)=>x>=20 && x<23 && (z===0 || x>=22 && z>=.75 && z<=1)),20);
  assert.equal(read((x,z)=>z===0),null);
  assert.equal(read((x,z)=>x>=20 && x<23),null);
  assert.equal(read((x,z)=>Math.abs(z)>1),null);
});
