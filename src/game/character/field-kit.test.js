import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {buildKit,createFieldKit} from './field-kit.js';
import {createSleeves} from './sleeves.js';
import {squeezeDepth} from '../combat/first-person.js';

const bytes=readFileSync(new URL('../../../public/assets/game/people-2.glb',import.meta.url));
const asset=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
const skin=asset.skins.find(s=>asset.nodes[s.joints[0]].name.startsWith('player:'));
const bones=skin.joints.map(i=>({name:asset.nodes[i].name.split(':')[1]}));

test('both outfits bind to the production player rig with finite positions and normalized weights',()=>{
  for (const slot of [0,1]) {
    const geometry=buildKit(bones,slot);
    const {position,skinIndex,skinWeight}=geometry.attributes;
    assert.ok(position.array.every(Number.isFinite));
    assert.ok(skinIndex.array.every(i=>i<bones.length));
    assert.equal(skinIndex.count,position.count);
    assert.equal(skinWeight.count,position.count);
    for(let i=0;i<position.count;i++) assert.equal(skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i),1);
    geometry.computeBoundingBox();
    assert.ok(geometry.boundingBox.max.y>1.81 && geometry.boundingBox.max.y<1.9);
    geometry.dispose();
  }
});

test('kit shares the player skeleton, honors hidden first-person bodies and releases its geometry on exit',()=>{
  const group=new THREE.Group(),body=new THREE.SkinnedMesh();
  group.add(body);body.bind(new THREE.Skeleton(bones.map(()=>new THREE.Bone())));
  body.material.colorWrite=body.material.depthWrite=false;
  const kit=createFieldKit({bones,meshes:[body]});
  kit.set(0);kit.set(0);
  assert.equal(group.children.length,2);
  const accessory=group.children[1];
  assert.equal(accessory.skeleton,body.skeleton);
  assert.equal(accessory.material.colorWrite,false);
  let disposed=0;
  accessory.geometry.addEventListener('dispose',()=>disposed++);
  kit.set(-1);kit.dispose();
  assert.equal(disposed,1);
  assert.deepEqual(group.children,[body]);
});

test('the wrist display uses current health, preserves first-person depth and hides outside Zombies',()=>{
  const arm=new THREE.Mesh(new THREE.BufferGeometry(),squeezeDepth(new THREE.MeshStandardMaterial()));
  arm.name='FPS_left_support_arm';
  const sleeves=createSleeves(squeezeDepth);
  sleeves.attach(arm);sleeves.update({});
  assert.equal(arm.children.length,0);
  sleeves.update({slot:0,healthRatio:.24});
  const cuff=arm.children[0],shader={...THREE.ShaderLib.standard,uniforms:{}};
  cuff.material.onBeforeCompile(shader);
  assert.ok(shader.vertexShader.includes('near01'));
  assert.equal(shader.uniforms.uVitals.value,.24);
  sleeves.update({slot:0,healthRatio:1,time:3.25});
  assert.equal(shader.uniforms.uPulseClock.value,3.25);
  assert.equal(shader.uniforms.uVitals.value,1);
  sleeves.update({});
  assert.equal(cuff.visible,false);
});
