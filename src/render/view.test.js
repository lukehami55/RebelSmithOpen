import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGate,passKey} from './view.js';

test('a pass counts as another where its material, or the kind of picture it goes to, is another; not for the next picture of the same kind',()=>{
  const material=new THREE.ShaderMaterial(),quad=new THREE.Mesh(new THREE.PlaneGeometry(),material),scene=new THREE.Scene().add(quad);
  const small=new THREE.WebGLRenderTarget(4,4),large=new THREE.WebGLRenderTarget(8,8),half=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType});
  assert.equal(passKey(scene,small),passKey(quad,large));
  assert.notEqual(passKey(quad,small),passKey(quad,half));assert.notEqual(passKey(quad,small),passKey(quad,null));
  assert.notEqual(passKey(quad,small),passKey(new THREE.Mesh(quad.geometry,new THREE.ShaderMaterial()),small));
});

test('of the passes a hidden picture draws what none has had, a few at a time, and all of them once more when asked',()=>{
  const gate=createGate(),picture=(keys,most=2)=>{gate.begin(most);return [keys.filter(k=>gate.draws(k)).join(''),gate.end()];};
  assert.deepEqual(picture(['a','b','c']),['ab',1]);
  assert.deepEqual(picture(['a','b','c']),['c',0]);
  assert.deepEqual(picture(['a','b','c']),['',0]);
  gate.again();
  assert.deepEqual(picture(['a','d','b','e','f']),['adbe',1],'the new ones still by twos');
  assert.deepEqual(picture(['a','d','b','e','f']),['adbef',0]);
  assert.deepEqual(picture(['a','f']),['',0]);
});
