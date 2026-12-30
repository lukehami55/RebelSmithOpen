// What fell onto a floor of a standing building falls again when that floor goes: it never hangs in the air, never jumps, and undo puts it back.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createWreck} from './wreck.js';
import {createHeap} from './heap.js';
import {poseOf} from './piece-pose.js';
import {rng} from '../../core/rng.js';
import {markPart,openJournal} from '../../world/undo.js';

const make=()=>{
  const heap=createHeap(),wreck=createWreck(new THREE.Scene(),{heap}),ruin=new THREE.MeshStandardMaterial(),random=rng(5);
  const h=wreck.add([],{materialFor:()=>ruin,ruin,ground:()=>0,random,extra:60,owner:'b:1',where:k=>[k()*8,11+k()*2,k()*8],move:c=>({x:c.c[0],z:c.c[2],start:k0(c),vy:0,spin:.4,floor:c.c[0]<6?9:-Infinity})});
  return {heap,wreck,h,random,run(s) {for (let t=0;t<s;t+=1/30) wreck.update(1/30);},
    corners() {const out=[];for (const m of h.meshes) {const p=m.geometry.attributes.position.array,id=m.geometry.attributes.aPiece?.array,v=new THREE.Vector3();for (let k=0;k<p.length/3;k++) {v.set(p[k*3],p[k*3+1],p[k*3+2]);if (id) {const {at,q}=poseOf(h.page.data,id[k],wreck.clock),o=id[k]*24;v.set(v.x-h.page.data[o],v.y-h.page.data[o+1],v.z-h.page.data[o+2]).applyQuaternion(q).add({x:at[0],y:at[1],z:at[2]});}out.push(v.x,v.y,v.z);}}return out;}};
};
const k0=c=>c.c[1]*.01,most=(a,b)=>a.reduce((s,v,i)=>Math.max(s,Math.abs(v-b[i])),0),top=a=>a.reduce((s,v,i)=>i%3===1?Math.max(s,v):s,-Infinity);
const drop=(w,o={})=>{for (const g=w.wreck.dropIn('b:1',{ground:()=>0,random:w.random,...o});!g.next().done;);};

test('rubble on a floor waits there, and comes all the way down when the floor goes',()=>{
  const w=make();
  w.run(6);
  assert.ok(w.h.aloft.length>20 && !w.h.baked && w.h.done,'what lies on a floor is kept ready: '+w.h.aloft.length);
  const lying=w.corners();
  assert.ok(top(lying)>9,'it lies on the floor');
  drop(w);
  assert.ok(most(lying,w.corners())<1e-3,'nothing jumps as it lets go: '+most(lying,w.corners()));
  let was=w.corners(),fast=0;
  for (let k=0;k<75;k++) {w.run(1/31);const now=w.corners();fast=Math.max(fast,most(was,now));was=now;}
  assert.ok(fast<.9,'no corner moves farther in a thirtieth of a second than a fall and a turn carry it: '+fast);
  w.run(8);
  assert.ok(top(w.corners())<2.5,'nothing hangs: '+top(w.corners()));
  assert.ok(w.h.baked && !w.h.aloft.length,'and it rests for good');
});
test('a floor that still stands under it holds it, and one lower down catches it',()=>{
  const w=make();
  w.run(6);
  const lying=w.corners(),n=w.h.aloft.length;
  drop(w,{floorAt:()=>9});w.run(3);
  assert.ok(most(lying,w.corners())<1e-3 && w.h.aloft.length===n,'nothing stirs');
  drop(w,{floorAt:()=>5});w.run(6);
  assert.ok(top(w.corners())<7.5 && w.h.aloft.length===n,'it lies a storey lower: '+top(w.corners()));
});
test('what is still on its way to the floor falls on when it gets there',()=>{
  const w=make();
  w.run(.3);drop(w);w.run(9);
  assert.ok(top(w.corners())<2.5 && w.h.baked,'nothing hangs: '+top(w.corners()));
});
test('undo puts it back on its floor',()=>{
  const log=openJournal();markPart(true); // as after a mark with something broken at it
  try {
    const w=make();
    w.run(6);
    const lying=w.corners(),n=w.h.aloft.length;
    drop(w);w.run(.5);
    while (log.length) log.pop().run();
    w.wreck.forget();w.run(3);
    assert.ok(most(lying,w.corners())<1e-3 && w.h.aloft.length===n,'as it lay: '+most(lying,w.corners()));
  } finally {openJournal(false);}
});
test('dust gathers on it once: what falls again keeps what it had, and it is baked when it has all of it',()=>{
  const w=make(),worn=i=>Math.abs(w.h.page.data[i*24+19]);
  w.run(6);
  const all=w.h.aloft.map(a=>a.i);
  drop(w);
  assert.ok(all.every(i=>Math.floor(worn(i))===16 && worn(i)%1>=.0099 && worn(i)%1<=.71),'full of dust, and it still slides');
  while (w.wreck.clock<w.h.until+.2) w.run(1/30);
  assert.ok(w.h.done && !w.h.baked,'at rest, the last of the dust still settling');
  w.run(2);
  assert.ok(w.h.baked);
});
