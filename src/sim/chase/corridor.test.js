import test from 'node:test';
import assert from 'node:assert/strict';
import {World} from '../../world/world.js';
import {TILE} from '../../world/scheduler.js';
import {pathOf} from '../../world/arrival.js';
import {routeFrom} from './route.js';
import {chaseCorridor} from './corridor.js';

const drive=(...points)=>routeFrom(points.map(([x,z])=>({x,z,width:10})));

test('the preload follows turns and loops, including the shoulder across negative tile seams',()=>{
  const route=drive([128,128],[128,-1700],[-2200,-1700],[-2200,2],[128,2],[128,128]);
  const {cells}=chaseCorridor(route);
  assert.equal(cells.has('-4,-4'),false);
  assert.ok(cells.size<42);
  for (let s=0;s<=Math.ceil(route.length);s++) {
    const {x,z}=route.at(s);
    for (const dx of [-20,20]) for (const dz of [-20,20])
      assert.ok(cells.has(`${Math.floor((x+dx)/TILE)},${Math.floor((z+dz)/TILE)}`));
  }
  assert.equal(cells.keys().next().value,'0,0');
});

test('a missing finish blocks launch, recovers on install and times out only after stalled progress',()=>{
  const route=drive([128,128],[3020,128]),road=chaseCorridor(route);
  const world={tiles:new Map(road.cells),failed:new Map()};
  world.tiles.delete('11,0');
  world.tiles.delete('10,0');
  assert.equal(road.progress(world,0).ready,false);
  world.tiles.set('10,0',{});
  assert.equal(road.progress(world,115000).dead,false);
  assert.equal(road.progress(world,130000).dead,false);
  assert.equal(road.progress(world,240000).dead,true);
  world.tiles.set('11,0',{});
  assert.equal(road.progress(world,240001).ready,true);
  world.tiles.delete('11,0');
  world.failed.set('11,0',{count:5});
  assert.equal(road.progress(world,240002).dead,true);
});

test('a section that is still being made on a slow machine is waited for',()=>{
  const road=chaseCorridor(drive([128,128],[3020,128])),world={tiles:new Map(road.cells),failed:new Map(),pending:new Map()};
  world.tiles.delete('11,0');
  const at=(t,stage)=>{world.pending.set('11,0',{stage});return road.progress(world,t).dead;};
  assert.equal(at(0,'fetch'),false);
  assert.equal(at(100000,'evidence'),false);
  assert.equal(at(200000,'build'),false);
  assert.equal(at(330000,'build'),true);
});

test('scenery prediction takes the planned junction instead of continuing straight',()=>{
  const road=chaseCorridor(drive([0,0],[800,0],[800,800]));
  const [,x,z]=pathOf({x:700,z:0,vx:20,vz:0,road:road.ahead(700)}).at(-1);
  assert.ok(Math.abs(x-800)<1 && z>610);
});

test('the scheduler loads a far road once and hides it without evicting it until released',()=>{
  const sent=[],hidden=[],dropped=[],player={x:128,z:128,vx:0,vz:0};
  const key='14,0',far={tx:14,tz:0,key,shown:true,degraded:['imagery']};
  const world={reserved:new Map([[key,far]]),anchors:[],radius:100,latency:7,quick:true,
    tiles:new Map(),pending:new Map(),failed:new Map(),wantedAt:new Map(),homes:new Map(),
    workers:[{postMessage:m=>sent.push(m.key)}],depth:2,queue:[],shelf:{take(){}},scout(){},
    resigned:()=>false,drop:k=>dropped.push(k),reveal:{hide:t=>hidden.push(t.key)}};
  const plan=()=>World.prototype.plan.call(world,player);
  plan();
  plan();
  assert.deepEqual(sent,['0,0',key]);
  world.tiles.set(key,far);
  world.pending.delete(key);
  world.quick=false;
  plan();
  assert.deepEqual(hidden,[key]);
  assert.deepEqual(dropped,[]);
  world.reserved=null;
  plan();
  assert.deepEqual(dropped,[key]);
});
