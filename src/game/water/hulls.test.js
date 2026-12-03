import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {collideHulls,hullOverlap} from './hulls.js';
import {gripOf,oarPose} from './oars.js';
import {SEATS} from './seats.js';

const hull=(x,z,o={})=>({x,z,yaw:0,vx:0,vz:0,wy:0,length:6,width:2.4,mass:1000,...o});
test('hulls side by side do not touch, crossing ones do, and momentum is kept',()=>{
  assert.equal(hullOverlap(hull(0,0),hull(2.5,0)),null);
  assert.ok(hullOverlap(hull(0,0),hull(0,3.9,{yaw:Math.PI/2})));
  const a=hull(0,0,{vz:6}),b=hull(.2,5.4,{mass:500});
  assert.ok(collideHulls(a,b)>5);
  assert.ok(Math.abs(a.vz*1000+b.vz*500-6000)<1 && b.vz>a.vz);
  assert.ok(!hullOverlap(a,b) || hullOverlap(a,b).depth<.05);
  const wall=hull(0,5,{mass:Infinity}),c=hull(0,0,{vz:4});
  collideHulls(c,wall);
  assert.equal(wall.z,5);
  assert.ok(c.vz<=0);
});
test('a glancing blow turns both',()=>{
  const a=hull(0,0,{vz:5}),b=hull(1.6,4.6);
  collideHulls(a,b);
  assert.ok(a.wy!==0 && b.wy!==0);
});
test('oars sit in their locks, the blades reach the water in the drive and clear it coming back, hands stay on the grips',()=>{
  const m=new THREE.Matrix4(),v=new THREE.Vector3(),blade=p=>v.set(1.74,0,0).applyMatrix4(oarPose(p,1,m)).y;
  assert.ok(blade(.2)<-.05 && blade(.72)>.2);
  for (const side of [1,-1]) {
    const g=gripOf(.3,side,new THREE.Vector3()),lock=SEATS.rowboat.locks[side>0?0:1];
    assert.ok(Math.abs(g.distanceTo(new THREE.Vector3(...lock))-.64)<1e-6);
    assert.ok(g.x*side>0 && g.distanceTo(new THREE.Vector3(...SEATS.rowboat.hip))<.95,'within reach of the thwart');
  }
});
