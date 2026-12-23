import test from 'node:test';
import assert from 'node:assert/strict';
import {createLaneIndex} from '../traffic/lanes.js';
import {roadFrom,dryFrom} from './road.js';

const lanes=list=>{
  const index=createLaneIndex();
  index.refresh({lanes:list.map(([id,points,next=[]])=>({id,name:id,level:0,count:1,index:0,speed:15,points,next}))});
  return index;
};
const line=(x0,z0,x1,z1,y=2)=>[[x0,y,z0],[(x0+x1)/2,y,(z0+z1)/2],[x1,y,z1]];

test('a car stranded far out in a lake comes back to the nearest road, at any distance',()=>{
  const index=lanes([['shore',line(1200,-400,1200,400)]]);
  const spot=roadFrom(index,0,0);
  assert.ok(Math.abs(spot.x-1200)<1 && Math.abs(spot.z)<1 && spot.y===2);
});
test('a scrap of pavement on an island is taken only when nothing leads further',()=>{
  const jetty=['jetty',line(30,0,60,0)],road=['road',line(500,-300,500,300)];
  assert.ok(roadFrom(lanes([jetty,road]),0,0).x>450);
  assert.ok(roadFrom(lanes([jetty]),0,0).x<61);
  assert.equal(roadFrom(lanes([]),0,0),null);
});
test('a flooded road is passed over, the bridge above the water is not',()=>{
  const ford=['ford',line(20,-200,20,200,1)],bridge=['bridge',line(90,-200,90,200,9)];
  const spot=roadFrom(lanes([ford,bridge]),0,0,{water:()=>({y:3})});
  assert.ok(Math.abs(spot.x-90)<1);
});
test('with no road at all the car stands on the nearest dry, level, open ground',()=>{
  const world={
    groundAt:(x,z)=>({y:Math.hypot(x,z)>100?4:-3,ny:Math.hypot(x,z)<130?.8:1,surface:'ground'}),
    waterAt:(x,z)=>Math.hypot(x,z)<=100?{y:1}:null,
    colliders:(x,z)=>z>0?[{y0:0,y1:20}]:[],
  };
  const spot=dryFrom(world,0,0),d=Math.hypot(spot.x,spot.z);
  assert.ok(d>=130 && d<230 && spot.z<=1e-9 && spot.y===4);
  assert.equal(dryFrom({groundAt:()=>null},0,0),null);
});
