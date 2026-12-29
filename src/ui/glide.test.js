import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGlide} from './glide.js';
import {descentShare} from './model-scene.js';

globalThis.matchMedia ??=()=>({matches:false});
const DT=1/60,open=()=>createGlide({colliders:()=>[],ground:()=>0});
const pose={x:0,y:27,z:-52,yaw:0,pitch:-.1};
/** The game's camera drives on at 5 m/s while the glide comes down to it. Returns the camera's places. */
function run(glide,seconds) {
  const camera=new THREE.PerspectiveCamera(60,1.6,.1,1000),out=[];
  for (let t=0;t<seconds;t+=DT) {
    const car=new THREE.Vector3(0,2.6,-7+5*t);
    camera.position.copy(car);camera.quaternion.setFromEuler(new THREE.Euler(-.05,Math.PI,0,'YXZ'));camera.fov=64;
    glide.update(DT,camera,null,60);
    out.push(camera.position.clone());
  }
  return out;
}
const speeds=l=>l.slice(1).map((p,i)=>p.distanceTo(l[i])/DT);

test('the model comes down without a halt: no break in its speed, and always a little still to go',()=>{
  const at=[];for (let t=0;t<8;t+=DT) at.push(900*descentShare(Math.min(1,t/2.6),Math.max(0,t-2.6),900));
  const v=at.slice(1).map((p,i)=>(p-at[i])/DT);
  assert.equal(at[0],0);assert.ok(v.every(s=>s>0));assert.ok(at.at(-1)<900 && at.at(-1)>897);
  for (let i=1;i<v.length;i++) assert.ok(Math.abs(v[i]-v[i-1])<16,`a break of ${v[i]-v[i-1]} m/s at ${i}`);
  // For a caller that waits for the pose itself it ends there, at rest.
  assert.equal(descentShare(1,0,900,0),1);
});
test('the world goes on from where the model is, at its speed, and ends in the car without a jolt',()=>{
  const glide=open(),live={position:[1,30,-58],quaternion:new THREE.Quaternion().setFromEuler(new THREE.Euler(-.1,Math.PI,0,'YXZ')).toArray(),speed:[-.6,-1.6,3.4],down:1};
  glide.begin(pose,60,live);
  const l=run(glide,4),v=speeds(l);
  assert.ok(l[0].distanceTo(new THREE.Vector3(...live.position))<.2,'it starts where the model is');
  assert.ok(Math.abs(v[0]-Math.hypot(...live.speed))<.6,`and as fast (${v[0]})`);
  for (let i=1;i<v.length;i++) assert.ok(Math.abs(v[i]-v[i-1])<1.6,`a jolt of ${v[i]-v[i-1]} m/s at ${i}`);
  assert.ok(Math.abs(v.at(-1)-5)<1e-6 && !glide.on);
});
test('a model that stands inside a house, or far off, is not gone on from',()=>{
  const box={kind:'building',type:'prism',ring:[[-9,-70],[9,-70],[9,-53],[-9,-53]],y0:0,y1:60},glide=createGlide({colliders:()=>[box],ground:()=>0});
  for (const [g,position] of [[glide,[1,30,-58]],[open(),[1,300,-400]]]) {
    g.begin(pose,60,{position,quaternion:[0,0,0,1],speed:[9,9,9]});
    assert.ok(run(g,.1)[0].distanceTo(new THREE.Vector3(0,27,-52))<.1);
  }
});
