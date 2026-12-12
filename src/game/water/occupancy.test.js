import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createBoats} from '../boats.js';
import {createActors} from '../core/actors.js';
import {createBoatPhysics} from './boats.js';
import {env} from '../../render/environment.js';
import {syncMoorings} from '../../render/water-occupancy.js';
import {cells} from '../../render/instancer.js';

function marina() {
  const xs=[8,136,24,40,56],kind='boat.runabout';
  const make=()=>({bounds:[0,0,256,256],shown:true,
    instances:[{kind,count:xs.length,data:Float32Array.from(xs.flatMap(x=>[x,5,20,0,1,1,1,0,.7,.8,.9,x===40?0:1]))},
      {kind:'water.tackle',count:1,data:Float32Array.from([8,5,20,1,2,.5,1,0,1,1,1,-1.6])}],
    colliders:xs.map(x=>({x,z:20,y0:4.7,y1:6,kind:'boat',instance:{kind},tackle:x===8,
      ring:[[x-1,17],[x+1,17],[x+1,23],[x-1,23]]}))});
  const tiles=new Map(),rebuilt=[];
  const world={tiles,waterAt:x=>({y:5,depth:4,ice:x===136?0:env.season.ice}),tileAt:()=>tiles.get(0),
    colliders:()=>tiles.get(0).colliders,instancer:{prototypes:{[kind]:{geometry:new THREE.BoxGeometry(),material:new THREE.MeshBasicMaterial()}},
      fresh:new Set(),dirty:new Set(),rebuild:k=>rebuilt.push(k)}};
  const actors=createActors(world),boats=createBoats({world:{...world,source:world},actors,scene:new THREE.Scene(),kit:{createBoatPhysics}});
  const load=(t=make())=>{tiles.set(0,t);syncMoorings(world,t);actors.apply(t);boats.settle(t);return t;};
  const season=ice=>{env.season.ice=ice;syncMoorings(world);boats.update(1/60,{},false);};
  function check(x,visible) {
    const tile=tiles.get(0),c=tile.colliders.find(c=>c.x===x);
    assert.equal(!c.gone,visible,'obstruction at '+x);
    for (const p of tile.instances) for (let i=0;i<p.count*12;i+=12) if (p.data[i]===x) {
      assert.equal(!!p.data[i+4],visible,p.kind+' at '+x);
    }
  }
  return {load,season,check,boats,actors,rebuilt};
}

test('local ice, thaw, refreeze and shelf returns preserve paired hull, tackle and collision rows',()=>{
  const old=env.season.ice,{load,season,check,boats,rebuilt}=marina();
  try {
    season(0);
    const tile=load(),target=boats.near(8,5,20).boat;
    tile.colliders.at(-1).gone=true;tile.instances[0].data.fill(0,52,55);
    season(.18);
    check(8,false);check(24,false);check(136,true);check(40,true);
    assert.equal(boats.near(8,5,20),null);
    assert.equal(boats.board(target),null);
    assert.equal(rebuilt.length,1);
    cells(tile.instances[0]);
    season(0);check(24,true);check(8,true);check(56,false);
    assert.equal(tile.instances[1].data[4],2);
    season(.18);check(8,false);
    load();check(8,false);
    season(0);load(tile);check(8,true);check(56,false);
    assert.equal(boats.near(8,5,20).name,'runabout');
  } finally {boats.dispose();env.season.ice=old;}
});

test('a bumped hull retires on ice, while a boarded one stays taken through reload and thaw',()=>{
  const old=env.season.ice,{load,season,check,boats,actors}=marina();
  try {
    season(0);
    const tile=load();
    assert.ok(boats.adopt(tile.colliders[0]));
    check(8,false);
    season(.2);check(8,false);
    assert.equal(actors.size,0);
    assert.equal(boats.list.length,0);
    season(0);check(8,true);
    assert.ok(boats.board(boats.near(8,5,20).boat));
    season(.2);load();season(0);check(8,false);
    assert.equal(boats.list.length,1);
    assert.deepEqual(actors.audit(8,20,4),[]);
  } finally {boats.dispose();env.season.ice=old;}
});
