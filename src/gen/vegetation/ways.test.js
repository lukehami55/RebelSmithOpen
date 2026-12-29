import test from 'node:test';
import assert from 'node:assert/strict';
import {Space} from '../../world/clearance.js';
import {waysOf} from './ways.js';
import {keepWays} from './index.js';

// A hall and a house whose doors look south (+z), a walk 9 m before them.
const tile=()=>({bounds:[-100,-100,100,100],surfaceAt:(x,z)=>z>9 && z<11?'sidewalk':'ground',
  vectors:{buildings:[{id:'hall',area:2400},{id:'home',area:180}]}});
const spaceOf=t=>{
  const s=new Space(t),door=(x,id)=>s.claim('door',{x,z:.75,ux:0,uz:1,hu:.75,hv:1.2},{id,owner:'b:'+id});
  door(0,'hall');door(50,'home');
  s.claim('lamp',{x:-40,z:0,r:.2},{id:'lamp.walk'});
  s.claim('furniture',{x:-60,z:0,r:.8},{id:'art.figure'});
  s.claim('furniture',{x:-60,z:20,r:.8},{id:'bench'});
  s.claim('stand',{x:-80,z:0,r:.3},{id:'b:hall',y1:9});
  return s;
};

test('the way from a door to its walk is four metres wide and ends at the walk',()=>{
  const t=tile(),w=waysOf(t,spaceOf(t));
  assert.ok(w.door(0,5));assert.ok(w.door(1.9,8));
  assert.ok(!w.door(2.6,5),'beside the way');
  assert.ok(!w.door(0,13),'past the walk');
  assert.ok(!w.door(0,-3),'behind the wall');
  assert.ok(w.door(50,3));
  assert.ok(!w.door(50,3,0,false),'the bushes by a house step are left to the house');
});

test('two and a half metres stay free about lamps, figures and flagpoles, not about benches',()=>{
  const t=tile(),w=waysOf(t,spaceOf(t));
  for (const x of [-40,-60,-80]) {assert.ok(w.shown(x,2),String(x));assert.ok(!w.shown(x,4),String(x));}
  assert.ok(!w.shown(-60,22));
});

test('our own plants make way; a surveyed tree stays and is limbed up',()=>{
  const t=tile(),tree=(x,z,source,more={})=>({x,z,source,form:'oak',height:12,radius:4,limb:0,...more}),bush=(x,z,more={})=>({piece:'shrub',x,z,sy:1,...more});
  const recipe={trees:[tree(0,5,'yard'),tree(0,6,'photo',{ours:true}),tree(0,4,'lidar'),tree(-40,1,'street'),tree(-40,2,'mapped'),tree(20,5,'yard')],
    planting:[bush(1,4),bush(50.5,2),bush(-40,1),bush(-40,1,{wild:true}),bush(-40,1,{sy:.05}),bush(20,4)]};
  keepWays(recipe,waysOf(t,spaceOf(t)));
  assert.deepEqual(recipe.trees.map(q=>[q.x,q.z,q.source]),[[0,4,'lidar'],[-40,2,'mapped'],[20,5,'yard']]);
  assert.ok(recipe.trees[0].limb>=2.5);assert.equal(recipe.trees[2].limb,0);
  assert.equal(recipe.planting.length,4);
});
