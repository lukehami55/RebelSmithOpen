import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createDebris} from './debris.js';
import {createGlow} from './glow.js';
import {createTracers} from './tracers.js';

test('empty effect pools leave the render list and become drawable again on reuse',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const groundAt=()=>({y:0}),world={groundAt};
  const debris=createDebris(scene,groundAt),glow=createGlow(scene),tracers=createTracers(scene);
  const visible=()=>scene.children.filter(m=>m.visible).map(m=>m.name).sort();
  assert.deepEqual(visible(),[]);
  for (let i=0;i<2;i++) {
    debris.piece('chunk',{x:0,y:2,z:-5,size:.2},()=>.5);
    glow.flash(0,1,-5,3,.2,[1,1,1]);
    glow.cloud(0,.5,-5,3,.2,.45,1);
    tracers.add(0,1,-5,1,1,-6);
    debris.update(.01);glow.update(.1,camera,world);tracers.update(.01,camera);
    assert.deepEqual(visible(),['debris chunk','fire light','smoke shade','tracers']);
    debris.clear();glow.update(.5,camera,world);tracers.update(.5,camera);
    assert.deepEqual(visible(),[]);
  }
  debris.dispose();glow.dispose();tracers.dispose();
  assert.equal(scene.children.length,0);
});
