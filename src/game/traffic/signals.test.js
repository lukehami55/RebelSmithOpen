import test from 'node:test';
import assert from 'node:assert/strict';
import {hashString} from '../../core/rng.js';
import {createLaneIndex} from './lanes.js';
import {createSignals,stagesOf,signalState,approachState,greenLeft} from './signals.js';
import {lampTable,updateLamps} from './lamps.js';
import {drive,indexCars} from './driver.js';
import {serviceStop} from './bus.js';
import {walkGap} from './negotiation.js';

const lane=(id,a,b,z=0,next=[],extra={})=>({id,points:[[a,0,z],[b,0,z]],width:3.5,speed:14,control:'none',next,...extra});
const car=(id,lane,s,v=0)=>({id,lane,s,v,mode:'drive',style:1,think:99,wait:0,stopped:0,width:2,len:4.8,latT:0,next:lane.nextLanes[0]});
function junction() {
  const index=createLaneIndex(),signals=createSignals(index);
  const light=phase=>({signal:{node:'main',phase},control:'signal',stopAt:95,edge:phase?'side':'major',count:phase?1:3});
  index.refresh({lanes:[
    lane('bay',-106,-6,1,['left'],{...light(0),turns:['left'],index:0}),
    lane('main',-106,-6,5,['through'],{...light(0),index:1,aadt:28000,speed:20}),
    lane('side',-106,-6,0,[],{...light(1),index:0,points:[[2,0,-106],[2,0,-6]]}),
    ...['left','through'].map((id,i)=>lane(id,-6,6,i?5:1,['out'+i],{turn:i?'s':'l',junction:'main'})),
    lane('out0',6,500,1),lane('out1',6,500,5)]});
  signals.update(0);
  return {index,signals,c:signals.nodes.get('main')};
}

test('arrow, through lamps and WALK share every phase, including all-red clearance and a slow pedestrian call',()=>{
  const {signals,c,index}=junction(),[bay,main,side]=index.list;
  assert.ok(c.cycle>50 && stagesOf([side]).length===2);
  let walk=0,arrows=0,amber=0,clear=0,firstWalk=-1;
  for (let i=0;i<2400;i++) {
    const t=i*.1;
    signals.update(t);updateLamps(signals);
    const [a,m,s]=[bay,main,side].map(l=>approachState(l,t));
    assert.ok([a,m,s].filter(v=>v!=='red').length<=1);
    assert.equal(signalState('main',0,t,true),a);
    assert.equal(greenLeft('main',0,t,true)>0,a!=='red');
    if (a==='green') arrows++;
    if (m==='yellow') amber++;
    if (c.color==='red') clear++;
    const row=(hashString('main|major')%4096)*4,data=lampTable.image.data;
    assert.equal(data[row+2],1);
    const lit=left=>data[row+3]*(left?-1:1);
    for (const [state,left] of [[a,true],[m,false]]) assert.equal(Math.max(1,lit(left)),state==='red'?1:state==='green'?3:2);
    if (signals.canCross(-8,-9,0,1,22,1)) {
      if (firstWalk<0) firstWalk=t;
      walk++;assert.equal(s,'green');assert.equal(a,'red');assert.equal(m,'red');
      assert.ok(c.green-(t-c.since)>=23);
    }
    if (firstWalk>=0 && t-firstWalk<22) assert.equal(s,'green');
    if (i===600) {index.refresh({lanes:[...index.list.map(l=>l.raw)],version:2});signals.update(t);}
  }
  assert.ok(walk && arrows && amber && clear);
  assert.equal(signals.canCross(600,600,1,0,8,1.2),true);
  signals.clear();signals.update(240);updateLamps(signals);
  assert.ok(signals.nodes.get('main').heads.length);
});

test('people cross a home street or at a light, a wider road at a mapped crossing, a trunk road or motorway never',()=>{
  const index=createLaneIndex(),signals=createSignals(index);
  index.refresh({lanes:[['home',11,'residential'],['town',15.6,'secondary'],['fast',20,'secondary'],['trunk',15.6,'trunk'],['motorway',29,'motorway']]
    .map(([id,speed,cls],i)=>lane(id,-100,100,i*200,[],{speed,cls}))});
  signals.update(0);
  const over=(i,marked)=>signals.canCross(0,i*200-6,0,1,12,1.3,marked);
  assert.deepEqual([0,1,2,3,4].map(i=>over(i,false)),[true,null,null,null,null]);
  assert.deepEqual([0,1,2,3,4].map(i=>over(i,true)),[true,true,null,null,null]);
  // Along it is not over it.
  assert.equal(signals.canCross(0,794,1,0,12,1.3),true);
});

test('queued traffic adds at most six seconds to the wait of the cross street, and more while nobody waits there',()=>{
  const {signals,c,index}=junction(),lane=index.byId.get('main');
  const cars=Array.from({length:8},(_,i)=>car(i,lane,94-i*7));
  let maxExtension=0,released=0;
  for (let i=0;i<3600;i++) {
    const t=i/20;
    indexCars(cars);signals.update(t);
    for (const q of cars) {
      const s=q.s;
      drive(q,.05,index,t,()=>.5);
      if (q.lane===lane && s<=95 && q.s>95) {assert.notEqual(approachState(lane,t),'red');released++;}
    }
  }
  assert.equal(released,8);
  // Somebody stands at the cross street's line. A persistent detector just before gap-out must extend the green.
  const side=index.byId.get('side');
  lane.cars=[car(1,lane,89,4)];side.cars=[car(2,side,94)];
  for (let i=3600;i<6200;i++) {
    signals.update(i/20);
    if (c.stage.phase===0 && !c.stage.left) maxExtension=Math.max(maxExtension,c.green-c.stage.green);
  }
  assert.equal(maxExtension,6);
  side.cars=[];
  for (let i=6200;i<8800;i++) {
    signals.update(i/20);
    if (c.stage.phase===0 && !c.stage.left) maxExtension=Math.max(maxExtension,c.green-c.stage.green);
  }
  assert.ok(maxExtension>10 && maxExtension<=42);
});

test('a turn nobody waits for is left out while somebody waits elsewhere',()=>{
  const {signals,c,index}=junction(),side=index.byId.get('side');
  side.cars=[car(2,side,94)];
  let served=0,other=0;
  for (let i=0;i<4000;i++) {signals.update(i/20);if (i>1600) {if (c.stage.phase===1) served++; else other++;}}
  assert.ok(served>other*3,`${served} ${other}`);
});

test('a crossing drawn as two nodes has one clock, and the piece between them empties',()=>{
  const index=createLaneIndex(),signals=createSignals(index),light=(node,phase)=>({signal:{node,phase},control:'signal'});
  index.refresh({lanes:[
    lane('west',-106,-6,0,['through'],{...light('a',0),stopAt:99}),lane('between',6,24,0,[],{...light('b',1),stopAt:17}), // the second node counts its phases the other way
    lane('through',-6,6,0,['between'],{turn:'s',junction:'a'}),
    lane('north',0,0,0,[],{...light('a',1),points:[[0,0,-106],[0,0,-6]]}),lane('north2',0,0,0,[],{...light('b',0),points:[[30,0,-106],[30,0,-6]]})]});
  signals.update(0);
  assert.equal(signals.nodes.size,1);
  const [west,between,,north,north2]=index.list;
  assert.equal(west.controller,north2.controller);
  assert.ok(between.inner && !west.inner);
  for (let i=0;i<1200;i++) {
    const t=i/10;signals.update(t);
    assert.equal(approachState(north,t),approachState(north2,t));
    assert.equal(approachState(between,t),'green');
    if (approachState(west,t)!=='red') assert.equal(approachState(north2,t),'red');
  }
});

test('approaching, waiting and committed walkers stop a driver before a slip-lane crossing, then release it',()=>{
  const index=createLaneIndex();
  index.refresh({lanes:[lane('slip',0,120,0,[],{link:true,speed:9})]});
  for (const state of ['approach','curb','crossing']) {
    const q=car(1,index.list[0],8,9),p={x:36,y:0,z:state==='crossing'?-.7:-3,r:.32,walks:true};
    if (state==='approach') p.vz=1.4;
    if (state==='curb') p.crossing={dx:0,dz:1,length:7};
    for (let i=0;i<200;i++) {
      const gap=walkGap(q,p,index,40);
      drive(q,.05,index,i/20,()=>.5,gap<Infinity?{gap,v:0,what:p}:null);
      assert.ok(q.s<36);
    }
    assert.ok(q.s>31 && q.s<34 && q.v<.1);
    Object.assign(p,{crossing:null,z:3,vz:1.4});
    assert.equal(walkGap(q,p,index,40),Infinity);
    for (let i=0;i<60;i++) drive(q,.05,index,10+i/20,()=>.5);
    assert.ok(q.s>36);
  }
});

test('bus serves successive right-side pads once and leaves only after staggered boarding',()=>{
  const index=createLaneIndex();
  index.refresh({lanes:[lane('line',0,500)]});
  const c=Object.assign(car(1,index.list[0],5,11),{type:'bus',len:11.6,width:2.55});
  const signs=[65,140,240].map(x=>({x,y0:0,z:4,kind:'sign.bus'})),world={colliders:()=>signs};
  const boarded=[],dwell=[0,0,0];
  function board({sign,x,z,max}) {
    assert.ok(Math.abs(sign.x-x)<2.2 && z>1.2 && max===8);
    boarded.push(sign.x);return [0,3,10][signs.indexOf(sign)];
  }
  for (let i=0;i<1500;i++) {
    indexCars([c]);serviceStop(c,index,world,.05,board);
    drive(c,.05,index,i/20,()=>.5);
    if (c.stop?.dwell) dwell[signs.indexOf(c.stop.sign)]+=.05;
  }
  assert.deepEqual(boarded,[65,140,240]);assert.equal(c.boarded,11);
  for (const [i,expected] of [3,7.8,14.8].entries()) assert.ok(Math.abs(dwell[i]-expected)<.1);
  assert.ok(c.s>260);
});
