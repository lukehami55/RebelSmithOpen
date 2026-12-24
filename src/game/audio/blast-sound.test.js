import test from 'node:test';
import assert from 'node:assert/strict';
import {oneShot} from './synth.js';

// Share of the energy above a pitch, by a one-pole split run twice: enough to tell a roar from a hiss.
function above(d,rate,hz,from,to) {
  const k=1-Math.exp(-6.2832*hz/rate);let a=0,b=0,top=0,all=0;
  for (let i=0;i<Math.min(d.length,to*rate);i++) {a+=(d[i]-a)*k;b+=(a-b)*k;if (i>=from*rate) {top+=(d[i]-b)**2;all+=d[i]**2;}}
  return top/all;
}
test('a blast is bright only as it strikes: what rolls on is dull, at any sample rate',()=>{
  for (const rate of [44100,48000]) {
    assert.ok(above(oneShot('crack',rate),rate,1500,0,.03)>.25);
    assert.ok(above(oneShot('boom',rate),rate,2500,.5,2)<.06);
    assert.ok(above(oneShot('roll',rate),rate,2500,1,4)<.06);
  }
});
