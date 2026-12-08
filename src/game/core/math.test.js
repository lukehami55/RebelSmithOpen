import test from 'node:test';
import assert from 'node:assert/strict';
import {hypot2,hypot3} from './math.js';

test('hypot2 and hypot3 equal Math.hypot to the bit',()=>{
  let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const v=()=>{const k=rnd();return k<.08?0:k<.12?-0:(rnd()-.5)*Math.pow(10,rnd()*10-4);};
  for (let i=0;i<300000;i++) {
    const x=v(),y=v(),z=v();
    assert.ok(Object.is(hypot3(x,y,z),Math.hypot(x,y,z)),`${x} ${y} ${z}`);
    assert.ok(Object.is(hypot2(x,y),Math.hypot(x,y)),`${x} ${y}`);
  }
  for (const e of [[NaN,1,2],[Infinity,NaN,1],[NaN,-Infinity,0],[1e308,1e308,1e308],[5e-324,5e-324,0],[0,-0,-0],[-3,4,0]]) {
    assert.ok(Object.is(hypot3(...e),Math.hypot(...e)),String(e));
    assert.ok(Object.is(hypot2(e[0],e[1]),Math.hypot(e[0],e[1])),String(e));
  }
});
