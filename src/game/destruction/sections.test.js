import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {panels} from './panels.js';
import {carried,fallingBays,fallingHouse,fallingTower,leaves,section,turned} from './sections.js';
import {createHeap} from './heap.js';
import {createWreck} from './wreck.js';
import {poseOf} from './piece-pose.js';
import {rng} from '../../core/rng.js';

const LAYOUT=[{name:'position',size:3,type:Float32Array},{name:'normal',size:3,type:Float32Array}];
/** A wall or a slab from a corner along u and v. */
const sheet=(o,u,v,material='bldgWall')=>{const n=new THREE.Vector3(...u).cross(new THREE.Vector3(...v)).normalize(),at=(a,b)=>[0,1,2].map(i=>o[i]+u[i]*a+v[i]*b).concat(n.x,n.y,n.z);return {material,stride:6,layout:LAYOUT,count:6,data:new Float32Array([at(0,0),at(1,0),at(1,1),at(0,0),at(1,1),at(0,1)].flat())};};
/** A box of a house, walls facing out, 10 by 8, with a flat roof. */
const house=(h=5)=>[sheet([0,0,8],[10,0,0],[0,h,0]),sheet([10,0,8],[0,0,-8],[0,h,0]),sheet([10,0,0],[-10,0,0],[0,h,0]),sheet([0,0,0],[0,0,8],[0,h,0]),sheet([0,h,8],[10,0,0],[0,0,-8],'bldgRoof')];
const b={x:5,z:4,base:0,height:5,material:'wood'};

test('a section moves by one closed form: its speed is the slope of its way',()=>{
  const s=section([1,0,2],[0,0,1],{k:2,th0:.06,w:.5,acc:[.3,-2,0]});
  for (const t of [.1,.5,.9]) {
    const a=carried(s,[1.5,3,2.5],t-1e-4).slice(),c=carried(s,[1.5,3,2.5],t+1e-4).slice(),m=carried(s,[1.5,3,2.5],t);
    for (let i=0;i<3;i++) assert.ok(Math.abs((c[i]-a[i])/2e-4-m[3+i])<1e-3,`${t} ${i}`);
  }
  assert.deepEqual(carried(s,[1.5,3,2.5],0).slice(0,3),[1.5,3,2.5]);
});
test('a wall goes over about its foot, out from the house, and is let go before it is through the ground',()=>{
  const clusters=panels(house(),{cell:1.4,seed:2}),list=fallingHouse(clusters,b,{x:40,y:1,z:4},()=>0,()=>false,()=>.3),wall=clusters.filter(c=>Math.abs(c.face.n[2]-1)<.01);
  assert.ok(wall.length>10);
  for (const c of wall) {
    const s=list[c.sec];
    assert.ok(s.hinge && Math.abs(s.p[1])<.3,'foot '+s.p[1]);
    const q=leaves(s,c,0);
    assert.ok(q.at[1]>-.05,'through the ground '+q.at[1]);
    if (c.c[1]>3) assert.ok(q.at[2]>c.c[2]+1,'out '+(q.at[2]-c.c[2]));
  }
  // Pieces that touch share the way they go: a wall is a few sections, not a swarm.
  assert.ok(new Set(wall.map(c=>c.sec)).size<=3);
});
test('a wall with a neighbour before it falls in',()=>{
  const clusters=panels(house(),{cell:1.4,seed:2}),list=fallingHouse(clusters,b,{x:40,y:1,z:4},()=>0,(x,z)=>z>9,()=>.3);
  for (const c of clusters.filter(c=>Math.abs(c.face.n[2]-1)<.01)) assert.ok(leaves(list[c.sec],c,0).at[2]<=c.c[2]+.01);
});
test('what stands over the blow in a tall one sinks as one',()=>{
  const clusters=panels(house(40),{cell:2.4,seed:2}),list=fallingTower(clusters,{...b,height:40},{x:0,y:12,z:4},9,()=>.5),high=clusters.filter(c=>c.sec>=0);
  assert.equal(list.length,1);
  assert.ok(high.length && high.every(c=>c.c[1]>=12) && clusters.every(c=>c.sec>=0 || c.c[1]<12));
  const at=high.map(c=>carried(list[0],c.c,1).slice(0,3)),far=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
  for (let i=1;i<at.length;i++) assert.ok(Math.abs(far(at[i],at[0])-far(high[i].c,high[0].c))<1e-6,'keeps its shape');
  assert.ok(Math.abs(turned(list[0],2))<.15,'hardly leans');
});
test('one that leans comes down with every part of it: no foot of it swings up and hangs there while the rest falls',()=>{
  const wide=[sheet([0,0,60],[60,0,0],[0,200,0]),sheet([60,0,60],[0,0,-60],[0,200,0]),sheet([60,0,0],[-60,0,0],[0,200,0]),sheet([0,0,0],[0,0,60],[0,200,0])],clusters=panels(wide,{cell:6,seed:2}),list=fallingTower(clusters,{x:30,z:30,base:0,height:200,material:'glass'},{x:30,y:32,z:30},60,()=>.5,{lean:{dx:1,dz:0,by:.7}}),high=clusters.filter(c=>c.sec>=0);
  assert.ok(high.length>50);
  for (const c of high) for (let t=.4,last=c.c[1];t<3.4;t+=.4) {const y=carried(list[c.sec],c.c,t)[1];assert.ok(y<last+.02,`${c.c} at ${t.toFixed(1)}: ${last} -> ${y}`);last=y;}
});
test('a front that breaks off high up tumbles as it comes down; it does not spin like a drill',()=>{
  const clusters=panels([sheet([0,140,8],[18,0,0],[0,14,0])],{cell:2.4,seed:2}),list=fallingBays(clusters,()=>0,()=>[0,1],()=>1);
  assert.equal(list.length,1);
  for (const c of clusters) {
    const q=leaves(list[0],c,0),[,,,vx,vy,vz]=q.at;
    assert.ok(q.t>5 && q.at[1]<2,'all the way down: '+q.at[1]);
    assert.ok(Math.abs(q.turn)<9 && Math.hypot(vx,vz)<22 && Math.abs(vy)<75,`${q.turn} ${vx} ${vy} ${vz}`);
  }
});
test('on its way a piece never jumps: from the wall to the air to the ground to its rest',()=>{
  const wreck=createWreck(new THREE.Scene(),{heap:createHeap()}),base=new THREE.MeshStandardMaterial(),clusters=panels(house(),{cell:1.4,seed:2}),random=rng(4),sections=fallingHouse(clusters,b,{x:12,y:1,z:4},()=>0,()=>false,random);
  const h=wreck.add(clusters,{materialFor:()=>base,ground:()=>0,random,sections,move(c,k) {
    if (c.sec<0) return {x:c.c[0]+k()*3,z:c.c[2]+k()*3,start:k()*.2,vy:3*k(),spin:1};
    const s=sections[c.sec],q=leaves(s,c,0),[x,,z,vx,vy,vz]=q.at;
    return {x:x+vx*.2,z:z+vz*.2,start:s.start+q.t,vy:vy*.8,spin:0,sec:c.sec,from:q.at.slice(0,3),axis:s.axis,turn:q.turn};
  }}),data=h.page.data,held=new Set();
  assert.equal(h.count,clusters.length+sections.length);
  for (let i=0;i<clusters.length;i++) {
    let was=poseOf(data,i,0);
    for (let t=1/240;t<4;t+=1/240) {
      const now=poseOf(data,i,t),step=Math.hypot(...now.at.map((v,k)=>v-was.at[k])),turn=2*Math.acos(Math.min(1,Math.abs(now.q.dot(was.q))));
      if (now.part==='held') held.add(i);
      assert.ok(step<.12,`piece ${i} at ${t.toFixed(3)} s ${was.part} > ${now.part}: ${step.toFixed(2)} m`);
      assert.ok(turn<.35,`piece ${i} at ${t.toFixed(3)} s ${was.part} > ${now.part}: ${turn.toFixed(2)} rad`);
      was=now;
    }
    const lies=data.subarray(i*24+4,i*24+7);
    assert.ok(Math.hypot(...was.at.map((v,k)=>v-lies[k]))<.01,'rests where it was planned');
  }
  assert.ok(held.size>clusters.length*.9,'most go with a section: '+held.size);
  wreck.dispose();base.dispose();
});
