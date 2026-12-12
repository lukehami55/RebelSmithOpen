import {test} from 'node:test';
import assert from 'node:assert/strict';
import {roadStart} from './road-start.js';
test('a rail crossing between distant lane vertices is excluded before the gates move',()=>{
  const crossing={lines:[{x:0,z:-8,y:2,dx:0,dz:1,width:3,span:23}]};
  const p=roadStart([lane('a',1,-100,100)],home,road,[crossing]);
  assert.equal(p.z,-20);
});
test('a skewed crossing protects both directions but leaves parallel streets clear',()=>{
  const walk={x:0,z:0,dx:0,dz:1,left:7,right:4,k:.5};
  for (const dir of [-1,1]) {
    const p=roadStart([lane('a',4,-100*dir,100*dir)],home,road,[],[walk]);
    assert.ok((p.z+2)*dir<=-11.999 || (p.z+2)*dir>=15.999);
  }
  assert.equal(roadStart([lane('b',14,-60,60)],home,road,[],[walk]).z,0);
});
const home={x:0,z:0},road=()=>({surface:'road',y:2});
const lane=(id,x,start,end)=>({id,points:[[x,2,start],[x,2,end]]});
test('start is independent of tessellation and clear of a signal stop',()=>{
  const l={...lane('a',2,-110,0),stopAt:104};
  const a=roadStart([l],home,road);
  l.points.splice(1,0,[2,2,-100],[2,2,-5],[2,2,-2]);
  assert.deepEqual(roadStart([l],home,road),a);
  assert.equal(a.z,-19);
});
test('start avoids connectors, short internal stubs, overpasses and turning pockets',()=>{
  const lanes=[lane('stub',0,-4,4),{...lane('left',1,-50,50),turns:['left']},
    {...lane('link',0,-50,50),from:'a'},lane('covered',2,-50,50),lane('through',4,-50,50)];
  const ground=x=>x===2?{surface:'road',y:9}:road();
  for (const list of [lanes,lanes.toReversed()]) assert.deepEqual(roadStart(list,home,ground),{x:4,y:2,z:0,yaw:0});
});
