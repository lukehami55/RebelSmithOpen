import test from 'node:test';
import assert from 'node:assert/strict';
import {parkCars} from './parking.js';

const stalls=Array.from({length:512},(_,i)=>({x:i%32*3,z:Math.floor(i/32)*7,fx:0,fz:1}));
const rows=(use,long)=>parkCars(stalls.map(p=>({...p,use,long})),[0,0,100,120],()=>0,1).instances[0].data;
test('land use changes the parked mix without changing who is present, paint or positions',()=>{
  const office=rows('office'),industrial=rows('warehouse'),lake=rows('launch');
  const count=(data,min)=>data.filter((v,i)=>i%12===7 && v>=min).length;
  assert.ok(count(industrial,3)>count(office,3)*2);
  assert.ok(count(lake,2)>count(office,2)*1.5);
  assert.deepEqual(office,rows('office'));
  assert.deepEqual(industrial.filter((_,i)=>i%12!==7),office.filter((_,i)=>i%12!==7));
  assert.equal(count(rows('warehouse',4.6),2),0);
});
