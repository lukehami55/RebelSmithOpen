import test from 'node:test';
import assert from 'node:assert/strict';
import {crewOf,helpersOf,rehearsersOf} from './crew.js';

test('the crew follows the machine',()=>{
  assert.deepEqual([2,4,8,12,16,32].map(c=>crewOf(c,8)),[2,2,4,6,6,6]);
  assert.equal(crewOf(16,4),3);
  assert.equal(crewOf(16,undefined),6); // a browser that does not say how much memory there is
});
test('helpers come only where threads and memory are left over',()=>{
  assert.deepEqual([4,8,10,12,16,32].map(c=>helpersOf(c,8,crewOf(c,8))),[0,0,1,2,4,4]);
  assert.equal(helpersOf(16,4,3),0);
  assert.equal(helpersOf(16,undefined,6),4);
  for (let cores=2;cores<40;cores++) {const crew=crewOf(cores,8),more=helpersOf(cores,8,crew,20);assert(!more || crew+more<=cores-4);}
});
test('nobody rehearses on a battery, and one at most on a small machine',()=>{
  assert.equal(rehearsersOf(16,6),6);
  assert.equal(rehearsersOf(16,6,{charging:true}),6);
  assert.equal(rehearsersOf(16,6,{charging:false}),0);
  assert.equal(rehearsersOf(4,2),1);
  assert.equal(rehearsersOf(4,2,{charging:false}),0);
});
