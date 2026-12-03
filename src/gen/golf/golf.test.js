import test from 'node:test';
import assert from 'node:assert/strict';
import {cellShapes,simplify,soften} from './outline.js';
import {thinSeams} from './tracks.js';
import {readGolf} from './read.js';
import {planGolf} from './plan.js';
import {discCourses,padIn,planDisc} from './disc.js';
import {areaOf,boundsOf,insideShape} from '../recreation/geometry.js';
import {assemble} from '../recreation/assemble.js';
import {planRecreation} from '../recreation/plan.js';

const square=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]];
const shape=(kind,id,outer,o={})=>({kind,id,outer,holes:[],box:boundsOf(outer),name:'',...o});
const tile=(extra={},imagery=null,bounds=[-128,-128,128,128])=>({key:'0,0',bounds,padded:bounds.map((v,i)=>i<2?v-64:v+64),region:{biome:'midwest',arid:false},imagery,height:()=>10,rawHeight:()=>10,surfaceAt:()=>'ground',clearance:()=>6,seed:1,
  vectors:{nearBuildings:[],buildings:[],roads:[],paths:[],rails:[],parking:[],water:[],land:[],landmarks:[],pitches:[],playgrounds:[],pools:[],golf:[],grounds:[],...extra}});
const same=list=>list;

test('cells become one smooth outline of about their own area, holes kept',()=>{
  const cols=40,cells=[];
  for (let j=0;j<40;j++) for (let i=0;i<40;i++) {const r=Math.hypot(i-19.5,j-19.5);if (r<14 && r>5) cells.push(j*cols+i);}
  const out=cellShapes(cells,{cols,step:1,origin:[0,0]},1);
  assert.equal(out.length,1);
  assert.equal(out[0].holes.length,1);
  assert.ok(Math.abs(areaOf(out[0])-cells.length)<cells.length*.12);
  assert.ok(out[0].outer.length<60);
});

test('softening keeps true corners when asked and simplifying keeps the shape',()=>{
  const ring=square(0,0,10);
  assert.ok(soften(ring,2).length>12);
  assert.equal(soften(ring,2,.5).length,4);
  const dense=ring.flatMap((p,i)=>{const q=ring[(i+1)%4];return Array.from({length:10},(_,k)=>[p[0]+(q[0]-p[0])*k/10,p[1]+(q[1]-p[1])*k/10]);});
  const s=simplify(dense,.1);
  assert.ok(s.length<=6 && Math.abs(areaOf({outer:s,holes:[]})-400)<1);
});

// Turf with a sand patch and a path, as a survey would show it.
function course({sand=null,path=null}={}) {
  const at=(x,z)=>sand && Math.hypot(x-sand[0],(z-sand[1])*1.3)<7?'sand':path && Math.abs(z-path(x))<1.3?'path':'turf';
  return {color(x,z,o=[0,0,0]) {const k=at(x,z),c=k==='sand'?[214,200,172]:k==='path'?[150,146,140]:[104,132,92],n=6*Math.sin(x*1.7)*Math.sin(z*2.3);o[0]=c[0]+n;o[1]=c[1]+n;o[2]=c[2]+n;return o;},ndvi:(x,z)=>({sand:-.05,path:-.04,turf:.36})[at(x,z)],nir:()=>100};
}

test('unmapped bunkers and cart paths are read from the picture, the same by neighbours',()=>{
  const golf=[shape('golf_course','c',square(0,0,700))],imagery=course({sand:[118,30],path:x=>-40+x*.12});
  const a=readGolf(tile({golf},imagery),same),b=readGolf(tile({golf},imagery,[128,-128,384,128]),same);
  assert.equal(a.bunkers.length,1);
  assert.equal(b.bunkers.length,1);
  const [p,q]=[a.bunkers[0],b.bunkers[0]];
  assert.ok(Math.abs(areaOf(p)-areaOf(q))<2 && insideShape(118,30,p) && insideShape(118,30,q));
  assert.ok(a.tracks.length>=1 && a.tracks.every(t=>areaOf(t)>60));
});

test('plain turf gives nothing',()=>{
  const g=readGolf(tile({golf:[shape('golf_course','c',square(0,0,700))]},course()),same);
  assert.equal(g.bunkers.length+g.tracks.length,0);
});

test('a bunker is a hollow with a lip, a green has a collar and one hole, a tee has markers',()=>{
  const golf=[shape('bunker','b',square(0,0,6)),shape('green','g',square(40,0,11)),shape('tee','t',[[-90,-4],[-70,-4],[-70,4],[-90,4]]),shape('fairway','f',[[-60,-15],[30,-15],[30,15],[-60,15]],{})];
  const t=tile({golf}),list=planGolf(readGolf(t,same),t),part=k=>list.find(r=>r.part===k);
  assert.ok(part('bunker').pads[0].lift<0 && part('bunker').lips.length===1);
  assert.equal(part('green').pieces.filter(p=>p.kind==='sport.flag').length,1);
  assert.ok(part('green').regions.some(g=>/^collar/.test(g.finish)));
  assert.ok(part('tee').pieces.filter(p=>p.kind==='golf.teeMarker').length>=4);
  // The whole recreation plan keeps these surfaces apart and can be built.
  const plan=planRecreation({pads:[],diamonds:[],fields:[],tracks:[],golf:readGolf(t,same),rinks:[],skates:[],pools:[],playgrounds:[]},t);
  const out=assemble(plan.recipes,t);
  assert.ok(out.meshes.length && out.colliders.every(c=>c.id && c.material));
});

test('disc golf stands only in the park that holds the named point',()=>{
  const park=shape('park','p',square(0,0,220)),t=tile({grounds:[park],discGolf:[{id:'d',x:10,z:10}]}),courses=discCourses(t,same);
  assert.equal(courses.length,1);
  const r=planDisc(courses,t)[0],baskets=r.pieces.filter(p=>p.kind==='golf.discBasket'),tees=r.pieces.filter(p=>p.kind==='golf.discTee');
  assert.ok(tees.length>3 && tees.length===baskets.length);
  for (const p of r.pieces) assert.ok(insideShape(p.x,p.z,park));
  assert.equal(discCourses(tile({grounds:[park],discGolf:[]}),same).length,0);
  assert.equal(padIn(tile(),0,0,40,()=>true),null);
});

test('a seam in the turf becomes one line',()=>{
  const cols=120,rows=60,veg=new Float32Array(cols*rows).fill(.35),lum=new Float32Array(cols*rows).fill(120);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) if (Math.abs(j-(20+i*.15))<1.4) {veg[j*cols+i]=.02;lum[j*cols+i]=140;}
  const lines=thinSeams({cols,rows,veg,lum,low:o=>veg[o]<.2,least:34});
  assert.equal(lines.length,1);
  for (const [i,j] of lines[0]) assert.ok(Math.abs(j-.5-(20+(i-.5)*.15))<1.6);
});
