import test from 'node:test';
import assert from 'node:assert/strict';
import {createLaneIndex} from './lanes.js';
import {drive,indexCars,mustWait,held} from './driver.js';
import {createGuests} from './guest.js';

// A side street with a stop sign, coming from +z, meets a through road running to -x.
function junction() {
  const index=createLaneIndex(),lane=(id,a,b,next,o={})=>({id,points:[a,[(a[0]+b[0])/2,0,(a[2]+b[2])/2],b],speed:14,width:3.5,next,...o});
  index.refresh({lanes:[
    lane('main',[120,0,0],[8,0,0],['through']),lane('through',[8,0,0],[-8,0,0],['on'],{junction:'j',turn:'s'}),lane('on',[-8,0,0],[-120,0,0],[]),
    lane('side',[0,0,120],[0,0,8],['over'],{control:'stop',stopAt:110}),lane('over',[0,0,8],[0,0,-8],['up'],{junction:'j',turn:'s'}),lane('up',[0,0,-8],[0,0,-120],[]),
  ]});
  const car={id:1,lane:index.byId.get('side'),next:index.byId.get('over'),s:109.5,v:0,len:4.6,width:1.9,style:1,stopped:2,wait:0,think:99,latT:0,mode:'drive'};
  const body={x:40,y:0,z:0,yaw:-Math.PI/2,vx:-14,vz:0,length:4.5,width:1.9},guests=createGuests(index);
  indexCars([car]);
  return {index,car,body,guests,waits(dt=.02) {guests.update([body],dt);return mustWait(car,car.next,index,0);}};
}
test('a driver at a stop sign gives way to the player as to any car coming',()=>{
  const q=junction();
  assert.ok(q.waits() && held.why==='yield' && held.by===q.body);
  q.body.x=110;assert.equal(q.waits(),false,'far enough off');
  Object.assign(q.body,{x:2});assert.ok(q.waits() && held.why==='inside');
  q.body.x=-30;assert.equal(q.waits(),false,'gone by');
});
test('the other way, on a bridge above or beside the road the player holds nobody up',()=>{
  const q=junction();
  for (const o of [{yaw:Math.PI/2,vx:14},{y:6},{z:5}]) {const was={...q.body};Object.assign(q.body,o);assert.equal(q.waits(),false);Object.assign(q.body,was);}
  assert.ok(q.waits());
});
test('a player who dawdles or parks at the junction is waited for a while, then gone round',()=>{
  const q=junction();
  Object.assign(q.body,{x:14,vx:-1});
  assert.ok(q.waits());
  let t=0;
  while (q.car.lane.id==='side' && t<60) {q.guests.update([q.body],.05);indexCars([q.car]);drive(q.car,.05,q.index,t,()=>.5,null);t+=.05;}
  assert.ok(t>4 && t<9,`${t}`);
  const parked=junction();
  Object.assign(parked.body,{x:14,vx:0});
  assert.ok(parked.waits());
  for (let k=0;k<90;k++) parked.guests.update([parked.body],.1);
  assert.equal(mustWait(parked.car,parked.car.next,parked.index,0),false);
});
