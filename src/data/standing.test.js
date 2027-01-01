import test from 'node:test';
import assert from 'node:assert/strict';
import {roundOf,standInWater} from './standing.js';

const ring=(x,z,r,n=8)=>Array.from({length:n},(_,i)=>[x+Math.cos(i/n*Math.PI*2)*r,z+Math.sin(i/n*Math.PI*2)*r]);
const boxOf=p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))];
const thing=(id,outer,more={})=>({id,kind:'',name:'',outer,holes:[],box:boxOf(outer),height:0,minHeight:0,...more});
const river={outer:[[-200,-60],[200,-60],[200,60],[-200,60]],holes:[],box:[-200,-60,200,60]};
const map=(buildings,more={})=>({water:[river],works:[],buildings:buildings.slice(),nearBuildings:buildings.slice(),built:buildings.map(b=>({id:b.id,box:b.box})),decks:[],landmarks:[],addresses:[],places:[],...more});
const left=(b,more)=>{const o=map([b],more);standInWater(o);return [o.buildings.length,o.works.length];};

test('a round cell in open water, mapped as a building and as a pier, is one work and no house',()=>{
  const b=thing('a',ring(0,0,3.9),{kind:'commercial'}),p=thing('b',ring(.2,0,4,10),{kind:'pier'}),o=map([b],{decks:[p],landmarks:[p,{id:'x',kind:'flagpole',point:[0,0]}]});
  standInWater(o);
  assert.deepEqual([o.buildings.length,o.nearBuildings.length,o.built.length,o.decks.length,o.landmarks.length],[0,0,0,0,1]);
  assert.deepEqual(o.works.map(w=>w.kind),['cell']);
  assert.ok(Math.abs(o.works[0].r-3.7)<.2);
});

test('what somebody lives in, walks to, or knows by name stays as it was',()=>{
  const cell=ring(0,0,4),pier={id:'p',kind:'pier',points:[[0,-60],[0,-3]],box:[0,-60,0,-3],width:2};
  assert.deepEqual(left(thing('shed',[[0,0],[6,0],[6,8],[0,8]])),[1,0],'a boat house or a shed has corners');
  assert.deepEqual(left(thing('shore',ring(0,-54,4))),[1,0],'it touches the bank');
  assert.deepEqual(left(thing('dry',ring(0,-90,4))),[1,0]);
  assert.deepEqual(left(thing('pavilion',cell),{decks:[pier]}),[1,0],'a pier leads to it');
  assert.deepEqual(left(thing('home',cell),{addresses:[{x:1,z:1}]}),[1,0]);
  assert.deepEqual(left(thing('bar',cell),{places:[{x:1,z:1}]}),[1,0]);
  assert.deepEqual(left(thing('light',cell,{kind:'lighthouse'})),[1,0]);
  assert.deepEqual(left(thing('named',cell,{name:'Outer Light'})),[1,0]);
  assert.deepEqual(left(thing('fort',ring(0,0,30,16))),[1,0]);
});

test('an outline is round or it is not',()=>{
  assert.ok(Math.abs(roundOf(ring(5,7,4,12)).x-5)<1e-6);
  assert.equal(roundOf([[0,0],[8,0],[8,8],[0,8]]),null);
  assert.equal(roundOf([[0,0],[4,0],[8,0],[12,0],[12,3],[8,3],[4,3],[0,3]]),null);
});

test("a lock's long wall mapped as a building is a wall; a long boat is not",()=>{
  const wall=thing('w',[[-60,0],[60,0],[60,5],[-60,5]],{area:600}),o=map([wall]);
  standInWater(o);
  assert.deepEqual([o.buildings.length,o.built.length,o.works[0]?.kind],[0,0,'wall']);
  assert.deepEqual(left({...wall,name:'Maneuver Boat No. 2'}),[1,0]);
  assert.deepEqual(left({...wall,name:'Old Lock'}),[0,1]);
  assert.deepEqual(left(thing('hall',[[-20,0],[20,0],[20,16],[-20,16]],{area:640})),[1,0]);
  assert.deepEqual(left(thing('row',[[-60,54],[60,54],[60,59],[-60,59]],{area:600})),[1,0],'it stands by the bank');
});
