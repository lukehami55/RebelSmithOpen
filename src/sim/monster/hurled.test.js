import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {SIZE,createHurled} from './hurled.js';
import {cast,courses,torn,within} from './masonry.js';

const nothing=()=>{},effects={smoke:nothing,particles:{fire:nothing},debris:{piece:nothing},explosion:nothing};
const thrown=(goal,seconds=4,dt=1/60)=>{
  const h=createHurled({scene:new THREE.Scene(),effects}),path=[];
  h.reach(()=>({x:0,y:40,z:0}));for (let t=0;t<2.4;t+=dt) h.update(dt);
  h.loose(goal,seconds,1);
  return {h,path,step() {h.update(dt);const m=h.spot;if (m) path.push({x:m.x,y:m.y,z:m.z});}};
};

test('a piece that is not struck comes to the player wherever they have gone, and goes on by them as it came',()=>{
  let t=0;const goal=()=>({x:3+t*2,y:30,z:100}),{h,path,step}=thrown(goal);
  while (!h.arrived && t<6) {step();t+=1/60;}
  assert.ok(h.arrived);const p=path.at(-1),q=path.at(-2),g=goal();
  assert.ok(Math.hypot(p.x-g.x,p.y-g.y,p.z-g.z)<2.5,`${Math.hypot(p.x-g.x,p.y-g.y,p.z-g.z)} m off`);
  assert.ok(p.z>q.z);
  // No jerk and no turning back at the very end.
  for (let i=2;i<path.length;i++) {const [a,b,c]=path.slice(i-2,i+1),pull=Math.hypot(c.x-2*b.x+a.x,c.y-2*b.y+a.y,c.z-2*b.z+a.z);assert.ok(pull<.12,`a jerk of ${pull} m at ${i} of ${path.length}`);assert.ok(c.z>b.z);}
  const v=h.pass();
  assert.ok(v.z>23 && Math.abs(v.x)<v.z*.4,'on past the player, not back');assert.ok(h.passed && !h.flying && !h.spot);
  for (let i=0;i<200;i++) h.update(1/60);
  assert.ok(!h.passed);
});
test('the piece is a house at its true size: bricks of a hand, whole faces only, nothing beyond its reach, soon made',()=>{
  const at=performance.now(),parts=torn(),took=performance.now()-at;let faces=0;
  for (const g of Object.values(parts)) {
    const p=g.attributes.position.array,n=g.attributes.normal.array;faces+=p.length/9;
    assert.ok(p.every(Number.isFinite) && n.every(Number.isFinite) && g.attributes.uv.array.every(Number.isFinite));
    g.computeBoundingSphere();assert.ok(g.boundingSphere.radius<SIZE*1.35,`${g.boundingSphere.radius}`);
  }
  assert.ok(faces<60000,`${faces} faces`);assert.ok(took<3000,`${took} ms`);
  // A single brick's end: seven and a half centimetres high.
  const p=parts.brick.attributes.position.array;let least=9;
  for (let i=0;i<p.length;i+=18) {const y=[0,1,2,3,4,5].map(k=>p[i+k*3+1]);const h=Math.max(...y)-Math.min(...y);if (h>.02) least=Math.min(least,h);}
  assert.ok(least<.08,`${least}`);
  for (const {color,height,size} of [courses(64),cast(64)]) {assert.equal(color.length,size*size*4);assert.equal(height.length,color.length);}
  const square=[[0,0],[4,0],[4,4],[0,4]];assert.equal(within(square,2,2),2);assert.ok(within(square,6,2)===-2);
});
test('a second before it is there its torn side is to the player, and it turns at a steady roll all the way',()=>{
  for (const goal of [{x:4,y:30,z:100},{x:-80,y:50,z:-30}]) {
    const scene=new THREE.Scene(),h=createHurled({scene,effects}),mesh=scene.children[0],dt=1/60;
    h.reach(()=>({x:0,y:40,z:0}));for (let t=0;t<2.6;t+=dt) h.update(dt);
    h.loose(()=>goal,5,1);let q=mesh.quaternion.clone(),least=9,most=0;
    for (let i=0;i<240;i++) {h.update(dt);const turned=q.angleTo(mesh.quaternion)/dt;least=Math.min(least,turned);most=Math.max(most,turned);q.copy(mesh.quaternion);}
    const eye=new THREE.Vector3(goal.x,goal.y-40,goal.z).normalize().applyQuaternion(mesh.quaternion.clone().invert());
    assert.ok(eye.x>.8,`${eye.toArray()}`);assert.ok(least>.2 && most<1.7 && most-least<.05,`${least} ${most}`);
  }
});
test('struck, or let go of, there is nothing of it left to strike',()=>{
  const {h,step}=thrown(()=>({x:0,y:30,z:90}));
  for (let i=0;i<60;i++) step();
  assert.ok(h.flying && h.spot && h.volumes);assert.equal(h.take(),true);
  assert.ok(!h.flying && !h.spot && !h.volumes && !h.passed);assert.equal(h.take(),false);
});
