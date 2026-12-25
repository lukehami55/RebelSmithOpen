import test from 'node:test';
import assert from 'node:assert/strict';
import {flatRows,roofed} from './flats-yard.js';

const row={},stalls=Array.from({length:12},(_,k)=>({x:k*2.7,z:0,fx:0,fz:-1,ux:1,uz:0,pitch:2.7,depth:5.5,k,row,use:'apartment'})).reverse();

test('a long roof over parked cars is told from the cars and from bare paving',()=>{
  const [list]=flatRows(stalls),grey=v=>[v,v,v],lane=z=>z>2.8;
  assert.deepEqual(list.map(p=>p.k),Array.from({length:12},(_,k)=>k));
  assert.ok(roofed(list,(x,z)=>grey(lane(z)?.12:.6+.03*Math.sin(x*3))));
  assert.ok(!roofed(list,(x,z)=>grey(lane(z)?.12:Math.floor(x/2.7+.5)%3?.7:.1)));
  assert.ok(!roofed(list,()=>grey(.45)));
  assert.ok(!roofed(list,()=>null));
  assert.equal(flatRows(stalls.map(p=>({...p,use:'retail'}))).length,0);
});
