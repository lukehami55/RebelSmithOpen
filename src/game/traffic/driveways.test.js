import test from 'node:test';
import assert from 'node:assert/strict';
import {createDriveways,wayOut} from './driveways.js';
import {createLaneIndex} from './lanes.js';
import {indexCars} from './driver.js';
import {houseStop} from './rounds.js';
import {SPECS} from '../vehicles/specs.js';

const sedan=SPECS.sedan;
// A street that runs east with a house to its south (right of the lane): the drive comes down to it from z=14.
const line=(x0,x1,z)=>Array.from({length:21},(_,k)=>[x0+(x1-x0)*k/20,0,z]);
function street() {
  const index=createLaneIndex(),lanes=[
    {id:'e:0/f0',points:line(-100,100,1.8),speed:11,width:3.4,cls:'residential',next:['on']},{id:'on',points:line(100,260,1.8),speed:11,width:3.4,cls:'residential',next:[]},
    {id:'e:0/b0',points:line(100,-100,-1.8),speed:11,width:3.4,cls:'residential',next:['off']},{id:'off',points:line(-100,-260,-1.8),speed:11,width:3.4,cls:'residential',next:[]}];
  index.refresh({lanes,version:1});
  return index;
}
const ground=(x,z)=>({y:0,surface:Math.abs(z)<4?'road':Math.abs(x)<2.6?'driveway':z<7?'sidewalk':'ground'});

test('the way out of a drive ends in the lane beside it, along it, whichever way the car was parked',()=>{
  const on={x:0,z:1.8,dx:1,dz:0};
  for (const yaw of [0,Math.PI]) { // nose to the house, nose to the street
    const w=wayOut(sedan,{x:0,z:14,yaw},on),a=w.poses[0],b=w.poses.at(-1);
    assert.equal(w.gear,yaw?1:-1);
    assert.ok(Math.hypot(a.x,a.z-14)<.3);
    assert.ok(Math.abs(b.z-1.8)<.15,`in the lane, not at ${b.z}`);
    assert.ok(Math.sin(b.yaw)>.99,'the way the lane runs');
    // The rear axle rolls, never slides, and turns no tighter than a car can.
    for (let k=1;k<w.poses.length;k++) {
      const p=w.poses[k-1],q=w.poses[k],r=o=>[o.x+Math.sin(o.yaw)*sedan.axles[1],o.z+Math.cos(o.yaw)*sedan.axles[1]],[px,pz]=r(p),[qx,qz]=r(q);
      assert.ok(Math.abs((qx-px)*Math.cos(p.yaw)-(qz-pz)*Math.sin(p.yaw))<.02);
      assert.ok(Math.abs(q.yaw-p.yaw)<.07 || Math.abs(q.yaw-p.yaw)>6);
    }
    // It waits short of the lane.
    const h=w.poses[w.hold],end=w.gear>0?sedan.front:sedan.end;
    assert.ok(h.z+Math.cos(h.yaw)*end>3.2);
  }
  assert.equal(wayOut(sedan,{x:0,z:14,yaw:1.57},on),null,'parked along the street');
  assert.equal(wayOut(sedan,{x:0,z:5,yaw:0},on),null,'too near to turn');
});

function scene(parked,hour) {
  const index=street(),cars=[],spots=[parked],joined=[],home=[];
  const world={groundAt:ground,colliders:()=>[]};
  const fleet={parkedNear(x,z,r,visit,away=false) {for (const f of spots) if (f.hidden===away) visit(f);},take(f) {spots.splice(spots.indexOf(f),1);return f;},remove() {}};
  let r=0;
  const drives=createDriveways({world,index,cars,fleet,random:()=>(r=(r+.37)%1)*.6,visible:()=>true,hour:()=>hour,room:()=>true,
    claim(f) {spots.splice(spots.indexOf(f),1);const car={mode:'lot',spec:f.spec,width:f.spec.width,x:f.x,y:0,z:f.z,yaw:f.yaw,pitch:0,roll:0,v:0,fleet:{lights:{},steer:0,wheelAngle:0}};cars.push(car);return car;},
    join(car,lane) {car.mode='drive';car.lane=lane;joined.push(car);},settle(car) {car.mode='loose';home.push(car);}});
  return {index,cars,drives,joined,home};
}
const spot=yaw=>({x:0,y:0,z:14,yaw,spec:sedan,type:'sedan',hidden:false,parked:true});

test('a car leaves home when the street is free, and waits at the kerb while somebody comes',()=>{
  const {index,cars,drives,joined}=scene(spot(0),8),lane=index.byId.get('e:0/f0');
  const other={mode:'drive',spec:sedan,width:1.8,len:4.8,x:-60,y:0,z:1.8,yaw:Math.PI/2,v:0,s:40,lane};
  cars.push(other);
  let waited=0,t=0;
  for (;t<90 && !joined.length;t+=.05) {
    // One after another passes for the first half minute.
    other.v=t<30?10:0;other.s=t<30?70+t*10%35:5;other.x=-100+other.s;indexCars(cars);
    drives.update(.05,0,40,[]);
    const [car,q]=[...drives.trips][0] ?? [];
    if (car && q.v<.01 && q.k>1 && q.k<=q.hold+1) waited+=.05;
    if (car && t<30) assert.ok(car.z+Math.cos(car.yaw)*sedan.end>3,'not into the lane while they come');
  }
  assert.ok(waited>3,`waited ${waited}`);
  assert.equal(joined[0].lane,lane);
  assert.ok(Math.abs(joined[0].z-1.8)<.2 && Math.sin(joined[0].yaw)>.99);
});

test('a driver who lives there slows, turns in and is home',()=>{
  const f=spot(0);f.hidden=true;
  const {index,cars,drives,home}=scene(f,17.5),lane=index.byId.get('e:0/f0');
  const car={mode:'drive',spec:sedan,width:1.8,len:4.8,x:0,y:0,z:1.8,yaw:Math.PI/2,v:9,s:30,lane,next:lane.nextLanes[0],pitch:0,roll:0,fleet:{lights:{head:0},steer:0,wheelAngle:0}};
  cars.push(car);
  let jump=0;
  for (let t=0;t<120 && !home.length;t+=.05) {
    const x=car.x,z=car.z;
    if (car.mode==='drive') {
      car.v=car.home?Math.min(car.v,Math.sqrt(9+3*Math.max(0,car.home.s-car.s-1))):9;car.s+=car.v*.05;
      if (!car.home && car.s>85) car.s=30;
      car.x=-100+car.s-sedan.front;
    }
    indexCars(cars);drives.update(.05,0,40,[]);
    if (car.mode!=='drive') jump=Math.max(jump,Math.hypot(car.x-x,car.z-z));
  }
  assert.equal(home[0],car);
  assert.ok(Math.hypot(car.x,car.z-14)<.3,`${car.x} ${car.z}`);
  assert.ok(Math.cos(car.yaw)>.99);
  assert.ok(jump<.4,`moved ${jump} in a step`);
});

test('a van on its round stops at the kerb, stays a while and goes on',()=>{
  const lane={id:'a',cls:'residential',speed:11,length:300,isLink:false},car={lane,s:20,v:8,len:5.6,round:lane,scanAt:40},index={};
  let stops=0,still=0;
  for (let t=0;t<200 && car.s<270;t+=.1) {
    houseStop(car,index,.1,()=>.5);
    car.v=car.stop?Math.min(8,Math.sqrt(4*Math.max(0,car.stop.s-car.s))):8;
    if (car.stop && car.stop.s-car.s<.3) car.v=0;
    if (car.v===0) still+=.1;
    car.s+=car.v*.1;stops=car.stopsServed ?? 0;
  }
  assert.ok(stops>=2,`${stops} stops`);
  assert.ok(still/stops>8);
  assert.ok(car.s>200);
});
