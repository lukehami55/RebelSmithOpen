import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {rng} from '../../core/rng.js';
import {createTraffic} from '../traffic.js';
import {createLaneIndex} from './lanes.js';
import {drive,indexCars} from './driver.js';
import {createSignals} from './signals.js';
import {flowOf,pickType,localUse} from './demand.js';

function corridor(sign,hour) {
  const lanes=[],index=createLaneIndex(),signals=createSignals(index),cars=[],random=rng(772);
  const pt=x=>[sign*x,0,sign*1.8],line=(x,end)=>Array.from({length:15},(_,k)=>pt(x+(end-x)*k/14));
  const road={cls:'primary',aadt:18000,density:21,count:1,width:3.6,speed:15};
  for (let i=0;i<5;i++) {
    const x=i*172,node='node'+(sign===1?i:4-i);
    lanes.push({...road,id:'r'+i,points:line(x,x+152),next:['j'+i],control:'signal',signal:{node,phase:i===2?1:0},stopAt:149});
    lanes.push({...road,id:'j'+i,points:line(x+152,x+172),next:['r'+(i+1)],junction:node,turn:'s'});
  }
  lanes.push({...road,id:'r5',points:line(860,1050),next:[]});
  // A lane ending before the first signal forces the lead driver to merge.
  lanes.push({...road,id:'end',points:line(0,135).map(([x,y,z])=>[x,y,z-3.6*sign]),right:'r0',next:[]});
  index.refresh({lanes});
  const metrics={hour,sign,started:0,stops:0,blocked:0,changes:0,completed:0,released:0,closePairs:0};
  let last=-Infinity;
  const interval=Math.max(3,3600/flowOf(road,hour,false));
  let due=0;
  for (let i=0;i<20*360;i++) {
    const t=i/20;
    if (t>=due && t<90) {
      const lane=index.byId.get(i?'r0':'end');
      cars.push({id:++metrics.started,lane,s:12,v:11,mode:'drive',style:.96+random()*.1,wait:0,stopped:0,
        think:random(),len:4.8,width:1.9,latT:0,next:lane.nextLanes[0]});
      due+=interval;
    }
    indexCars(cars);signals.update(t);
    for (const c of cars) {
      const before=c.lane,was=c.v;
      drive(c,.05,index,t,random);
      if (before.id==='r2' && c.lane.id==='j2') {
        metrics.released++;
        if (t-last<=3.5) metrics.closePairs++;
        last=t;
      }
      if (c.v<.2 && was>=.2) metrics.stops++;
      if (c.lane.isLink && c.v<.1) metrics.blocked++;
      if (before!==c.lane && !before.isLink && !c.lane.isLink) metrics.changes++;
    }
    for (let k=cars.length-1;k>=0;k--) if (cars[k].lane.id==='r5' && cars[k].s>100) {cars.splice(k,1);metrics.completed++;}
    if (t>=90 && !cars.length) break;
  }
  return metrics;
}

test('a five-junction corridor clears both directions at three demand levels',t=>{
  for (const sign of [-1,1]) for (const hour of [3,12,17.5]) {
    const m=corridor(sign,hour);
    t.diagnostic(JSON.stringify(m));
    assert.equal(m.completed,m.started);
    assert.equal(m.released,m.started);
    if (hour===17.5) assert.ok(m.closePairs>0,'vehicles leave the centre signal in platoons');
    assert.equal(m.blocked,0);
    assert.equal(m.changes,1);
    assert.ok(m.stops>0);
  }
});

test('moving fleet follows neighbouring business uses without repeating blocks or changing freeway demand',()=>{
  const lane={cls:'service',minor:true,speed:5,points:[[0,0,0],[50,0,0]]};
  function sample(use,seed) {
    const tiles=[{meta:{props:{uses:[[10,20,use],[50,0,use],[200,0,'school']]}}}];
    const local=localUse(lane,tiles);
    assert.equal(local,use);
    assert.equal(localUse({...lane,freeway:true},tiles),null);
    const random=rng(seed);
    return Array.from({length:1200},()=>pickType({...lane,localUse:local},12,random));
  }
  const work=sample('warehouse',1),office=sample('office',2),family=sample('school',3),water=sample('launch',4);
  const count=(list,re)=>list.filter(v=>re.test(v)).length;
  assert.ok(count(work,/pickup|van$/)>2*count(office,/pickup|van$/));
  assert.ok(count(family,/minivan/)>2*count(work,/minivan/));
  assert.ok(count(water,/suv|cuv|boxy|pickup/)>count(office,/suv|cuv|boxy|pickup/));
  assert.notDeepEqual(work.slice(0,20),sample('warehouse',2).slice(0,20));
});

test('turning back after a short streaming excursion retains identities and avoids visible births or removals',t=>{
  const camera=new THREE.PerspectiveCamera(60,1.7,.1,3000);
  function view(x,sign) {camera.position.set(x,3,0);camera.lookAt(x+sign*40,1,0);camera.updateMatrixWorld();}
  const lanes=Array.from({length:5},(_,i)=>({id:'l'+i,points:Array.from({length:51},(_,k)=>[k*18-450,0,i*4]),speed:25,
    width:3.5,count:5,index:i,cls:'motorway',aadt:130000,oneway:true,freeway:true,next:[]}));
  const network={lanes,version:1};
  const world={network,groundAt:()=>null,colliders:()=>[],ready:()=>true,source:{tiles:new Map()}};
  const fleet={add:o=>({...o,lights:{},door:0,steer:0,wheelAngle:0}),remove(){},hourly:()=>[],parkedNear(){}};
  const traffic=createTraffic({camera,world,fleet,events:{emit(){}},hour:()=>17,burner:{state:()=>({lit:0,after:0})}});
  let frame=0;
  const step=()=>traffic.update(1/30,frame++/30,{});
  view(0,1);step();
  const ids=traffic.cars.filter(c=>c.mode==='drive' && c.x>50 && c.x<350);
  assert.ok(ids.length>=3);
  view(-620,-1);network.lanes=[];network.version++;
  for (let i=0;i<90;i++) step();
  view(0,1);network.lanes=lanes.map(l=>({...l}));network.version++;
  for (let i=0;i<60;i++) {view(0,i%2?1:-1);step();}
  for (const c of ids) {
    assert.ok(traffic.cars.includes(c));
    assert.equal(c.lane,traffic.index.byId.get(c.lane.id));
  }
  t.diagnostic(JSON.stringify({...traffic.stats,tracked:ids.length}));
  assert.equal(traffic.stats.visibleBirths,0);assert.equal(traffic.stats.visibleDrops,0);
  assert.ok(traffic.stats.returned>=ids.length);
  traffic.dispose();
});
