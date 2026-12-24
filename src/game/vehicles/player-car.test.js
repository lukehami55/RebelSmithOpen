import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {soilAfter} from './player-car.js';
import {createCameraRig} from '../camera.js';
import {FIRES,engineBlend,engineLoop} from '../audio/synth.js';

const on=(surface,speed=20)=>({speed,wheels:Array.from({length:4},()=>({contact:true,surface}))});
const after=(s,seconds,soil=.12,wet=0)=>{for (let t=0;t<seconds;t+=.1) soil=soilAfter(soil,s,.1,wet);return soil;};

test('dirt builds with the miles, faster in the wet and off the road, and water takes it away',()=>{
  const street=after(on('road'),600),rain=after(on('road'),600,.12,1),field=after(on('grass',8),120);
  assert.ok(street>.5 && street<rain && rain<=1);
  assert.ok(field>after(on('road',8),120)+.1);
  assert.equal(after(on('road',0),600),.12);
  assert.ok(after(on('water',3),12,1)<.05);
});

test('the engine is blended from at most two recordings of equal power at any speed',()=>{
  for (let fire=20;fire<900;fire*=1.07) {
    const w=engineBlend(fire);
    assert.ok(w.filter(v=>v>0).length<=2);
    assert.ok(Math.abs(w.reduce((s,v)=>s+v*v,0)-1)<1e-9);
  }
  assert.equal(engineBlend(FIRES[2])[2],1);
  const tone=d=>{let step=0,all=0;for (let i=1;i<d.length;i++) {step+=(d[i]-d[i-1])**2;all+=d[i]**2;}return step/all;};
  const shut=engineLoop(24000,0,FIRES[1],{seconds:.6}),open=engineLoop(24000,1,FIRES[1],{seconds:.6});
  assert.ok([...shut,...open].every(v=>Math.abs(v)<=.7001));
  assert.ok(tone(open)>tone(shut)*1.5); // load is heard as a harder, brighter note, not only a louder one
});

test('the head in the cabin gives way by centimetres and comes back',()=>{
  const camera=new PerspectiveCamera(),rig=createCameraRig(camera,{colliders:()=>[],groundAt:()=>null});
  const view={x:0,y:1,z:0,qx:0,qy:0,qz:0,qw:1,speed:20,vx:0,vz:20,steer:0,accel:[0,0,0]},vehicle={heading:()=>0,view,model:{cockpit:{x:0,y:.4,z:0},hood:{x:0,y:.5,z:1}}};
  rig.setMode('drive',{yaw:0});rig.setView('cockpit');rig.snap();
  const run=n=>{for (let i=0;i<n;i++) rig.update(1/60,{vehicle,input:{}});return camera.position.clone();};
  const rest=run(120);
  view.accel=[0,0,9];
  const pushed=run(60);
  assert.ok(pushed.z<rest.z-.01 && pushed.z>rest.z-.04);
  view.accel=[0,0,-60];
  assert.ok(Math.abs(run(30).z-rest.z)<.04);
  view.accel=[0,0,0];
  assert.ok(run(180).distanceTo(rest)<1e-3);
  rig.shaking=0;view.accel=[9,0,9];
  assert.ok(run(60).distanceTo(rest)<1e-6);
});
