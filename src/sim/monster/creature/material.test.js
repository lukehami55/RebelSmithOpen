import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DRY,createCreatureMaterial} from './material.js';

test('what is under water is dropped by the corner, not by the pixel, and only where the game says there is water',()=>{
  const source=new THREE.MeshStandardMaterial();source.userData.metres=10;
  const material=createCreatureMaterial(source,{grain:new THREE.Texture()}),{vertexShader,fragmentShader}=THREE.ShaderLib.standard,shader={uniforms:{},vertexShader,fragmentShader};
  material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.uSea.value.x,DRY);
  assert.ok(Number.isNaN(shader.uniforms.uSea.value.y));
  assert.equal(shader.vertexShader.split('gl_Position = vec4( uSea.y )').length,2);
  assert.ok(shader.vertexShader.indexOf('#include <skinning_vertex>')<shader.vertexShader.indexOf('uSea.x'));
  assert.doesNotMatch(shader.fragmentShader,/\bdiscard\b/); // it would cost the whole body its early depth test
});
