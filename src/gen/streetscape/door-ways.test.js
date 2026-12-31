import test from 'node:test';
import assert from 'node:assert/strict';
import {doorWays} from './door-ways.js';
import {Outline} from '../ground/drives/apron.js';
import {polygonRegion} from '../ground/clip.js';

const box=(x0,z0,x1,z1)=>new Outline(polygonRegion([{outer:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]}])),wound=(...b)=>box(...b);
const school={kind:'school',door:{x:0,z:0,dirX:0,dirZ:1}},ends=ways=>ways.at(-1)?.points.at(-1).map(v=>+v.toFixed(1));

test('a door gets a landing and a straight walk to the kerb of the lot before it',()=>{
  const ways=doorWays([school],{floors:wound(-20,12,20,40)});
  assert.equal(ways.length,2);assert.ok(ways[0].half>ways[1].half);
  assert.deepEqual(ends(ways),[0,12.4]);
});
test('it ends at a walk that comes first, and none is laid where one is there',()=>{
  const walk={points:[[-30,7],[30,7]],half:1};
  assert.deepEqual(ends(doorWays([school],{floors:wound(-20,12,20,40),lines:[walk]})),[0,7.4]);
  assert.deepEqual(doorWays([school],{lines:[{points:[[0,1.5],[0,30]],half:1}]}),[]);
});
test('a lot close along the front has one walk between it and the wall, as long as both go together',()=>{
  const ring=[[-20,0],[12,0],[12,-15],[-20,-15]];
  for (const q of [ring,ring.toReversed()]) {
    const ways=doorWays([school],{floors:wound(-8,2.5,40,30),ringOf:()=>q});
    assert.equal(ways.length,1);assert.deepEqual(ways[0].points.map(p=>p[0]).sort((a,b)=>a-b),[-8,12]);assert.ok(Math.abs(ways[0].half*2-2.9)<.01);
  }
});
test('a sidewalk a step off the wall is linked to the door',()=>{
  assert.deepEqual(ends(doorWays([school],{lines:[{points:[[-30,2.5],[30,2.5]],half:1}]})),[0,2.9]);
});
test('with nothing before it, it turns once to what lies beside it',()=>{
  const ways=doorWays([school],{floors:wound(8,-20,30,20)});
  assert.deepEqual(ends(ways),[8.4,3]);assert.equal(ways.at(-1).points.length,3);
});
test('no walk through a building, up a bank, to nothing, or from a home',()=>{
  const lot=wound(-20,12,20,40);
  assert.deepEqual(doorWays([school],{floors:lot,walls:wound(-9,5,9,8)}),[]);
  assert.deepEqual(doorWays([school],{floors:lot,height:(x,z)=>z*.4}),[]);
  assert.deepEqual(doorWays([school],{floors:wound(-20,50,20,80)}),[]);
  assert.deepEqual(doorWays([{...school,kind:'house'}],{floors:lot}),[]);
  const store=[{...school,kind:'warehouse'}],street=wound(-50,20,50,30);
  assert.deepEqual(doorWays(store,{floors:lot,streets:street}),[]);
  assert.deepEqual(ends(doorWays(store,{floors:street,streets:street})),[0,20.4]);
  assert.deepEqual(doorWays([school],{floors:lot,ringOf:()=>[[-8,0],[8,0],[8,-3],[-8,-3]]}),[]);
});
