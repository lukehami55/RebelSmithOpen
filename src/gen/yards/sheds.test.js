import test from 'node:test';
import assert from 'node:assert/strict';
import {smallRoofs} from '../../data/lidar/sheds.js';
import {seenSheds} from './sheds.js';
import {planYard,stepsWithPools} from './plan.js';
import {makeFrame,insideShape} from '../recreation/geometry.js';

/** Returns every half metre: ground, a gabled shed 3 x 2.4 m turned a little at (0,-14), a round bush at (8,-14). */
function survey() {
  const x=[],z=[],hag=[],add=(a,b,h)=>{x.push(a);z.push(b);hag.push(h);},f=makeFrame(0,-14,Math.cos(.2),Math.sin(.2));
  for (let a=-20;a<20;a+=.5) for (let b=-24;b<10;b+=.5) add(a,b,.03);
  for (let u=-1.5;u<=1.5;u+=.5) for (let v=-1.2;v<=1.21;v+=.4) add(...f.at(u,v),2.6-Math.abs(v)*.4);
  for (let a=-1.5;a<=1.5;a+=.5) for (let b=-1.5;b<=1.5;b+=.5) if (a*a+b*b<2.3) add(8+a,-14+b,2.8*Math.sqrt(1-(a*a+b*b)/2.6)+((a*4+b*2)%2?.35:0));
  return {n:x.length,x,z,hag};
}
const box=[-20,-24,20,10],none=()=>-1;
const house=()=>({building:{outer:[[-7,-5],[7,-5],[7,5],[-7,5]]},frame:{...makeFrame(0,0,0,1),hu:5,hv:7},rear:14,sides:{'-1':{reach:4},'1':{reach:4}},seed:5,key:'h',area:140,door:null,garage:null});
const tile=(sheds,green=()=>.3)=>({lidar:{sheds,stats:{density:4}},imagery:{ndvi:green}});

test('a small roof is measured: where, how large, how high, and that a roof fits it',()=>{
  const l=smallRoofs(survey(),none,box,4),s=l.find(r=>Math.hypot(r.x,r.z+14)<.3);
  assert.ok(s);
  assert.ok(Math.abs(s.long-3)<.3 && Math.abs(s.short-2.4)<.3 && Math.abs(s.top-2.6)<.2,`${s.long} ${s.short} ${s.top}`);
  assert.ok(Math.abs(s.ux*Math.cos(.2)+s.uz*Math.sin(.2))>.98 && s.rough<.05);
  // What stands on a mapped building is that building's.
  assert.equal(smallRoofs(survey(),(x,z)=>z<-10?3:-1,box,4).length,0);
  assert.deepEqual(smallRoofs(survey(),none,box,.5),[]);
});

test('grey among green is a shed, green among green is a bush',()=>{
  const l=smallRoofs(survey(),none,box,4).filter(r=>Math.hypot(r.x,r.z+14)<.3),h=house(),grey=(x,z)=>Math.hypot(x,z+14)<1.7?.02:.32;
  assert.ok(seenSheds(tile(l,grey),[h]).get(h));
  assert.equal(seenSheds(tile(l),[h]).size,0);
  // None of the yard's: too far behind the house.
  assert.equal(seenSheds(tile(l.map(r=>({...r,z:-40})),grey),[h]).size,0);
});

test('a measured shed stands where it was measured, at its size, its doors toward the house',()=>{
  const h=house(),shed={x:0,z:-14,ux:1,uz:0,long:4,short:2.6,top:2.9},yard={...makeFrame(0,-12,0,1),hu:7,hv:10};
  const r=planYard(h,{frame:yard,left:11,right:11,depth:14,patio:null,blobs:[],green:.3},[],{region:{biome:'midwest'},blocked:(x,z)=>insideShape(x,z,{outer:h.building.outer,holes:[]}),avoid:[],attached:true,shed,surveyed:true});
  const s=r.pieces.filter(p=>p.kind==='yard.shed');
  assert.equal(s.length,1);
  assert.ok(Math.hypot(s[0].x,s[0].z+14)<1e-9);
  assert.ok(Math.abs(s[0].sx*2.72-4.25)<.01 && Math.abs(s[0].sz*3.32-2.85)<.01);
  // +z of the piece is its front; the house lies toward +z here.
  assert.ok(Math.cos(s[0].yaw)>.99);
});

test('steps do not stand where their pool found no room',()=>{
  const pool=(x,r)=>({kind:'yard.roundPool',x,z:0,r}),steps=x=>({kind:'yard.poolSteps',x,z:0}),table={kind:'yard.patioSet',x:9,z:9};
  assert.deepEqual(stepsWithPools([pool(0,2),steps(2.02),steps(12.02),table]),[pool(0,2),steps(2.02),table]);
  assert.deepEqual(stepsWithPools([steps(2.02),table]),[table]);
});
