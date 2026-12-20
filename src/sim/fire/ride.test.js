import test from 'node:test';
import assert from 'node:assert/strict';
import {carryOn,chooseStands,roadOf} from './block.js';
import {createRide,follower,frameOf} from './ride.js';
import {createHighlights,worthOf} from './replay.js';
import {pointedShot} from './pointer.js';
import {readShot} from '../shot.js';

const road=roadOf([[0,0,0],[0,0,60],[10,0,120]]);
const stand=(s,eye)=>({s,eye,rx:1,rz:0,p:road.at(s)});

test('a road answers for any place along it',()=>{
  assert.ok(Math.abs(road.length-(60+Math.hypot(10,60)))<1e-9);
  assert.deepEqual([road.at(30).x,road.at(30).z,road.at(-5).z],[0,30,0]);
  assert.ok(road.at(999).z===120);
});
test('a lane is carried on by the straightest way and never round in a ring',()=>{
  const a={id:1,points:[[0,0,0],[0,0,50]],next:[{id:2},{id:3}]},b={id:2,points:[[0,0,50],[0,0,100]],next:[{id:1}]},c={id:3,points:[[0,0,50],[50,0,50]],next:[]};
  const way=carryOn([a,b,c],a);
  assert.equal(way.at(-1)[2],100);
  assert.ok(way.length<=8);
});
test('stands are apart, near enough to drive between, and none of them poor',()=>{
  const at=(s,worth,...ids)=>({s,worth,ids:new Set(ids)});
  const out=chooseStands([at(40,9,1,2,3),at(48,8.8,1,2,3),at(75,6,3,4,5),at(95,2,8,9),at(300,8,6,7)]);
  assert.deepEqual(out.map(o=>o.s),[40,75]);
  assert.deepEqual(chooseStands([]),[]);
});
test('the picture holds what matters and stays still when it already does',()=>{
  const e={x:0,y:9,z:0},rest={x:20,y:4,z:0},at=(a,w=1)=>({x:Math.sin(a)*20,y:4,z:Math.cos(a)*20,w}),middle=Math.PI/2;
  const calm=frameOf(e,middle,rest,[]),small=frameOf(e,middle,rest,[at(middle+.2)]);
  assert.ok(Math.abs(calm.yaw-middle)<1e-9 && Math.abs(small.yaw-middle)<1e-9);
  const left=frameOf(e,middle,rest,[at(middle+.9)]);
  assert.ok(Math.abs(left.yaw-(middle+.33))<.01,'just far enough to hold it');
  const both=frameOf(e,middle,rest,[at(middle+.8),at(middle-.8,9)]);
  assert.ok(both.yaw<middle-.3,'too wide for one picture: the heavier side');
});
test('a follower settles without passing its goal by much, and keeps to its speed',()=>{
  const f=follower(0,2.1);
  let top=0,most=0,was=0;
  for (let i=0;i<600;i++) {const v=f.step(1,1/60,.5);top=Math.max(top,v);most=Math.max(most,(v-was)*60);was=v;}
  assert.ok(Math.abs(f.value-1)<.01 && top<1.1 && most<=.501);
});
test('the engine drives to its next stand and the bucket never jumps',()=>{
  const ride=createRide({road,stands:[stand(10,{x:3,y:9.5,z:10}),stand(52,{x:3,y:12,z:52})],still:true});
  let was={...ride.eye},yaw=ride.yaw,worst=0,turn=0,arrived=0,t=0;
  ride.go(1);
  for (;t<60 && !arrived;t+=1/60) {
    if (ride.update(1/60,null)) arrived=t;
    worst=Math.max(worst,Math.hypot(ride.eye.x-was.x,ride.eye.y-was.y,ride.eye.z-was.z)*60);turn=Math.max(turn,Math.abs(ride.yaw-yaw)*60);
    was={...ride.eye};yaw=ride.yaw;
  }
  assert.ok(arrived>6 && arrived<22,`${arrived}`);
  assert.equal(ride.at,1);
  assert.ok(Math.abs(ride.eye.y-12)<.01 && worst<10 && turn<=.51,`${worst} ${turn}`);
});
test('the best save is the one told again, and only of a home that stands',()=>{
  const blaze={seats:[{fire:.5}]},h=createHighlights(blaze),lost={lost:true},kept={lost:false};
  h.note({worth:9,unit:lost});h.note({worth:4,unit:kept});h.note({worth:6,unit:kept});
  assert.equal(h.clip.worth,6);
  assert.ok(worthOf({killed:1,cooled:.8,embers:0},{harm:.7,last:true})>worthOf({killed:1,cooled:.8,embers:0}));
  assert.deepEqual(h.still(),[.5]);
});
test('a throw by mouse is an ordinary tracker message',()=>{
  const soft=readShot(pointedShot(.3,.6,0)),hard=readShot(pointedShot(.3,.6,1));
  assert.ok(soft && hard && hard.speed>soft.speed*3);
  assert.equal(soft.x,.3);
});
