import test from 'node:test';
import assert from 'node:assert/strict';
import {planRoute,routeFrom} from './route.js';
import {pathOnRoads} from './route-planner.js';

const road=(points,keys=[],extra={})=>({cls:'residential',points,
  joints:keys.map((key,i)=>({i,key})).filter(j=>j.key),...extra});

test('both pins on one edge snap to the road in travel order, even in reverse',()=>{
  const way=road([[500,7],[-100,7]],[],{width:7.2,bridge:true});
  const route=routeFrom(pathOnRoads([way],310,-12));
  // The way carries on 100 m behind the start and 110 m of it past the finish.
  assert.equal(route.lead,100);
  assert.equal(route.tail,110);
  assert.equal(route.run,310);
  assert.equal(route.length,520);
  assert.deepEqual(route.at(-20),{x:-100,z:7,dx:1,dz:0,width:7.2,oneway:false,bridge:true});
  assert.deepEqual(route.at(100),{x:0,z:7,dx:1,dz:0,width:7.2,oneway:false,bridge:true});
  assert.equal(route.at(410).x,310);
  assert.equal(route.at(600).x,420);
  assert.equal(pathOnRoads([{...way,oneway:1}],310,-12),null);
  assert.ok(routeFrom(pathOnRoads([{...way,oneway:-1}],310,-12)).at(40).oneway);
});

test('a coincident bridge vertex never creates a turn without a mapped joint',()=>{
  const bridge=road([[0,0],[200,0],[400,0]],['start','deck','exit'],{bridge:true});
  const cross=road([[200,-50],[200,0],[200,300]],['south','under','finish']);
  assert.equal(pathOnRoads([bridge,cross],200,300),null);
  const exit=road([[400,0],[400,300],[200,300]],['exit',null,'finish']);
  const route=routeFrom(pathOnRoads([bridge,cross,exit],200,300));
  assert.equal(route.length,900);
  assert.equal(route.at(200).dx,1);
  assert.equal(route.at(500).dz,1);
  const bend=route.at(400);
  assert.ok(bend.dx>0 && bend.dz>0 && Math.abs(Math.hypot(bend.dx,bend.dz)-1)<1e-6);
  assert.ok(Math.hypot(bend.x-400,bend.z)<2);
});

test('an indirect legal route replaces wrong-way and off-road shortcuts',()=>{
  const direct=road([[0,0],[400,0]],['a','b'],{oneway:-1});
  const track=road([[0,0],[400,0]],['a','b'],{cls:'track'});
  const ways=[direct,track,...[150,50,250].map(d=>road([[0,0],[0,d],[400,d],[400,0]],['a',null,null,'b']))];
  assert.equal(routeFrom(pathOnRoads(ways,400,0)).length,500);
});

test('disallow remote and very short routes, honour cancellation before fetching',async ()=>{
  const ways=[road([[0,0],[400,0]])];
  assert.throws(()=>pathOnRoads(ways,300,151),/finish/);
  assert.throws(()=>routeFrom(pathOnRoads(ways,180,0)),/200 m/);
  const start={lat:45,lon:-93},target={lat:46,lon:-93};
  await assert.rejects(planRoute({start,target,signal:AbortSignal.abort()}),{name:'AbortError'});
  await assert.rejects(planRoute({start,target}),/8 km/);
});

test('the lead comes along a real road, at most 110 m, never the wrong way or round a sharp corner',()=>{
  const main=road([[0,0],[400,0]],['a','b']);
  const lead=ways=>pathOnRoads([main,...ways],400,0)[0];
  assert.equal(lead([]).lead,undefined);
  assert.equal(lead([road([[-300,20],[-60,0],[0,0]],[null,null,'a'])]).lead,110);
  assert.equal(lead([road([[0,-200],[0,0]],[null,'a'])]).lead,undefined);
  assert.equal(lead([road([[-200,0],[0,0]],[null,'a'],{oneway:-1})]).lead,undefined);
  const from=lead([road([[-40,0],[0,0]],[null,'a'],{cls:'service'})]);
  assert.ok(from.lead===40 && from.x===-40);
  const path=pathOnRoads([main,road([[-40,0],[0,0]],[null,'a'],{cls:'service'})],400,0);
  assert.deepEqual(path.map(p=>p.width),[undefined,6,9]);
});
