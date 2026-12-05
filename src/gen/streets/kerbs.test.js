import test from 'node:test';
import assert from 'node:assert/strict';
import {bays,fitKerbs,kerbPlan,kerbStalls,wallShares} from './kerbs.js';

const block=(x0,z0,x1,z1)=>({box:[x0,z0,x1,z1],area:(x1-x0)*(z1-z0),outer:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],solid:true});
const edge=o=>({cls:'tertiary',rank:4,half:6,points:[[0,0],[100,0]],length:100,box:[0,0,100,0],curbed:true,lanes:[2,2],centre:0,laneWidth:3.4,trimA:6,trimB:6,...o});
const rows=[block(8,8,92,26),block(8,-26,92,-8)];

test('a street between walls keeps its curbs for cars and gives up lanes for them',()=>{
  const e=edge(),shares=wallShares(e,rows);
  assert.ok(shares.every(v=>v>.9));
  const p=kerbPlan(e,shares);
  assert.equal(p.right,'along');assert.deepEqual(p.lanes,[1,1]);
});
test('houses set back, freeways and narrow lanes hold none',()=>{
  assert.equal(kerbPlan(edge(),wallShares(edge(),[block(8,22,92,30)])),null);
  assert.equal(kerbPlan(edge({half:3}),[1,1]),null);
  assert.equal(kerbPlan(edge({freeway:true}),[1,1]),null);
});
test('wide slow streets slant; one-way streets park on both sides where they fit',()=>{
  assert.equal(kerbPlan(edge({half:8.8,survey:{parking:['diagonal','diagonal']}}),[.8,.6]).right,'slant');
  assert.equal(kerbPlan(edge({half:8.8}),[.8,.6]).right,'along');
  const one=kerbPlan(edge({cls:'residential',rank:3,oneway:true,half:4,lanes:[2,0]}),[1,1]);
  assert.ok(one.right && one.left);assert.deepEqual(one.lanes,[1,0]);
});
test('cars stand inside the curb, clear of both corners',()=>{
  const e=edge();fitKerbs({edges:[e]},{padded:[-50,-50,150,50],vectors:{built:rows}});
  const cars=kerbStalls([e],[-50,-50,150,50],()=>false);
  assert.ok(cars.length>6);
  for (const c of cars) {assert.ok(Math.abs(c.z)<6-.8 && Math.abs(c.z)>4);assert.ok(c.x>13 && c.x<87);}
  assert.ok(bays(e).length>=cars.length);
});
