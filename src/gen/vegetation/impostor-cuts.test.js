import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {VegetationLod} from './lod.js';

const fake=()=>{
  const material=new THREE.MeshLambertMaterial(),farMaterial=new THREE.MeshLambertMaterial();
  material.defines={SEASON_LEAN:''};
  return {prototypes:{impostor:{material,farMaterial}},tiles:new Map()};
};

test('early leave (?impearly=1): both impostor builds take VEG_EARLY and lose it again, other defines kept, programs remade',()=>{
  const lod=fake(),{material,farMaterial}=lod.prototypes.impostor,v0=material.version;
  VegetationLod.prototype.setImpostorEarly.call(lod,true);
  assert.ok('VEG_EARLY' in material.defines && 'VEG_EARLY' in farMaterial.defines);
  assert.ok('SEASON_LEAN' in material.defines,'the season build is kept');
  assert.ok(material.version>v0,'needsUpdate');
  VegetationLod.prototype.setImpostorEarly.call(lod,false);
  assert.ok(!('VEG_EARLY' in material.defines) && !('VEG_EARLY' in farMaterial.defines));
  assert.ok('SEASON_LEAN' in material.defines);
});

test('far shadows (?farshadow=0): only far-tree meshes stop reading the shadow maps, and read them again when switched back',()=>{
  const lod=fake(),{material,farMaterial}=lod.prototypes.impostor;
  const near=new THREE.Mesh(new THREE.BufferGeometry(),material),far=new THREE.Mesh(new THREE.BufferGeometry(),farMaterial);
  near.receiveShadow=far.receiveShadow=true;
  lod.tiles.set('0,0',{meshes:[near,far]});
  VegetationLod.prototype.setFarShadow.call(lod,false);
  assert.equal(near.receiveShadow,true);
  assert.equal(far.receiveShadow,false);
  VegetationLod.prototype.setFarShadow.call(lod,true);
  assert.equal(far.receiveShadow,true);
});
