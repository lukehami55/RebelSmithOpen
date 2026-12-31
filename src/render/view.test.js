import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {passKey} from './view.js';

test('a pass counts as another where its material, or the kind of picture it goes to, is another; not for the next picture of the same kind',()=>{
  const material=new THREE.ShaderMaterial(),quad=new THREE.Mesh(new THREE.PlaneGeometry(),material),scene=new THREE.Scene().add(quad);
  const small=new THREE.WebGLRenderTarget(4,4),large=new THREE.WebGLRenderTarget(8,8),half=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType});
  assert.equal(passKey(scene,small),passKey(quad,large));
  assert.notEqual(passKey(quad,small),passKey(quad,half));assert.notEqual(passKey(quad,small),passKey(quad,null));
  assert.notEqual(passKey(quad,small),passKey(new THREE.Mesh(quad.geometry,new THREE.ShaderMaterial()),small));
});
