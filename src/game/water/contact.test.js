import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createBoatPhysics} from './boats.js';
import {createWaterFx} from './fx.js';

const sheet={y:10,depth:5,flowX:0,flowZ:0,kind:'lake'};
const world=waterAt=>({colliders:()=>[],waterAt});
test('idle drift approaches current across headings, then loses way and settles on a still lake',()=>{
  const reach=world((x,z)=>z<0?{...sheet,flowZ:1.4,kind:'river'}:sheet);
  for (const [kind,yaw,hz] of [['runabout',0,30],['kayak',Math.PI/2,60],['pontoon',-.5,90]]) {
    const boat=createBoatPhysics(reach,{kind}),s=boat.state;
    boat.place(0,-42,yaw);
    let jump=0,exit=0;
    for (let i=0;i<66*hz;i++) {
      const old=s.vz,z=s.z;
      boat.update(1/hz);
      if (z<0 && s.z>=0) exit=s.vz;
      jump=Math.max(jump,Math.abs(old-s.vz));
    }
    assert.ok(exit>1.37 && exit<1.41 && jump<.12,kind+' drift '+exit+' jump '+jump);
    assert.ok(s.speed<.01 && Math.abs(s.pitch)<.015 && Math.abs(s.y-10)<.045,kind+' at rest');
  }
});

test('a shallow glancing contact sheds the inward velocity and keeps the hull moving along the bank',()=>{
  const boat=createBoatPhysics(world(x=>x<=0?null:{...sheet,depth:x*.25})),s=boat.state;
  boat.place(2.211,0,0);
  s.vx=-2;s.vz=7;
  boat.update(1/60);
  assert.ok(s.aground && s.hit<2.1 && s.vx>=0 && s.vz>6 && boat.floats());
});

test('a turning wake follows the bend, drifts with current and never bridges an idle gap',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  let samples=0;
  const fx=createWaterFx({scene,world:world(()=>{samples++;return {...sheet,flowX:.7};})});
  const m=new THREE.Matrix4(),flat=scene.getObjectByName('Water rings');
  const sample=i=>{flat.getMatrixAt(i,m);return {x:m.elements[12],z:m.elements[14],yaw:Math.atan2(m.elements[8],m.elements[10])};};
  try {
    // Simulate a dropped frame in a tight turn. Each group starts with the stern patch.
    fx.wake(1,0,0,0,6,1,10,'fishing');
    fx.wake(1,3,4,Math.PI/2,6,1,10,'fishing');
    fx.update(.05,camera);
    assert.equal(flat.count,9);
    const first=sample(0),last=sample(6),cost=samples;
    assert.ok(first.z<0 && first.yaw>0 && first.yaw<last.yaw && last.yaw<Math.PI/2);
    fx.update(.1,camera);
    assert.ok(sample(0).x>first.x+.06);
    for (let i=0;i<5;i++) fx.update(.1,camera);
    fx.wake(1,3,10,0,6,1,10,'fishing');
    assert.equal(samples,cost);
  } finally {fx.dispose();}
});

test('opposite powered turns heel in opposite directions and settle after power is cut',()=>{
  for (const steer of [-1,1]) {
    const boat=createBoatPhysics(world(()=>sheet)),s=boat.state;
    boat.place(0,0,0);
    for (let i=0;i<600;i++) boat.update(1/60,{throttle:1,steer:i>=480?steer:0});
    assert.ok(s.yaw*steer<-.6 && s.roll*steer<-.05 && Math.abs(s.roll)<.2);
    for (let i=0;i<1800;i++) boat.update(1/60);
    assert.ok(s.speed<.025 && Math.abs(s.roll)<.015 && s.plane<.01);
  }
});
