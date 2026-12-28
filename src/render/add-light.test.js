import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {neverWet} from './add-light.js';
import {env} from './environment.js';

// The picture's alpha is what a wet road's mirror reads; a leaf's coverage stays in it.
test('leaves are blended toward dry while something is wet, and cost nothing else',()=>{
  const m=neverWet(new THREE.MeshLambertMaterial({alphaToCoverage:true})),was=env.uWet.value;
  try {
    env.uWet.value=0;assert.equal(m.blending,THREE.NormalBlending);
    env.uWet.value=1;assert.equal(m.blending,THREE.CustomBlending);
    assert.equal(m.transparent,false,'they are drawn among what is solid');
    assert.deepEqual([m.blendSrc,m.blendDst],[THREE.OneFactor,THREE.ZeroFactor],'the colour is as it was');
    // Over wet paving (alpha .5) a leaf that covers most of a pixel is dry to the mirror, and two are.
    const over=(a,d)=>a+d*(1-a);
    assert.deepEqual([m.blendSrcAlpha,m.blendDstAlpha],[THREE.OneFactor,THREE.OneMinusSrcAlphaFactor]);
    assert.ok(over(.9,.5)>.93 && over(.7,over(.7,.5))>.93);
  } finally {env.uWet.value=was;}
});
