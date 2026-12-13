import test from 'node:test';
import assert from 'node:assert/strict';
import {comb,bestPitch} from './read-lot.js';

// Reference search deliberately evaluates every angle directly.
function exact(list,lo,hi) {
  const power=p=>comb(list,p).power,all=[];
  for (let p=lo;p<=hi+1e-9;p+=.03) all.push([p,power(p)]);
  const median=all.map(q=>q[1]).sort((a,b)=>a-b)[all.length>>1] || 1e-9;
  let [pitch,best]=all.reduce((a,b)=>b[1]>a[1]?b:a);
  for (const d of [.01,.0033]) for (const p of [pitch-d*2,pitch-d,pitch+d,pitch+d*2]) {
    const score=power(p);
    if (score>best) {pitch=p;best=score;}
  }
  return {pitch,strength:best/Math.max(1e-9,median),power:best};
}

test('accelerated ranking preserves exact winners, strengths and ambiguous ties',()=>{
  for (let k=0;k<16;k++) {
    const pixels=Array.from({length:160+k},(_,i)=>({
      up:(k===0?0:k===1?1e-6:k===2?320000:(k-8)*3500)+
        (k<2?i*1e-10:(i%37)*2.67+Math.sin(k*i)*.22),
      v:(i%17)-7.2,lean:(i%4)-1,w:(1+i%11)*.29
    }));
    assert.deepEqual(bestPitch(pixels,2.3,3.35),exact(pixels,2.3,3.35));
  }
});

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
