import test from 'node:test';
import assert from 'node:assert/strict';
import {floorHeight,floorsIn,tallest} from './floors.js';

test('whole floors: what is none left out, a cap, and the height where the next one begins',()=>{
  assert.equal(floorsIn(10.4,{per:3.9,extra:.6}),3);assert.equal(floorsIn(10.4,{per:3.9,extra:1.6}),2);assert.equal(floorsIn(2,{per:4,extra:0}),1);assert.equal(floorsIn(40,{per:4},{cap:5}),5);
  const M=floorHeight('mainstreet');assert.equal(floorsIn(tallest(2,M)-.01,M),2);assert.equal(floorsIn(tallest(2,M)+.01,M),3);
  // No storey over a shop with more bare wall than old fronts have; what somebody counted stays.
  for (let h=4;h<22;h+=.05) if (floorsIn(h,M)===2) assert.ok(h-4.87-1.95<3.9,`${h}`);
  assert.equal(floorsIn(11.5,M,{cap:2}),2);assert.equal(floorsIn(tallest(3,M)-.01,M),3);assert.equal(floorsIn(tallest(3,M)+.01,M),4);
});
