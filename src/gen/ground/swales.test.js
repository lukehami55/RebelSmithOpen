import test from 'node:test';
import assert from 'node:assert/strict';
import {buildBase} from './field.js';
import {blur,createGrid} from './raster.js';
import {CLASS,openFinish} from './cover.js';

test('a sustained roadside dip survives easing without cutting the crossing, pavement or a single noisy return',()=>{
  const side=48,step=2,heights=new Float32Array(side*side),at=(x,z)=>z*side+x;
  for (let z=0;z<side;z++) {
    if (z<24 || z>30) heights[at(14,z)]=-.75;
    heights[at(8,z)]=-.45;
  }
  heights[at(15,27)]=-.6;
  const {heights:out}=buildBase({side,bounds:[0,0,96,96],step,heights},x=>Math.max(0,x-22));
  const fine=blur(heights,side,.6),eased=blur(heights,side,2.1);
  function prior(x,z) {
    const k=at(x,z),v=Math.max(0,(x*step-23.5)/7.5),blend=v*v*(3-2*v);
    return Math.fround(eased[k]+(fine[k]-eased[k])*blend);
  }
  for (const [x,z] of [[8,16],[14,27],[15,27]]) assert.equal(out[at(x,z)],prior(x,z));
  assert.ok(out[at(14,16)]<prior(14,16)-.07 && out[at(14,16)]>=fine[at(14,16)]);
});

test('a road at the foot of a wall lies as level as the survey has it, and the wall stands; on plain slopes easing is as it was',()=>{
  const side=64,step=2,make=h=>{const heights=new Float32Array(side*side);for (let z=0;z<side;z++) for (let x=0;x<side;x++) heights[z*side+x]=h(x*step,z*step);return heights;};
  // Paved up to 60 m, the wall from 64 m on.
  const wall=make(x=>x<64?0:12),{heights:out}=buildBase({side,bounds:[0,0,128,128],step,heights:wall},x=>Math.max(0,x-60)),eased=blur(wall,side,2.1),row=32*side;
  assert.ok(eased[row+30]>1.5,'plain easing lifts the road there');
  assert.ok(out[row+30]<.15 && out[row+31]<1.2,`${out[row+30]} ${out[row+31]}`);
  assert.ok(out[row+33]>11.5);
  const slope=make((x,z)=>.5*x+.2*Math.sin(z)),plain=buildBase({side,bounds:[0,0,128,128],step,heights:slope},()=>0).heights,was=blur(slope,side,2.1);
  assert.ok(plain.every((v,k)=>v===was[k]));
});

test('texture separates pale mineral yards and roughens the worn verge without painting across the trail',()=>{
  const grid=createGrid([0,0,40,40],1,Uint8Array),mask=createGrid(grid.bounds,1,Uint8Array);
  const at=(x,z)=>40*z+x,values=v=>new Float32Array(1600).fill(v);
  const q={fields:mask,woods:mask,beach:mask,marsh:mask,lum:values(168),warm:values(.2),texture:values(.025),
    fresh:values(-.06),cast:values(0),span:values(.4),paved:values(0),veg:values(.1),condition:values(82),shadow:values(0),surfaceAt:()=>'path'};
  grid.data.fill(CLASS.gravel);
  for (let z=20;z<40;z++) for (let x=0;x<40;x++) q.texture[at(x,z)]=.077;
  const yard=openFinish(grid,true,q);
  assert.equal(yard[at(20,10)],CLASS.sand);
  assert.equal(yard[at(20,30)],CLASS.gravel);
  grid.data.fill(CLASS.lawn);
  for (let j=0;j<40;j++) grid.data[at(20,j)]=0;
  q.texture[at(22,30)]=.17;
  q.texture[at(22,10)]=.01;
  const edge=openFinish(grid,false,q);
  assert.equal(edge[at(22,10)],CLASS.dry);
  assert.equal(edge[at(22,30)],CLASS.soil);
  assert.equal(edge[at(20,30)],0);
});
