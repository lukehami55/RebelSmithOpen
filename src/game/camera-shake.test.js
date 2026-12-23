import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {createCameraRig} from './camera.js';

test('the shake setting scales every shake, down to a still camera',()=>{
  const moved=share=>{
    const camera=new PerspectiveCamera(),rig=createCameraRig(camera,{groundAt:()=>null,colliders:()=>[]});
    const drone={state:{x:0,y:20,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,roll:0,tiltX:0,tiltZ:0}};
    rig.shaking=share;rig.setMode('fly',{yaw:0,time:.01});rig.snap();
    for (let k=0;k<200;k++) rig.update(1/60,{drone,input:{}});
    const at=camera.position.clone();
    rig.shake(1);
    let most=0;
    for (let k=0;k<12;k++) {rig.update(1/60,{drone,input:{}});most=Math.max(most,camera.position.distanceTo(at));}
    return most;
  };
  const full=moved(1),half=moved(.5);
  assert.ok(full>.05 && half>0 && half<full);
  assert.ok(moved(0)<1e-3);
});
