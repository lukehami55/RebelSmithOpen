import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createWaterMirror} from './water-mirror.js';

test('the mirror is drawn into the same kind of target as the picture: same looks, nothing made twice',()=>{
  const world={waterAt:()=>null},make=like=>createWaterMirror({renderer:null,scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(),world,like}).target;
  const t=make({samples:4,depth:THREE.FloatType});
  assert.equal(t.samples,4);assert.equal(t.depthTexture.type,THREE.FloatType);assert.equal(t.texture.type,THREE.HalfFloatType);
  assert.equal(t.resolveDepthBuffer,false,'nobody reads its depth');
  assert.equal(make(null).depthTexture,null);
});
