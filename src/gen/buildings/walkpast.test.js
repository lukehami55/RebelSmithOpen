import test from 'node:test';
import assert from 'node:assert/strict';
import {planter,serviceWall,wearOf} from './walkpast.js';
import {Sink} from './mesh.js';
import {OPEN} from './openings.js';
import {WALL} from './style.js';

const home=(year,seed)=>({kind:'house',seed:seed&255,f:{seed},built:{year},district:{group:'midwest'},design:{}});
const F=(s,y,o)=>[s,y,o],place={floorY:0,frame:{world:(u,v)=>[u,v]}};
test('a planter keeps below the sill, off the door and off a slope',()=>{
  let built=0;
  for (let i=0;i<120;i++) for (const [slope,door] of [[0,20],[.4,20],[0,1.5]]) {
    const sink=new Sink();sink.own('h'+i,'brick');
    const w={style:OPEN.triple,s:5,w:2.2,y:.8,h:1.4},face={line:{u:0,v:0,ru:1,rv:0,nu:0,nv:1},spans:[{ground:true,s0:0,s1:14}]};
    const ok=planter(sink,{p:home(1960,i*7919),place,F,face,w,grade:(f,s)=>-.4+slope*s,style:{code:WALL.brick,wall:[.4,.2,.15]},entries:[{F,s:5+door,w:.96}]});
    if (slope || door<3) {assert.equal(ok,false);continue;}
    if (!ok) continue;
    built++;
    for (const m of sink.output().meshes) assert.ok(m.bounds[4]<w.y,'over the sill');
  }
  assert.ok(built>20 && built<80,String(built));
});
test('what hangs on the side wall keeps off windows and off the ground of a bank',()=>{
  for (let i=0;i<80;i++) {
    const sink=new Sink();sink.own('h','lap');
    serviceWall(sink,{p:home(1962,i*104729),F,s:5,g:0,top:5,yaw:0,grade:()=>1,free:()=>true});
    assert.ok(!sink.output().meshes.some(m=>m.bounds[1]<.99),'a hood below the ground');
    const bare=new Sink();bare.own('h','lap');
    serviceWall(bare,{p:home(1990,i*104729),F,s:5,g:0,top:5,yaw:0,grade:()=>0,free:()=>false});
    assert.equal(bare.output().meshes.length,0);
  }
});
test('few old houses are far gone, and hardly any new one is worn',()=>{
  const share=(year,k)=>Array.from({length:400},(_,i)=>wearOf(home(year,i*7919))).filter(w=>w>k).length/400;
  assert.ok(share(1910,.62)>.05 && share(1910,.62)<.3,String(share(1910,.62)));assert.equal(share(2005,.2),0);
});
