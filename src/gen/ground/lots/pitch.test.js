import test from 'node:test';
import assert from 'node:assert/strict';
import {comb,bestPitch} from './read-lot.js';

test('reusing parking evidence preserves slab order, phase and normalisation',()=>{
  const pixels=Array.from({length:641},(_,i)=>({
    up:(i%31-15)*2.74,v:i%19-9.5,lean:i%4-1,w:1/(i%7+1)
  }));
  for (const pitch of [2.4,2.74,3.13]) {
    const sums=new Map();
    let total=0;
    for (const {up,v,w,lean} of pixels) {
      if (lean===2) continue;
      const id=4*Math.floor(v/3)+lean+1,t=2*Math.PI*up/pitch;
      if (!sums.has(id)) sums.set(id,[0,0,0]);
      const s=sums.get(id);
      s[0]+=w*Math.cos(t);s[1]+=w*Math.sin(t);s[2]+=w*w;
      total+=w;
    }
    let power=0,norm=0;
    for (const [re,im,d] of sums.values()) {power+=re*re+im*im;norm+=d;}
    assert.deepEqual(comb(pixels,pitch),{power:power/norm,total});
  }
  assert.ok(Math.abs(bestPitch(pixels,2.3,3.35).pitch-2.74)<.002);
  assert.deepEqual(comb([],3),{power:0,total:0});
});
