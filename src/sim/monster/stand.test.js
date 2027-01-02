import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createStand} from './stand.js';
import {TITAN} from './figure.js';

/** A town of blocks on a grid of 40 m, `high(i,j)` metres tall, and a helicopter over its middle that looks at a monster beneath. */
function hover(high,y=70) {
  const top=(x,z)=>{const u=((x%40)+40)%40,v=((z%40)+40)%40;return u<28 && v<28?high(Math.floor(x/40),Math.floor(z/40)):0;};
  const view={groundAt:()=>({y:0}),solids:{crowns:(x,z,r,out)=>out},raycast(x,y0,z,dx,dy,dz,max) {
    for (let t=.6;t<max;t+=2) {const h=top(x+dx*t,z+dz*t);if (h>1 && y0+dy*t<h) return {t,x:x+dx*t,y:y0+dy*t,z:z+dz*t};}
    return null;
  }};
  const camera=new THREE.PerspectiveCamera(50,16/9,.1,4000),stand=createStand({camera,arena:{view},canopy:{forget() {},shows:()=>true,near:()=>false},ground:()=>({y:0}),roofs:{need:(x,z)=>top(x,z)+9,room:(x,z)=>top(x,z)+9,wide:(x,z)=>top(x,z)+9,tight:(x,z)=>top(x,z)+4},calm:true});
  const m={x:35,y:0,z:90,dx:0,dz:-1},go=(parts,seconds)=>{for (let t=0;t<seconds;t+=1/30) {const done=stand.up(parts);stand.frame(1/30,m,{seek:false});if (done) return t;}return Infinity;};
  stand.reset();stand.position.set(34,y,34);for (let k=0;k<20;k++) stand.frame(1/30,m,{seek:false});
  return {stand,camera,go,m};
}
const beast=m=>[10,30,50].map(y=>({x:m.x,y:m.y+y,z:m.z,r:14,solid:true}));

test('with the town wrecked on every side of it, it rises until that lies beneath the picture, and looks at the town beyond: not into bare sky',()=>{
  const {stand,go,camera,m}=hover((i,j)=>Math.hypot(i,j)<6?0:26),parts=beast(m);
  for (let a=0;a<6.28;a+=.2) for (const r of [60,110]) parts.push({x:34+Math.sin(a)*r,y:16,z:34+Math.cos(a)*r,r:12});
  assert.ok(go(parts,8)<8);assert.ok(stand.level);assert.ok(camera.position.y>76);assert.ok(!stand.sees(parts.filter(p=>!p.solid),12));
});
test('where the town stands on one side it looks there, and hardly rises',()=>{
  const {stand,go,camera,m}=hover(()=>24),parts=beast(m);
  for (let s=0;s<200;s+=14) parts.push({x:35,y:1,z:60+s,r:15});
  assert.ok(go(parts,8)<8);assert.ok(stand.level);assert.ok(camera.position.y<90);
});
test('with no town left anywhere there is still the sky, and it is told so in time',()=>{
  const {stand,go,m}=hover(()=>0),t=go(beast(m),12);
  assert.ok(t<12);assert.ok(!stand.level);
});
