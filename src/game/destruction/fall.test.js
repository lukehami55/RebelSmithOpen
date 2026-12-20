import test from 'node:test';
import assert from 'node:assert/strict';
import {inRing,ringGap} from '../../world/destruction.js';
import {footprint} from './fall.js';

test('rubble uses the exact nearest edge inside and outside, including concave and repeated corners',()=>{
  const ring=[[-3,-4],[5,0],[1,0],[1,0],[1,3],[-2,3],[-3,-4]];
  for (const points of [ring,ring.slice().reverse()]) {
    const distance=footprint(points),limited=footprint(points,1.7,.65);
    for (let z=-5;z<=5;z+=.25) for (let x=-5;x<=6;x+=.25) {
      const edge=Math.min(...points.map(([a,b],i)=>{
        const [c,d]=points[(i+1)%points.length],u=c-a,v=d-b;
        const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v || 1)));
        return Math.hypot(x-a-u*t,z-b-v*t);
      }));
      const expected=inRing(points,x,z)?-edge:ringGap(points,x,z);
      assert.equal(distance(x,z),expected);
      assert.equal(limited(x,z),Math.max(-1.7,Math.min(.65,expected)));
    }
  }
});
