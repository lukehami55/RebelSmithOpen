import test from 'node:test';
import assert from 'node:assert/strict';
import {PARTS,PLAIN,TONES,looks,tones} from './look.js';

test('a look on trial is on only where a tester asks for it',()=>{
  assert.equal(looks('?look=camera').size,0);
  assert.equal(looks('').size,0);
  assert.equal(looks(undefined).size,0);
  assert.deepEqual([...looks('?qa&look=lens,shade')],['lens','shade']);
});
test('every part of the look can be taken away from the whole',()=>{
  assert.deepEqual([...looks('?qa&look=all')],PARTS);
  for (const part of PARTS) assert.deepEqual([...looks('?qa&look=all,-'+part)],PARTS.filter(p=>p!==part));
  assert.deepEqual([...looks('?qa&look=all,-camera')],['lawns','leaves','walls','worn','flecks','shade','deep']);
});
test('the deeper shade leaves open ground alone and never lights anything up',async()=>{
  const {SHADE}=await import('../render/sky-shade.js'),s=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  const curves=[...SHADE.matchAll(/mix\( (\.\d+), 1\.0, smoothstep\( (\.\d+), (\d?\.\d+), here/g)].map(m=>m.slice(1).map(Number));
  assert.equal(curves.length,2);
  for (const [least,a,b] of curves) {
    let before=0;
    for (let x=0;x<=1.5;x+=.01) {const y=x*(least+(1-least)*s(a,b,x));assert.ok(y>=before-1e-9 && y<=x+1e-9);before=y;}
    assert.ok(least+(1-least)*s(a,b,1.1)>.999);
  }
});
test('only crowns are toned until the look is on, and a tester may try others',()=>{
  assert.deepEqual(tones('?qa&tone=leaf:.5'),{...Object.fromEntries(Object.keys(TONES).map(k=>[k,1])),...PLAIN});
  assert.deepEqual(tones('?qa&look=all'),TONES);
  assert.deepEqual(tones('?qa&look=all&tone=leaf:.5,nothing:3'),{...TONES,leaf:.5});
});
