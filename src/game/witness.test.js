import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene} from 'three';
import {createPeople} from './people.js';
import {createCameraRig} from './camera.js';
import {wireSounds} from './sounds.js';
import {travel} from './audio.js';

const groundAt=()=>({y:0,nx:0,ny:1,nz:0,surface:'sidewalk'}),empty={groundAt,colliders:()=>[]};
function crowd(list) {
  const people=createPeople({world:{...empty},camera:new PerspectiveCamera(),traffic:{index:{list:[],nearby:()=>[]},visible:()=>true},scene:new Scene(),assets:{load:async()=>null},events:{emit(){}}});
  for (const [x,z] of list) people.parkWalk({x,y:0,z,tx:x+60,tz:z});
  for (const p of people.people) {p.state='walk';p.path={points:[[p.x,0,p.z],[p.x+60,0,p.z]],cum:[0,60],length:60,lane:null};p.s=0;p.dir=1;}
  return people;
}

test('who is near a blast runs, stops well away and turns to look at it',()=>{
  const people=crowd([[6,0],[0,9],[-7,-3]]);
  people.scare(0,0,110,12);people.witness(0,0,0);
  let looked=0;
  for (let t=0;t<14;t+=1/30) {
    people.update(1/30,{vehicles:[]});
    for (const p of people.people) if (p.state==='watch') {looked++;assert.ok(Math.hypot(p.x,p.z)>27,`${Math.hypot(p.x,p.z)} m away`);assert.equal(p.watch.x,0);}
  }
  assert.ok(looked>60);
  const p=people.people.find(q=>q.state==='watch');
  if (p) assert.ok(Math.cos(p.yaw-Math.atan2(-p.x,-p.z))>.9,'faces it');
  people.dispose();
});

test('the wave shakes the camera when the sound arrives, not when the light does',()=>{
  const camera=new PerspectiveCamera(),rig=createCameraRig(camera,{groundAt:()=>null,colliders:()=>[]}),drone={state:{x:0,y:20,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,roll:0,tiltX:0,tiltZ:0}};
  rig.setMode('fly',{yaw:0,time:.01});rig.snap();
  for (let k=0;k<200;k++) rig.update(1/60,{drone,input:{}});
  const at=camera.position.clone(),most=n=>{let m=0;for (let k=0;k<n;k++) {rig.update(1/60,{drone,input:{}});m=Math.max(m,camera.position.distanceTo(at));}return m;};
  assert.ok(Math.abs(travel(600)-1.75)<.01);
  rig.shake(1,travel(171.5)); // half a second
  assert.ok(most(27)<1e-3);
  assert.ok(most(12)>.05);
});

test('alarms of parked cars go off as the wave reaches them, and stop by themselves',t=>{
  t.mock.method(Math,'random',()=>.1);
  const on={},events={on:(k,f)=>(on[k]??=[]).push(f),emit:(k,o)=>on[k]?.forEach(f=>f(o))},played=[],blocked=[],cars=[{id:3,mode:'parked',hp:100,x:20,y:0,z:0},{id:4,mode:'drive',hp:100,x:8,y:0,z:0},{id:5,mode:'parked',hp:0,x:9,y:0,z:0}];
  const heard=wireSounds({events,audio:{play:(kind,o)=>played.push([kind,o]),blast() {}},rig:{shake() {}},people:{scare() {},witness() {}},traffic:{scare() {},block:(...a)=>blocked.push(a),reachable:()=>cars},focus:{x:0,z:0}});
  events.emit('boom',{x:0,y:0,z:0,big:false});
  assert.equal(blocked.length,1);
  heard.update(.05);assert.equal(played.length,0,'the wave is still on its way');
  for (let s=0;s<40;s+=.1) heard.update(.1);
  assert.ok(played.length>=2 && played.length<8 && played.every(([k,o])=>k==='alarm' && o.x===20));
});
