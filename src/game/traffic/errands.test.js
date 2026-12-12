import test from 'node:test';
import assert from 'node:assert/strict';
import {createLaneIndex} from './lanes.js';
import {createErrands,entryFree} from './errands.js';
import {SPECS} from '../vehicles/specs.js';

const pickup={id:1,points:[[0,0],[45,0]],total:45,order:12,window:30,waiting:[30,24,18,12,6],bypass:[]};
function lot(meta,roads=[]) {
  const cars=[],walks=[],index=createLaneIndex();
  index.refresh({lanes:roads});
  const world={source:{tiles:new Map([[1,{meta}]])},groundAt:()=>({y:0,surface:'parking'}),colliders:()=>[]};
  const fleet={parkedAt:()=>null};
  let serial=0;
  const sim=createErrands({world,index,fleet,cars,events:{emit:(e,p)=>walks.push([e,p])},cap:()=>50,visible:()=>false,random:()=>0,
    make(p) {
      const car={...p,id:++serial,yaw:Math.atan2(p.dx,p.dz),mode:'lot',v:0,width:1.78,length:4.15,spec:SPECS.hatch,fleet:{lights:{},wheelAngle:0}};
      cars.push(car);return car;
    },
    drop(c){cars.splice(cars.indexOf(c),1);},
  });
  return {cars,walks,index,sim,world,fleet};
}

test('an empty bay has one owner through arrival, walking both ways, reversing and departure',()=>{
  const meta={lotStalls:[0,0,0,1,1,0,2.7,5.8,0,0],props:{bays:[0]},buildings:{frontage:[{kind:'retail',door:{x:2,z:10}}]}};
  const {sim,cars,walks}=lot(meta);
  let reverse=0,parked=0;
  const crossing={x:4,y:0,z:-6,r:.32,walks:true};
  for (let i=0;i<1300;i++) {
    sim.update(.05,0,0,12,i===0,i>670 && i<850?[crossing]:[]);
    assert.ok(sim.reserved.size<=1);
    if (cars[0]?.fleet.lights.reverse) reverse++;
    if (cars[0]?.fleet.who===0) parked++;
    assert.ok(cars.filter(c=>Math.hypot(c.x,c.z)<4).length<=1);
    if (sim.stats.departures) break;
  }
  assert.ok(reverse>40 && parked>250);
  assert.equal(walks.length,2);assert.equal(walks[0][0],'parkWalk');
  assert.equal(walks[1][1].tx,walks[0][1].x);
  assert.equal(sim.stats.departures,1);
  const occupied=lot(meta);
  occupied.fleet.parkedAt=()=>({hidden:true});
  occupied.sim.update(1,0,0,12,true,[]);
  assert.equal(occupied.cars.length,0,'a hidden hourly car still owns its space');
});

test('full pickup lane keeps its entry clear, yields to a pedestrian and a reversing car, then accepts an exit gap',t=>{
  const road={id:'aisle',minor:true,points:[[40,0,0],[150,0,0]],speed:5,next:[]};
  const {sim,cars,index}=lot({props:{pickup:[pickup]}},[road]);
  const person={x:35,y:0,z:-2.5,r:.32,walks:true,crossing:{dx:0,dz:1,length:6}};
  const backing={x:39,y:0,z:3,yaw:0,width:2,length:4.8,vz:-1.5};
  const exit=index.list[0];
  exit.cars=[{s:5,len:5,v:0}];
  let max=0,stopped=false,held=false;
  for (let i=0;i<1300;i++) {
    if (i===810) exit.cars.length=0;
    sim.update(.05,0,0,12,i===0,i<550?[person]:i<700?[backing]:[]);
    const queue=cars.filter(c=>c.mode==='lot');
    max=Math.max(max,queue.length);
    for (const [j,q] of queue.entries()) {
      assert.ok(q.x>=2.25 && q.x<=45.01);
      if (j) assert.ok(queue[j-1].x-q.x>=4.8);
    }
    if (i<550 && queue.length) {assert.ok(queue[0].x<33);if (queue[0].x>30 && !queue[0].v) stopped=true;}
    if (i>=550 && i<700) assert.ok(queue[0].x<37);
    if (i>790 && i<810 && queue[0].x>=44.9) held=true;
    if (sim.stats.merged) break;
  }
  assert.ok(stopped && held);
  t.diagnostic(JSON.stringify({max,...sim.stats}));
  assert.equal(max,pickup.waiting.length);
  assert.ok(sim.stats.full>0);
  assert.ok(sim.stats.orders>=2 && sim.stats.pickups>=1);
  assert.equal(sim.stats.merged,1);
  assert.equal(entryFree(pickup,pickup.waiting.map(s=>({s}))),false);
  assert.equal(entryFree({...pickup,total:33},[]),false);
});

test('a blocked entry uses only a verified bypass and cannot queue on the arterial',()=>{
  const line={...pickup,waiting:[],bypass:[[0,5],[35,5]]};
  const meta={props:{pickup:[line]}};
  const {sim,cars}=lot(meta);
  sim.update(.05,0,0,12,true,[]);
  assert.equal(sim.stats.bypassed,1);
  assert.equal(cars[0].z,5);
  const road={id:'main',minor:false,points:[[-20,0,5],[70,0,5]],speed:18,next:[]};
  const arterial=lot(meta,[road]);
  arterial.world.groundAt=()=>({y:0,surface:'road'});
  arterial.sim.update(.05,0,0,12,true,[]);
  assert.equal(arterial.cars.length,0);
});
