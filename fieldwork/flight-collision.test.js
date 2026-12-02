import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buildingsMesh} from './mesh.js';
import {flightContact,sweepDrone} from './flight-collision.js';

const bounds=[-30,-30,30,30];
const terrain={bounds,side:2,heights:[0,0,0,0]};
const ground=()=>0;

test('fast drone movement stops at a wall and descends onto the actual pitched roof',()=>{
  const house={id:'house',kind:'house',height:7,roofShape:'gabled',roofHeight:2,
    area:144,box:[-9,-4,9,4],outer:[[-9,-4],[9,-4],[9,4],[-9,4]],holes:[]};
  const {buildingContacts}=buildingsMesh({buildings:[house]},terrain,{});
  const hit=(x,y,z)=>flightContact(x,y,z,ground,[{terrain,buildingContacts}],true);
  let drone={x:0,y:1.72,z:-14};
  assert.equal(sweepDrone(drone,{x:0,y:0,z:32},hit),'building');
  assert.ok(drone.z<-4 && drone.z>-4.6);
  drone={x:0,y:18,z:2};
  assert.equal(sweepDrone(drone,{x:0,y:-17,z:0},hit),'building');
  assert.ok(drone.y>6.2 && drone.y<6.6,'contact follows the pitched facet below the ridge');
  assert.equal(sweepDrone(drone,{x:0,y:3,z:0},hit),null);
});

test('holes and raised building parts preserve clearance',()=>{
  const raised={id:'canopy',height:9,minHeight:5,roofShape:'flat',area:140,box:[-8,-8,8,8],
    outer:[[-8,-8],[8,-8],[8,8],[-8,8]],holes:[[[-4,-4],[4,-4],[4,4],[-4,4]]]};
  const {buildingContacts}=buildingsMesh({buildings:[raised]},terrain,{});
  const tile={terrain,buildingContacts};
  assert.equal(flightContact(6,2,0,ground,[tile],false),null);
  assert.equal(flightContact(6,7,0,ground,[tile],false),'building');
  assert.equal(flightContact(0,7,0,ground,[tile],false),null);
  assert.equal(flightContact(0,.1,0,ground,[tile],false),'terrain');
});

test('a tower keeps the open space between its supports and blocks descent through its tank',async()=>{
  const {landmarkMesh}=await import('./landmark-mesh.js');
  const tower={id:'public-tank',type:1,kind:'water_tower',profile:'fixture',
    point:[0,0],box:[0,0,0,0],width:22,height:36};
  const {utilityContacts}=landmarkMesh({landmarks:[tower]},terrain,{});
  const hit=(x,y,z)=>flightContact(x,y,z,ground,[{terrain,utilityContacts}],true);
  assert.equal(hit(4,4,4),null);
  const drone={x:6,y:42,z:0};
  assert.equal(sweepDrone(drone,{x:0,y:-40,z:0},hit),'water tower');
  assert.ok(drone.y>32 && drone.y<36.5);
});
