import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createEffects} from './effects.js';
import {createDebris} from './debris.js';

test('feet throw brief dust or drops, with no dust from hard ground or tyre smoke on water',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),fx=createEffects(scene,{});
  const w={x:0,y:0,z:0,vx:5,vz:0,speed:5,steps:1,grounded:true,surface:'sand'};
  const count=dt=>{fx.particles.update(dt,camera);return fx.particles.live;};
  fx.footstep({...w,surface:'road'});
  fx.footstep({...w,grounded:false});
  fx.tyreSmoke(0,0,0,5,0,1,'water');
  assert.equal(count(.01),0);
  fx.footstep(w);
  assert.equal(count(.01),1);
  assert.equal(count(.5),0);
  fx.footstep({...w,wade:.1,waterY:.15});
  assert.equal(count(.01),3);
  assert.equal(count(1),0);
  const mark=x=>fx.skids.add('wheel',x,0,0,0,1,0,1,0,.2,1);
  const info=scene.getObjectByName('skids').geometry.attributes.aInfo.array;
  mark(0);mark(1);
  assert.ok(info.some(Boolean));
  fx.clear();mark(2);
  assert.ok(!info.some(Boolean));
  fx.dispose();
});

test('a debris reset cannot draw old instances and a lone expiry updates the GPU buffer',()=>{
  const scene=new THREE.Scene(),debris=createDebris(scene,()=>({y:0}));
  const mesh=scene.getObjectByName('debris chunk');
  function piece(x,life) {
    const d=debris.piece('chunk',{x,y:0,z:0,size:.1,life},()=>.5);
    d.rest=true;
    return d;
  }
  piece(0,8);piece(1,8);debris.update(.01);
  debris.clear();
  const first=piece(5,2);
  debris.update(.01);
  assert.equal(mesh.count,1);
  assert.equal(mesh.instanceMatrix.array[12],5);
  piece(6,9);
  debris.update(.01);
  const version=mesh.instanceMatrix.version;
  debris.update(2);
  assert.ok(!first.on);
  assert.ok(mesh.instanceMatrix.version>version);
  assert.equal(mesh.instanceMatrix.array[0],0);
  debris.update(8);
  assert.equal(mesh.count,0);
  debris.dispose();
});
