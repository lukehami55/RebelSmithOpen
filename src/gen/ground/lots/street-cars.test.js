import test from 'node:test';
import assert from 'node:assert/strict';
import {kerbFill} from './street-cars.js';
import {sureCars} from './car-reader.js';
import {curbStalls} from '../parking.js';

const bays=Array.from({length:40},(_,k)=>({x:10+k*6.4%240,z:k<20?60:67,ox:10+k*6.4%240,oz:k<20?57.4:69.6,fx:1,fz:0,curb:true}));
const tile=(ndvi=0)=>({bounds:[0,0,256,256],imagery:{color:()=>[130,130,130],ndvi:()=>ndvi}}),car=(b,dz=0,angle=0)=>({x:b.x+.4,z:b.z+dz,angle,score:.4});

test('kerbs read full, empty and unseen are told apart',()=>{
  const full=kerbFill(tile(),bays,bays.filter((_,k)=>k%2).map(b=>car(b)))(120,63);
  assert.ok(full.share>.85 && full.weight>.6);
  assert.equal(kerbFill(tile(),bays,[])(120,63).share,0);
  assert.equal(kerbFill(tile(.4),bays,[]),null);
});
test('traffic, and what stands across the kerb, is not parked there',()=>{
  const out=b=>b.oz<b.z?1.5:-1.5;
  assert.equal(kerbFill(tile(),bays,bays.map(b=>car(b,out(b))))(120,63).share,0);
  assert.equal(kerbFill(tile(),bays,bays.map(b=>car(b,0,Math.PI/2)))(120,63).share,0);
});
test('a doubtful reading is never handed on as a car',()=>{
  assert.deepEqual(sureCars([{score:.3},{score:.59},{score:.6},{score:.47,display:true},{score:.45,display:true}]).map(q=>q.score),[.6,.47]);
});
test('on a full street cars stand between the drives, clear of them and of each other',()=>{
  const street={points:[[0,128],[256,128]],box:[0,128,256,128],length:256,trimA:0,trimB:0,half:4.5,curbed:true,cls:'residential',lanes:[1,1],density:20,laneSpec:[]};
  // A drive every 14 metres, four wide.
  const blocked=(ox,oz,x)=>Math.abs(((x+7)%14)-7)<3.4,cars=share=>curbStalls([street],[0,0,256,256],blocked,[],null,{fill:()=>({share,weight:1})});
  const few=cars(0),many=cars(.92);
  assert.ok(many.length>24 && few.length<many.length/2);
  for (const side of [-1,1]) {
    const row=many.filter(p=>Math.sign(p.z-128)===side).map(p=>p.x).sort((a,b)=>a-b);
    row.forEach((x,k)=>{assert.ok(!blocked(0,0,x));if (k) assert.ok(x-row[k-1]>=5.4);});
  }
});
