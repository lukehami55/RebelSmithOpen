import test from 'node:test';
import assert from 'node:assert/strict';
import {markLots} from './lawn-marks.js';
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
