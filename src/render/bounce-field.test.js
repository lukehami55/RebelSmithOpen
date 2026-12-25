import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {BOUNCE,CELLS,CORNER,createBounceField,solidsOf,SPAN} from './bounce-field.js';
import {FIELD,SHELTER} from './light-field.js';

const box=(x,z,w,d,h,extra={})=>({kind:'building',ring:[[x,z],[x+w,z],[x+w,z+d],[x,z+d]],y0:9,y1:10+h,...extra});
const tile=(colliders,list=[])=>({bounds:[0,0,256,256],colliders,meta:{vegetation:{list}}});

test('houses and crowns that stand are drawn, what is gone or too low is not',()=>{
  const {walls,crowns}=solidsOf(tile([box(10,10,8,6,5),box(30,10,8,6,5,{gone:true}),box(50,10,3,3,.6),{kind:'fence',ring:[[0,0],[1,0],[1,1]],y0:0,y1:9}],[{x:5,z:6,r:3,h:9},{x:7,z:6,r:3,h:9,gone:true},{x:9,z:6,r:.4,h:1}]));
  assert.equal(walls.length,2*9);
  for (let i=1;i<walls.length;i+=3) assert.equal(walls[i],5,'its height over its own ground');
  assert.deepEqual(crowns,[5,6,3,9]);
});

test('it lies clear of the lamps and the shelter in the shared map',()=>{
  assert.ok(CORNER[0]>=SHELTER && CORNER[1]>=FIELD && CORNER[0]+CELLS<=FIELD && CORNER[1]+CELLS<=FIELD+SHELTER);
});

function rig() {
  const log=[],place=new THREE.Color(0,0,0),tiles=new Map([['0,0',tile([box(10,10,8,6,5)],[{x:5,z:6,r:3,h:9}])]]);
  let told=null;
  const world={tiles,destroyed:new Set(),ground:{uniforms:{pal:{value:[]}}},onTile:f=>{told=f;},groundAt:()=>({y:12}),tileAt:()=>true};
  const renderer={autoClear:true,toneMapping:4,shadowMap:{autoUpdate:true},getClearAlpha:()=>1,getClearColor:c=>c.setRGB(.1,.2,.3),setClearColor() {},clear() {},setRenderTarget(t) {if (t) log.push(t);},render() {}};
  const target={viewport:new THREE.Vector4(),scissor:new THREE.Vector4()},field=createBounceField({renderer,world,target,place});
  const light={direction:new THREE.Vector3(.5,.7,.5).normalize(),colour:new THREE.Color(1,.95,.9),intensity:3.8},say={light,skylight:[.5,.6,.8],leaf:1,rest:new THREE.Vector3(),dormant:0,snow:0};
  return {field,log,place,target,renderer,light,tell:()=>told(),step:(x=0,n=1)=>{for (let i=0;i<n;i++) field.update({x,y:14,z:0},say);}};
}

test('worked out over a few frames, handed on in one, then nothing until something changes',()=>{
  const r=rig();
  r.step(0,6);
  assert.equal(r.field.ready,false);
  assert.ok(!r.log.includes(r.target),'nothing half made is seen');
  r.step(0,1);
  assert.equal(r.field.ready,true);
  assert.equal(r.log.at(-1),r.target);
  assert.deepEqual([r.place.r,r.place.g],[-SPAN/2,-SPAN/2]);
  const n=r.log.length;
  r.step(3,20);
  assert.equal(r.log.length,n,'standing still costs nothing');
  r.step(20,7);
  assert.equal(r.place.r,16-SPAN/2,'it steps by whole texels');
  r.tell();r.step(20,7);
  assert.equal(r.field.stats.updates,3);
  r.light.direction.set(.6,.6,.5).normalize();r.step(20,7);
  assert.equal(r.field.stats.updates,4,'the sun has moved');
  assert.equal(r.renderer.autoClear && r.renderer.shadowMap.autoUpdate && r.renderer.toneMapping,4);
});

test('materials without the slots compile without it',()=>{
  assert.match(BOUNCE,/#if NUM_RECT_AREA_LIGHTS > 9[\s\S]+#else\s+bool streetLit\(\) \{return false;\}\s+#endif/);
});
