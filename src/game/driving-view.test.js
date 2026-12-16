import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {createCameraRig} from './camera.js';

function drive() {
  const camera=new PerspectiveCamera(),rig=createCameraRig(camera,{colliders:()=>[],groundAt:()=>null});
  const vehicle={heading:()=>0,view:{x:0,y:1,z:0,qx:0,qy:0,qz:0,qw:1,speed:0,vx:0,vz:0,accel:[0,0,0]},model:{}};
  rig.setMode('drive',{yaw:0});
  return {camera,rig,step:lookBack=>rig.update(1/60,{vehicle,input:{lookBack}})};
}

test('chase pauses after orbit, then recentres even at rest',()=>{
  const {rig,step}=drive();
  rig.turn(.9,.5);
  for (let i=0;i<60;i++) {rig.turn(0,0);step();}
  assert.ok(Math.abs(rig.look.orbit+.9)<1e-6 && rig.look.pitch>.6);
  for (let i=0;i<150;i++) step();
  assert.ok(Math.abs(rig.look.orbit)<.001 && Math.abs(rig.look.pitch-.2)<.001);
});

test('look back cuts to a rear view and restores the chosen view on release',()=>{
  const {camera,rig,step}=drive();
  for (const view of ['chase','hood','cockpit']) {
    rig.setView(view);step(true);
    assert.ok(camera.position.z>4 && !rig.inCar);
    step(false);
    assert.ok(camera.position.z<2);
    assert.equal(rig.driveView,view);
    assert.equal(rig.inCar,view!=='chase');
  }
});

test('a fresh drive starts in third person and the view control cycles back to chase',()=>{
  const rig=createCameraRig(new PerspectiveCamera(),{});
  rig.setMode('drive');
  assert.equal(rig.driveView,'chase');
  assert.equal(rig.inCar,false);
  for (const view of ['hood','cockpit','chase']) {
    rig.toggleView();
    assert.equal(rig.driveView,view);
    assert.equal(rig.inCar,view!=='chase');
  }
});

test('walking and drone views leave the chosen driving camera alone',()=>{
  const rig=createCameraRig(new PerspectiveCamera(),{});
  for (const view of ['chase','cockpit','hood']) {
    rig.setView(view);
    rig.setMode('walk');
    rig.toggleView();
    rig.setMode('fly');
    rig.toggleView();
    rig.setMode('drive');
    assert.equal(rig.driveView,view);
  }
});
