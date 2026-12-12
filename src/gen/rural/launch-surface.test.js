import test from 'node:test';
import assert from 'node:assert/strict';
import {rampSurface} from './assemble.js';

const recipe={ramp:{x:0,z:0,l:24,w:8,lanes:2,yaw:0,slope:.1}};
const launch=bounds=>rampSurface({bounds,water:{level:()=>100},height:(_,z)=>100-.1*z},recipe);
test('a launch flares at the lot, stays on grade and darkens at the waterline',()=>{
  const {position:p,color:c}=launch([-30,-30,30,30]);
  assert.ok(Math.abs(p[6])>4.9);
  for (let i=0;i<p.length;i+=3) {
    const y=p[i+1],z=p[i+2];
    assert.ok(y-(100-.1*z)<.04 && y-(100-.1*z)>.02);
    if (z>0) assert.ok(Math.abs(p[i])<=4);
  }
  assert.ok(c[0]>c.at(-3));
  assert.ok(p.at(-2)<100);
});
test('a split launch has the same owned faces on either side of a tile seam',()=>{
  const all=launch([-30,-30,30,30]),dry=launch([-30,-30,30,0]),wet=launch([-30,0,30,30]);
  for (const attr of ['color','position','normal']) assert.deepEqual([...dry[attr],...wet[attr]],[...all[attr]]);
});
