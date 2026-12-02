import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buildingsMesh} from './mesh.js';

test('a mapped gabled L supports two pitched wings and the roof collider shares those facets',()=>{
  const outer=[[0,0],[18,0],[18,8],[8,8],[8,16],[0,16]];
  const house={id:'winged',kind:'house',height:7,area:208,box:[0,0,18,16],outer,holes:[],roofShape:'gabled'};
  const terrain={bounds:[-20,-20,30,30],side:2,heights:[0,0,0,0]};
  const kit=buildingsMesh({buildings:[house]},terrain,{});
  assert.equal(kit.compoundRoofs,1);
  assert.equal(kit.roofDetails.get('winged').compoundRoof.parts,2);
  assert.deepEqual(kit.buildingContacts[0].facets,kit.roof.geometry.attributes.position.array);
  assert.ok(kit.roof.geometry.attributes.position.array.some((value,i)=>i%3===1 && value<6));
  house.roofShape='flat';
  assert.equal(buildingsMesh({buildings:[house]},terrain,{}).compoundRoofs,0);
});
