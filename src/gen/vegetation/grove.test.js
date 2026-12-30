import test from 'node:test';
import assert from 'node:assert/strict';
import {modelOf,withModel} from './grove.js';
import {TIERS} from './prototypes.js';

test('a tree keeps its individual at every yaw, also as a 32-bit number and at the ends of the turn',()=>{
  for (let model=0;model<90;model++) for (const yaw of [0,-0,1e-9,.4,Math.PI,Math.PI*2-1e-9,Math.PI*2,-1e-9,-40]) {
    const kept=Math.fround(withModel(yaw,model));
    assert.equal(modelOf(kept),model,`${model} at ${yaw}`);
    assert.equal(Math.floor(Math.fround(kept/Math.fround(6.2831853))),model);
  }
});

test('the far picture takes over while a fifth of the twigs is left on high, later where the screen is coarser, and stands before the model goes',()=>{
  for (const [name,{tree:t}] of Object.entries(TIERS)) {
    assert.ok((t.full/t.out[0])**2.15>=(name==='high'?.2:.12),name);
    assert.ok(t.impostor[0]<t.impostor[1] && t.impostor[1]<=t.out[0] && t.cuts.at(-1)<t.out[0],name);
  }
});
