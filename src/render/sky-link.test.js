import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createSky,linkReflection} from './sky.js';

const card=()=>{
  const r={target:null,asked:[],open:[],getContext:()=>null,initTexture() {},getRenderTarget:()=>r.target,setRenderTarget(t) {r.target=t;},
    compileAsync(o) {const found=[];o.traverse(m=>{if (m.material) found.push(m.material);});r.asked.push([r.target,...found]);return new Promise(done=>r.open.push(done));}};
  return r;
};
const beat=()=>new Promise(done=>setTimeout(done));

test('the sky is mirrored for the first time only when the programs for it are linked',async t=>{
  let mirrored=0;
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>{mirrored++;return new THREE.WebGLRenderTarget(1,1);});
  const renderer=card(),coming=createSky(renderer,new THREE.Scene());
  await beat();
  assert.equal(renderer.asked.length,3,'the sky, what clears the cube, the filter');
  assert.ok(renderer.asked.every(a=>a[0]?.isWebGLRenderTarget && a[0].texture.type===THREE.HalfFloatType),'each for what it is drawn into');
  assert.equal(renderer.target,null);
  renderer.open.slice(0,2).forEach(done=>done());await beat();
  assert.equal(mirrored,0);
  renderer.open[2]();
  assert.ok((await coming).environment);assert.equal(mirrored,1);
});
test('the filter linked ahead is the one three draws with, and a three that names it otherwise still gives a sky',async t=>{
  const renderer=card(),pmrem=new THREE.PMREMGenerator(renderer),studio=new THREE.Scene(),ready=linkReflection(renderer,pmrem,studio);
  const filter=renderer.asked[2][1],box=renderer.asked[1][1];
  assert.equal(filter,pmrem._ggxMaterial);
  pmrem._setSize(256);pmrem._allocateTargets();
  assert.equal(pmrem._ggxMaterial,filter,'fromScene makes no other');
  // As three's own (PMREMGenerator.js _sceneToCubeUV).
  assert.deepEqual([box.type,box.side,box.depthWrite,box.depthTest],['MeshBasicMaterial',THREE.BackSide,false,false]);
  renderer.open.forEach(done=>done());(await ready)();
  assert.equal(await linkReflection(renderer,{},studio),undefined);
});
