import test from 'node:test';
import assert from 'node:assert/strict';
import {roundFinish,roundaboutIslands} from './roundabouts.js';
import {makeFrame,circleRing,grow,depthInside} from '../recreation/geometry.js';
import {assembleIsland} from './assemble.js';
import {islandHeight} from './islands.js';

test('coarse island bends stay inside the lane boundary and keep an evidence-based warm rim',()=>{
  const ring={outer:circleRing(0,0,12,12),holes:[],width:5,box:[-12,-12,12,12]};
  const raw=grow(ring,-2.5)[0];
  const tile={bounds:[-24,-24,24,24],imagery:{
    color:(x,z,out=[])=>{
      const r=Math.hypot(x,z);
      return Object.assign(out,r<6?[65,110,62]:r<9.6?[179,143,122]:[115,115,115]);
    },ndvi:(x,z)=>Math.hypot(x,z)<6?.29:.02
  }};
  const [i]=roundaboutIslands(tile,{rings:[ring]});
  assert.ok(i.outer.length>12 && i.outer.length<=48);
  assert.ok(i.outer.every(p=>depthInside(...p,raw)>=-.001));
  assert.equal(i.apronFinish,'pavers');
  const [small]=roundaboutIslands(tile,{rings:[{...ring,outer:circleRing(0,0,7.5,12),approaches:[{rank:4}]}]});
  assert.equal(small.planting,false);
  assert.ok(small.mound<=.1);
  assert.equal(small.apronFinish,'concrete');
});

test('small traffic circles recover low foliage only with a distinct planted centre',()=>{
  const ring={outer:circleRing(0,0,6,24),holes:[],width:5,box:[-6,-6,6,6],approaches:[{rank:4}]};
  const sample=(ir,edge,color=[45,76,50])=>{
    const tile={bounds:[-12,-12,12,12],height:()=>0,imagery:{
      color:(x,z)=>Math.hypot(x,z)<2.6?color:[120,120,120],
      ndvi:(x,z)=>Math.hypot(x,z)<2.6?ir:edge
    }};
    const [i]=roundaboutIslands(tile,{rings:[ring]}),pieces=[];
    assembleIsland(i,tile,null,[],pieces);
    return {i,pieces};
  };
  const {i,pieces}=sample(.57,.12);
  assert.ok(i.lowBed>1.25 && !i.planting);
  assert.equal(pieces.length,4);
  assert.ok(pieces.every(p=>p.kind==='street.shrub' && p.h<.8 && Math.hypot(p.x,p.z)+p.r<i.lowBed));
  for (const args of [[.57,.56],[.23,.01],[.56,.1,[108,149,93]],[.56,null],[.01,.01,[160,160,160]]])
    assert.equal(sample(...args).pieces.length,0);
});

test('paired samples distinguish a dormant bed from uniform concrete and shade',()=>{
  const pale={fill:'concrete',confidence:.73},f=makeFrame(0,0,1,0,10,10);
  const finish=(level,ir,frame=f,reading=pale)=>roundFinish({imagery:{
    color:(x,z)=>Math.hypot(x,z)<4?[level,level,level]:[182,182,182],
    ndvi:(x,z)=>Math.hypot(x,z)<4?ir:.02
  }},frame,2.9,reading);
  assert.equal(finish(182,.02).obs,pale);
  assert.equal(finish(95,.02).obs,pale);
  assert.equal(finish(133,.05).obs.fill,'semi');
  assert.equal(finish(133,.05).obs.planting,false);
  assert.equal(finish(133,.22).obs.planting,true);
  assert.equal(finish(133,.22,makeFrame(0,0,1,0,4,4)).obs,pale);
  assert.equal(finish(133,.22,f,{fill:'pavers'}).obs.fill,'pavers');
  assert.equal(roundFinish({},f,2.9,pale).obs,pale);
});

test('the smooth island core and the radial joint coordinates agree with the rideable surface',()=>{
  const tile={bounds:[-24,-24,24,24],height:()=>0,imagery:{
    color:(x,z,out=[])=>{out[0]=71;out[1]=105;out[2]=68;return out;},ndvi:()=>.32
  }};
  const [i]=roundaboutIslands(tile,{rings:[{outer:circleRing(2,-1,12,36),holes:[],width:5,box:[-10,-13,14,11]}]});
  assert.ok(i.coreRadius>6 && i.coreRadius+i.apron<=9.5);
  assert.ok(islandHeight(i,i.x,i.z)>i.curb);
  assert.equal(islandHeight(i,i.x+i.coreRadius+1,i.z),i.curb);
  const relief=[],pieces=[];
  assembleIsland(i,tile,null,relief,pieces);
  assert.equal(relief.length,2);
  assert.ok(relief[0].uv[0]<100);
  const {uv,position}=relief[1];
  for (let j=0,k=0;j<position.length;j+=3,k+=2) {
    assert.ok(Math.abs((uv[k]-128)*i.coreRadius+i.x-position[j])<.001);
    assert.ok(Math.abs(uv[k+1]*i.coreRadius+i.z-position[j+2])<.001);
  }
  assert.ok(pieces.length && pieces.every(p=>Math.hypot(p.x-i.x,p.z-i.z)<i.coreRadius));
});
