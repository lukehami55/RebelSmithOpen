import test from 'node:test';
import assert from 'node:assert/strict';
import {planWalks,turnByGarage} from './plan.js';

test('the walk goes beyond the garage cheek before it turns across the drive',()=>{
  const door={x:0,z:0,dirX:0,dirZ:1},garage={...door,x:5,z:6};
  const b=turnByGarage([0,3],door,garage,.55);
  assert.deepEqual(b,[0,7.2]);
  assert.deepEqual(turnByGarage([0,3],door,{...garage,z:0},.55),[0,3]);
  assert.deepEqual(turnByGarage([0,3],door,{...garage,dirX:1,dirZ:0},.55),[0,3]);
});

test('a mapped approach gets just the missing link to the shop',()=>{
  const door={x:0,z:0,dirX:1,dirZ:0,path:[2,0]};
  const tile={buildingPlan:{frontage:[{id:'shop',door}]}};
  assert.equal(planWalks(tile,[]).length,1);
});
