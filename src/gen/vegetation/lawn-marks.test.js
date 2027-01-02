import test from 'node:test';
import assert from 'node:assert/strict';
import {markLots,markVerge} from './lawn-marks.js';
import {KINDS,LOT,TURNS} from '../../render/lawn-shade.js';

const SIZE=264,plane=SIZE*SIZE*4;
const house=(x,z)=>({outer:[[x,z],[x+14,z],[x+14,z+9],[x,z+9]],box:[x,z,x+14,z+9],area:126});
const tile=(tx,houses,height=()=>0)=>{const bounds=[tx*256-4,-4,tx*256+260,260],data=new Uint8Array(plane*4);for (let i=0;i<SIZE*SIZE;i++) {data[i*4]=255;data[plane*2+i*4]=128;data[plane*2+i*4+2]=data[plane*2+i*4+3]=255;}
  return {cover:{data,size:SIZE,bounds},vectors:{nearBuildings:houses},rawHeight:height};};
const at=(t,x,z,c)=>t.cover.data[plane*2+((Math.floor(z)+4)*SIZE+Math.floor(x-t.cover.bounds[0]))*4+c];

test('each house keeps the ground nearest it, alike from both tiles, and open country is nobody\'s',()=>{
  const row=Array.from({length:12},(_,i)=>house(170+i*22,100)),a=tile(0,row),b=tile(1,row);
  markLots(a);markLots(b);
  for (let x=253;x<259;x++) for (let z=80;z<130;z+=7) assert.equal(at(a,x,z,3),at(b,x,z,3));
  const codes=new Set(row.map((h,i)=>at(i<4?a:b,177+i*22,95,3)));
  assert.ok(codes.size>4);
  for (const c of codes) assert.ok(c>=LOT && c<LOT+KINDS*TURNS);
  assert.equal(at(a,20,20,3),255);
});

test('a park and a graveyard are one lawn, and a school keeps all of its own alike',()=>{
  const area=(x,z,w,h)=>({outer:[[x,z],[x+w,z],[x+w,z+h],[x,z+h]],box:[x,z,x+w,z+h]}),t=tile(0,[house(50,50),house(50,150),house(150,50),house(180,50),house(150,150)]);
  Object.assign(t.vectors,{land:[{...area(40,40,60,60),kind:'park'}],sites:[{...area(68,140,40,40),kind:'cemetery'}],zones:[{...area(140,40,70,60),subtype:'education'}]});
  markLots(t);
  assert.equal(at(t,47,54,3),255);assert.equal(at(t,75,54,3),255); // by the hut in the park
  assert.ok(at(t,47,154,3)<255);assert.equal(at(t,72,154,3),255);  // the house's side and the graves'
  assert.equal(at(t,146,54,3),at(t,200,54,3));assert.equal(at(t,146,54,3),LOT+TURNS);
});

test('damp ground by a shore keeps its distance to the water',()=>{
  const t=tile(0,[house(100,100)]);
  for (let i=0;i<SIZE*SIZE;i++) t.cover.data[plane*2+i*4+3]=180;
  markLots(t);
  assert.equal(at(t,95,100,3),180);
});

test('hollows are greener and crowns drier than level ground',()=>{
  const t=tile(0,[],(x,z)=>.6*Math.cos(x/6));
  markLots(t);
  assert.ok(at(t,19,100,0)>136 && at(t,38,100,0)<120);
});

// A road along z=100 (its edge there), lawn beyond it.
const beside=(tx,rub,{canopy=null,arid=false,lot=255}={})=>{
  const t=tile(tx,[]);
  for (let r=0;r<SIZE;r++) for (let k=0;k<SIZE;k++) {const o=plane*2+(r*SIZE+k)*4;t.cover.data[o+2]=Math.max(4,Math.min(255,Math.round(128+(r-3.5-100)*32)));t.cover.data[o+3]=lot;}
  t.region={arid};t.origin={x:0,z:0,lat:40,lon:-90};
  t.verge={at:(x,z)=>z<99 || z>109?null:{rub:typeof rub==='function'?rub(x):rub,d:z-99.5}};
  t.before=t.cover.data.slice();markVerge(t,canopy);
  return t;
};
const worn=(t,z,plane_=plane)=>{let s=0;for (let x=t.cover.bounds[0]+10;x<t.cover.bounds[0]+250;x++) s+=t.cover.data[plane_+((z+4)*SIZE+Math.floor(x-t.cover.bounds[0]))*4]/255/240;return s;};

test('the edge of a road without a kerb is worn by chance, and the grass behind it is left alone',()=>{
  const often=beside(0,.9),seldom=beside(0,.3);
  assert.ok(worn(often,100)>.3 && worn(often,100)>worn(often,101)*1.5,String([100,101].map(z=>worn(often,z))));
  assert.ok(worn(seldom,100)<.18 && worn(seldom,101)<.02,String([100,101].map(z=>worn(seldom,z))));
  for (let r=108;r<SIZE;r++) for (let k=0;k<SIZE*4;k++) for (const p of [0,plane]) assert.equal(often.cover.data[p+r*SIZE*4+k],often.before[p+r*SIZE*4+k]);
  // Never more ground than there was.
  for (let i=0;i<SIZE*SIZE;i++) {let s=0;for (let t=0;t<4;t++) s+=often.cover.data[i*4+t]+often.cover.data[plane+i*4+t];assert.ok(s>250 && s<268,String(s));}
});

test('trees and feet wear it, care does not, and neither a kerb nor dry country has the strip',()=>{
  const all={grid:{index:()=>0},seg:{mask:[1]}},open=worn(beside(0,.5),100);
  assert.ok(worn(beside(0,.5,{canopy:all}),100)>open+.05);
  assert.ok(worn(beside(0,.7,{lot:LOT}),100)<worn(beside(0,.7),100)*.5);
  const dry=beside(0,.9,{arid:true});assert.deepEqual(dry.cover.data,dry.before);
  const kerb=tile(0,[]);kerb.region={};const was=kerb.cover.data.slice();markVerge(kerb,null);assert.deepEqual(kerb.cover.data,was);
});

test('two tiles wear the edge they share alike',()=>{
  const a=beside(0,.8),b=beside(1,.8);
  for (let x=253;x<259;x++) for (let z=99;z<104;z++) for (const p of [0,1,plane,plane+1]) {const q=t=>t.cover.data[p+((z+4)*SIZE+x-t.cover.bounds[0])*4];assert.equal(q(a),q(b));}
});
