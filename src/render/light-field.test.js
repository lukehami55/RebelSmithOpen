import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {env} from './environment.js';
import {createLamps} from './lamps.js';
import {createLightField,carried,SHELTER} from './light-field.js';

test('a shared threshold lights once, and fixed and moving lights use the same dusk weight',()=>{
  const frontage=[{kind:'tower',door:{x:0,z:2,dirX:0,dirZ:1,lift:.5}}];
  const tiles=[[-20,-20,0,20],[0,-20,20,20]].map(bounds=>({bounds,meta:{buildings:{frontage}}}));
  const world={tiles,onTile(){},groundAt:()=>({y:4})};
  let draws=0,mesh;
  const renderer={shadowMap:{autoUpdate:true},autoClear:false,getClearColor(){},setClearColor(){},getClearAlpha:()=>1,
    setRenderTarget(){},compile(){},render(scene){draws++;mesh=scene.children[0];}};
  const lamps=createLamps({scene:new THREE.Scene(),instancer:{tiles:[]},world,renderer});
  const camera={position:new THREE.Vector3()};
  carried[5].r=carried[6].r=env.uNight.value=0;
  lamps.update(camera,0);
  assert.equal(draws,0);
  env.uNight.value=.25;
  env.beams.push({x:0,y:5,z:5,ux:0,uz:1,reach:42,rgb:[1,.95,.85],k:1.5});
  lamps.update(camera,0);
  assert.equal(draws,1);
  assert.equal(mesh.geometry.instanceCount,2);
  const {aim,place,tone}=mesh.geometry.attributes;
  assert.equal(aim.getZ(0),3);
  assert.equal(aim.getZ(1),1);
  assert.ok(Math.abs(place.getY(0)-7.3)<1e-5);
  assert.equal(tone.getX(1),1.5);
  assert.equal(mesh.material.uniforms.night,env.uNight);
  assert.equal(renderer.shadowMap.autoUpdate,true);
  assert.equal(renderer.autoClear,false);
  env.beams.length=0;
  env.uNight.value=1;
  lamps.update(camera,0);
  assert.equal(mesh.geometry.instanceCount,1);
});

test('runoff still uses the shelter strip in daylight after snow recedes',()=>{
  const field=createLightField({scene:new THREE.Scene(),renderer:{}});
  let draws=0;
  field.shelter={draw(renderer,target,x,z,y){
    draws++;
    assert.deepEqual([x,z,y],[-SHELTER/2,-SHELTER/2,256]);
    assert.equal(target.scissor.w,SHELTER);
    return true;
  }};
  env.uNight.value=carried[6].r=0;
  const eye={x:1,y:265,z:-1};
  for (const wet of [0,.1,0]) {
    carried[5].r=wet;
    field.update(eye);
    assert.equal(carried[3].r,0);
    assert.equal(carried[3].g,wet?1:0);
  }
  assert.equal(draws,1);
});
