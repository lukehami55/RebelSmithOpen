import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildNetwork} from '../../gen/roads/network.js';
import {planRails,generateRails} from '../../gen/rails/index.js';
import {createLaneIndex} from '../traffic/lanes.js';
import {drive,indexCars} from '../traffic/driver.js';
import {createTrains} from '../trains.js';
import {railStop} from './traffic.js';

function crossing(extra={}) {
  const scene=new THREE.Scene(),tiles=new Map(),index=createLaneIndex(),cars=[];
  const road={id:'road',points:[[0,-300],[0,300]],cls:'secondary',service:'',name:'Main',box:[0,-300,0,300]};
  const rail={id:'line',kind:'standard_gauge',points:[[-560,0],[560,0]],box:[-560,0,560,0],...extra};
  for (let k=-2;k<=1;k++) {
    const bounds=[k*256,-128,(k+1)*256,128];
    const tile={bounds,padded:bounds.map((v,i)=>v+(i<2?-64:64)),vectors:{rails:[rail]},height:()=>0,far:()=>0,surfaceAt:x=>Math.abs(x)<5?'road':'ground'};
    const plan=planRails(tile,buildNetwork([road]));
    const {railOps}=generateRails(tile,plan,{base:()=>0});
    tiles.set(k,{key:k,shown:true,meta:{railOps}});
  }
  const net={version:1,lanes:[1,-1].map(sign=>({id:String(sign),speed:12,control:'none',next:[],
    points:Array.from({length:61},(_,i)=>[-3.875*sign,0,sign*(i*10-300)])}))};
  index.refresh(net);
  const sim=createTrains({scene,world:{tiles},traffic:{index,cars}});
  const tick=(dt=.1)=>sim.update(dt,{x:0,z:0});
  return {sim,tick,index,cars,tiles,scene};
}

test('four resident tiles, one freight movement, two approach queues, release after rear clearance',()=>{
  const {sim,tick,index,cars,tiles,scene}=crossing();
  tiles.get(0).shown=false;tick();
  assert.equal(sim.trip,null);
  tiles.get(0).shown=true;
  for (let k=0;k<24;k++) tick();
  const trip=sim.trip,c=trip.stops[0].c;
  assert.equal(trip.required.size,4);
  assert.equal(trip.stops.length,1);
  assert.equal(scene.children[0].children.length,3,'two gates on opposite sides of the tile seam');
  scene.traverse(o=>{if (o.geometry) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));});
  for (const lane of index.list) {
    assert.equal(lane.railStops.length,1);
    assert.ok(Math.abs(lane.railStops[0].stop-294.65)<.05);
    for (const s of [28,8]) cars.push({id:cars.length,lane,s,v:11,len:5,length:5,width:2,y:0,yaw:0,
      style:1,mode:'drive',think:100,wait:0,stopped:0,latT:0,next:null});
  }
  let warned=0,closing=0,held=0,queued=0,raised=0;
  for (let i=0;i<850 && sim.trip;i++) {
    for (const car of cars) {car.x=car.lane.points[0][0];car.z=(car.s-302.5)*Number(car.lane.id);}
    tick();
    indexCars(cars);
    for (const car of cars) drive(car,.1,index,i*.1,()=>.5,null);
    if (c.warning) {warned++;assert.equal(c.arm,0);}
    if (c.arm>0 && c.arm<1 && trip.head<trip.stops[0].s) closing++;
    if (c.arm===1 && cars.every(o=>o.v<.15)) queued++;
    if (Math.abs(trip.x)<2) {
      assert.ok(cars.every(o=>o.s<295));
      for (const group of scene.children[0].children.slice(1)) {
        const [arm,lamp]=group.children,tip=arm.localToWorld(new THREE.Vector3(0,1,0));
        assert.ok(Math.abs(tip.x)<3 && tip.y<1.3 && lamp.visible,'lowered arm crosses the approach lane');
      }
    }
    if (trip.head>=trip.stops[0].s-trip.stops[0].reach && trip.head<=trip.stops[0].s+sim.length+trip.stops[0].reach) {
      held++;assert.ok(c.closed);assert.equal(c.arm,1);
      assert.ok(cars.every(o=>o.s<295));
    }
    if (held && !c.closed) raised++;
    assert.ok(Number.isFinite(trip.x+trip.y+trip.z));
  }
  assert.ok(warned>=29 && closing>=49 && held>=98 && queued>=30 && raised>20);
  assert.equal(sim.trip,null);assert.ok(cars.every(o=>o.s>325));
  sim.dispose();assert.equal(scene.children.length,0);
  assert.ok(index.list.every(l=>!l.railStops));
});

test('an obstructed crossing holds the train, removal of a required tile releases the road',()=>{
  const {sim,tick,tiles,index,cars}=crossing();
  tick();const trip=sim.trip,c=trip.stops[0].c;
  cars.push({x:0,y:0,z:0,length:5,yaw:0});
  for (let i=0;i<450;i++) tick();
  assert.equal(trip.speed,0);assert.ok(trip.head<trip.stops[0].s-trip.stops[0].reach);
  assert.equal(c.arm,1);cars.length=0;tick();assert.ok(trip.speed>0 && trip.speed<.1);
  tiles.delete(1);tick();assert.equal(sim.trip,null);assert.equal(c.closed,false);
  sim.reset();assert.ok(index.list.every(l=>!l.railStops));sim.dispose();
});

test('a stopped queue past the tracks must leave room for the whole rig across a link',()=>{
  const q={stop:8,clear:26,crossing:{closed:false}},lane={length:85,railStops:[q]};
  const car={lane:{length:12},s:9,len:21,v:8,next:{length:1,nextLanes:[lane]}};
  assert.equal(railStop(car,{v:0,gap:44}),12);
  assert.equal(railStop(car,{v:0,gap:55}),Infinity);
  q.crossing.closed=true;
  assert.equal(railStop(car,{v:4,gap:55}),12);
  assert.equal(railStop({...car,lane,s:10,next:null},{v:0,gap:6}),Infinity);
});

test('a tram, a yard track and a line occupied by standing stock do not dispatch freight',()=>{
  for (const extra of [{kind:'tram'},{service:'yard'},{}]) {
    const {tiles,sim,tick}=crossing(extra);
    if (!extra.kind && !extra.service) tiles.get(0).instances=[{kind:'industry.truck',count:1,data:[60,0,0]}];
    tick();assert.equal(sim.trip,null);sim.dispose();
  }
});

test('no departure through an incompletely installed pair of gates',()=>{
  const {tiles,sim,tick}=crossing();
  tiles.get(-1).meta.railOps.gates.length=0;
  tick();assert.equal(sim.trip,null);sim.dispose();
});
