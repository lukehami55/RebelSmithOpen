import test from 'node:test';
import assert from 'node:assert/strict';
import {createSwim,carInWater,droneInWater,wadeFactor,FLOAT} from './swim.js';
import {createBoatPhysics} from './boats.js';

// A lake level at 10 for x>0, its bed falling 1 in 8; a dock deck at x 20..26, z -1..1.
const bed=x=>10-Math.max(0,x)/8,LEVEL=10;
const dock={type:'prism',kind:'dock',ring:[[20,-1],[26,-1],[26,1],[20,1]],y0:10.2,y1:10.5};
const world={
  groundAt(x,z,y=Infinity) {if (x>20 && x<26 && Math.abs(z)<1 && 10.5<=y+.6) return {y:10.5,nx:0,ny:1,nz:0,surface:'path'};return {y:x>0?bed(x):10+Math.min(2,-x*.15),nx:0,ny:1,nz:0,surface:x>0?'water':'ground'};},
  waterAt:x=>x>.2?{y:LEVEL,depth:LEVEL-bed(x),kind:'lake',flowX:0,flowZ:0}:null,
  colliders:(x,z,r)=>x+r>20 && x-r<26 && Math.abs(z)-r<1?[dock]:[],
};
const still={moveX:0,moveY:0},ahead={moveX:0,moveY:1};
const body=(x,y,z=8)=>({x,y,z,vx:0,vy:0,vz:0,grounded:false});

test('wading slows, deep water floats the body with its head out',()=>{
  assert.equal(wadeFactor(.1),1);
  assert.ok(wadeFactor(1)<.65);
  const swim=createSwim(world),b=body(30,9);
  for (let i=0;i<400;i++) swim.update(1/60,b,still,0);
  assert.equal(swim.state.mode,'swim');
  assert.ok(Math.abs(b.y-(LEVEL-FLOAT))<.15,`${b.y}`);
});

test('a fall is reported once and does not reach the bed',()=>{
  const swim=createSwim(world),b=body(60,10.2);
  b.vy=-9;
  let hits=0;
  for (let i=0;i<200;i++) {
    if (b.y>LEVEL) b.y+=b.vy/60;
    if (swim.update(1/60,b,still,0).entered) hits++;
    assert.ok(b.y>=bed(b.x)-.01);
  }
  assert.equal(hits,1);
});

test('swimming ashore ends standing on the bed, then dry',()=>{
  const swim=createSwim(world),b=body(22,8.6);
  let modes=new Set();
  for (let i=0;i<60*40 && b.x>-1;i++) {
    const s=swim.update(1/60,b,ahead,-Math.PI/2);
    modes.add(s.mode);
    if (!s.active) {b.x-=4*s.factor/60;b.y=Math.max(world.groundAt(b.x,b.z).y,b.y-.02);}
  }
  assert.deepEqual([...modes],['swim','wade','dry']);
});

test('a swimmer climbs onto a dock and cannot pass through it',()=>{
  const swim=createSwim(world),b=body(30,LEVEL-FLOAT,0);
  for (let i=0;i<60*12 && (i<5 || swim.state.mode!=='dry');i++) swim.update(1/60,b,ahead,-Math.PI/2);
  assert.ok(Math.abs(b.y-10.5)<.02 && b.x<26 && b.x>23,`${b.x},${b.y}`);
});

test('diving goes down and comes back',()=>{
  const swim=createSwim(world),b=body(64,LEVEL-FLOAT);
  for (let i=0;i<240;i++) swim.update(1/60,b,{...still,crouch:true},0);
  assert.ok(b.y<LEVEL-FLOAT-2);
  for (let i=0;i<400;i++) swim.update(1/60,b,still,0);
  assert.ok(Math.abs(b.y-(LEVEL-FLOAT))<.2);
});

test('a car floats, floods, loses its engine and sinks to the bed',()=>{
  const car={x:40,y:10.4,z:0,vx:-6,vy:-3,vz:0},memory={};
  let floated=0,died=0,entered=0;
  for (let i=0;i<60*30;i++) {
    const r=carInWater(world,car,memory,1/60),g=bed(car.x);
    car.vy-=9.81/60;
    if (r) {entered=Math.max(entered,r.entered);car.vy+=r.lift/60;const k=Math.exp(-r.drag/60);car.vx*=k;car.vy*=k;if (r.power===0) died++;if (!r.sunk && car.y>g+.5) floated=i;}
    car.x+=car.vx/60;car.y=Math.max(g,car.y+car.vy/60);
    if (car.y===g) car.vy=0;
  }
  assert.ok(entered>5);
  assert.ok(floated>60*3 && floated<60*25,`floated ${floated/60}s`);
  assert.ok(died>0 && memory.flood>.98);
  assert.ok(car.y-bed(car.x)<.05,'rests on the bed');
  assert.equal(carInWater(world,{x:-5,y:10.8,z:0,vx:0,vz:0},memory,1/60),null);
});

test('a drone skips at speed, ditches when slow and lifts off again',()=>{
  const fast={x:40,y:10.2,z:0,vx:15,vy:-3,vz:0};
  assert.equal(droneInWater(world,fast,{},1/60).event,'skim');
  assert.ok(fast.vy>0);
  const s={x:40,y:10.1,z:0,vx:1,vy:-5,vz:0},m={};
  assert.equal(droneInWater(world,s,m,1/60).event,'ditch');
  for (let i=0;i<240;i++) {droneInWater(world,s,m,1/60);s.y+=s.vy/60;}
  assert.ok(Math.abs(s.y-10.06)<.1);
  droneInWater(world,s,m,1/60,{climb:1});
  assert.ok(!m.down && s.vy>1);
});

test('a boat gains the plane, turns, and stops at the shallows and at a dock',()=>{
  const boat=createBoatPhysics({...world,colliders:()=>[]},{kind:'runabout'});
  boat.place(200,0,0);
  for (let i=0;i<60*14;i++) boat.update(1/60,{throttle:1});
  assert.ok(boat.state.speed>13 && boat.state.speed<18.5,`${boat.state.speed}`);
  const yaw=boat.state.yaw;
  for (let i=0;i<90;i++) boat.update(1/60,{throttle:1,steer:1});
  assert.ok(Math.abs(boat.state.yaw-yaw)>.4);
  boat.place(60,50,-Math.PI/2);
  let aground=false;
  for (let i=0;i<60*20;i++) {boat.update(1/60,{throttle:1});aground||=boat.state.aground;}
  assert.ok(aground && boat.state.x>4,`${boat.state.x}`);
  const b2=createBoatPhysics(world,{kind:'fishing'});
  b2.place(60,0,-Math.PI/2);
  let hit=0;
  for (let i=0;i<60*10;i++) {b2.update(1/60,{throttle:.6});hit=Math.max(hit,b2.state.hit);}
  assert.ok(hit>1 && b2.state.x>26,`${b2.state.x}`);
});
