import test from 'node:test';
import assert from 'node:assert/strict';
import {extent} from '../../data/geography.js';
import {planWalks} from './walks.js';

// One street along x with its kerb 5 m out, a walk 9 m out and a building whose wall begins `back` metres behind the walk's far edge.
function strip(kind,{density=3,back=5,curbed=true,rural=false}={}) {
  const points=[[-40,0],[40,0]],node=()=>({edges:[]});
  const edge={id:'e',cls:'secondary',points,box:extent(points),length:80,half:5,curbed,rural,density,a:node(),b:node()};
  const line=[[-40,9],[40,9]],z=10+back,outer=[[-40,z],[40,z],[40,z+14],[-40,z+14]];
  const plan=planWalks({vectors:{paths:[{id:'w',cls:'footway',sidewalk:true,points:line,box:extent(line)}],built:[{id:'b',outer,box:extent(outer)}]},
    padded:[-60,-60,60,60],buildingPlan:{byId:new Map([['b',{kind}]])}},{edges:[edge]});
  return plan.pavedVerges.length?'paved':plan.verges.length?'turf':'none';
}

test('before a row of shops the strip to the kerb is paved in a small town too, and where the walk lies well out from the doors',()=>{
  assert.equal(strip('mainstreet'),'paved');
  assert.equal(strip('mainstreet',{density:0,back:1}),'paved');
  assert.equal(strip('mainstreet',{back:12}),'turf');
});
test('other buildings pave it only close behind the walk of a dense street, homes never',()=>{
  assert.equal(strip('office'),'turf');
  assert.equal(strip('office',{density:12}),'turf');
  assert.equal(strip('office',{density:12,back:1}),'paved');
  assert.equal(strip('house',{density:12,back:1}),'turf');
});
test('a road without kerbs keeps its grass before shops as well',()=>{
  assert.equal(strip('mainstreet',{curbed:false}),'turf');
  assert.equal(strip('mainstreet',{rural:true}),'turf');
});
