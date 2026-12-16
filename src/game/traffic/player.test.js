import test from 'node:test';
import assert from 'node:assert/strict';
import {createLaneIndex} from './lanes.js';
import {drive,trafficPace} from './driver.js';
import {playerObstacle} from './negotiation.js';

function road() {
  const index=createLaneIndex();
  index.refresh({lanes:[{id:'road',points:[[0,0,0],[0,0,1000]],speed:20,width:3.5,next:[]}]});
  const car={lane:index.byId.get('road'),s:10,v:20,style:1,width:2,think:100,latT:0};
  const player={x:0,y:0,z:13,vx:0,vz:0,width:2,length:4,yaw:0,isPlayer:true};
  return {car,index,player};
}

test('traffic cannot advance through the player even inside braking distance',()=>{
  const {car,index,player}=road();
  for (let i=0;i<30;i++) drive(car,.1,index,i/10,()=>0,playerObstacle(car,player,index,60));
  assert.ok(car.s<=10.6 && car.v===0);
  player.x=4;
  drive(car,.1,index,3,()=>0,playerObstacle(car,player,index,60));
  assert.ok(car.v>0);
});

test('a crossing vehicle gets priority, parallel, receding or grade-separated traffic does not',()=>{
  const {car,index,player}=road();
  const gap=()=>playerObstacle(car,player,index,60);
  Object.assign(player,{x:7,z:30,yaw:Math.PI/2,vx:-6});
  assert.equal(gap().gap,19);
  player.vx=6;
  assert.equal(gap(),null);
  Object.assign(player,{x:3.5,yaw:0,vx:0,vz:15});
  assert.equal(gap(),null);
  Object.assign(player,{x:0,y:5});
  assert.equal(gap(),null);
});

test('rain and night independently reduce cruise speed and combine deterministically',()=>{
  const run=(rain,night)=>{
    const {car,index}=road();
    car.pace=trafficPace(rain,night,0);
    for (let i=0;i<150;i++) drive(car,.1,index,i/10,()=>0,null);
    return car.v;
  };
  const clear=run(0,0),wet=run(1,0),dark=run(0,1),both=run(1,1);
  assert.ok(clear>dark && clear>wet && both<Math.min(wet,dark));
  assert.equal(both,run(1,1));
  assert.equal(trafficPace(0,0,1),.84);
});
