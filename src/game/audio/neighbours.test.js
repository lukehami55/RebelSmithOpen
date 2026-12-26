import test from 'node:test';
import assert from 'node:assert/strict';
import {activity,bellTower,neighbourhood} from './neighbours.js';
import {grove} from './field.js';

const eye={x:0,y:1,z:0},p={x:22,y:1,z:0};
const env={season:{tempC:20,phase:156/365,month:5},place:{lat:39,lon:-80},uSnow:{value:0},uNight:{value:0}};

test('yard and play need actual equipment, weather and local hours',()=>{
  const at=(here,h,e=env)=>activity(here,h,e,{},2026)?.[0];
  const here=grove({colliders:()=>[{id:'r:playground:4',box:[20,0,21,1],y0:0},{kind:'sport.hoop',box:[24,0,25,1],y0:0}]},eye);
  assert.ok(here.play && here.hoop);
  assert.equal(at(here,11),'school');assert.equal(at({hoop:p},12),'ball');
  assert.equal(at(here,20),undefined);assert.equal(at({},10),undefined);
  assert.equal(at({yard:p},10),'mower');assert.equal(at({yard:p},8),'sprinkler');
  assert.equal(at({yard:p},10,{...env,season:{...env.season,phase:157/365}}),undefined);
  assert.equal(at(here,12,{...env,uSnow:{value:.8}}),undefined);
});

test('peepers need an eastern spring night beside fresh water',()=>{
  const e={...env,season:{month:3,tempC:11},uNight:{value:1}};
  const at=(water,m=e)=>activity({},21,m,water,2026)?.[0];
  assert.equal(at({pond:p}),'peepers');assert.equal(at({}),undefined);
  assert.equal(at({pond:p,coast:true}),undefined);
  assert.equal(at({pond:p},{...e,place:{lat:39,lon:-110}}),undefined);
  assert.equal(at({pond:p},env),undefined);
});

test('a named church chimes across an hour boundary and an approaching train warns once',()=>{
  const b={id:'b:a',kind:'church',centre:[22,4,0],name:'Temple'};
  const tile={meta:{buildings:{structures:[b]}}};
  assert.equal(bellTower(tile,eye),undefined);
  b.name='Parish Church';const tower=bellTower(tile,eye);
  assert.equal(tower.x,22);assert.equal(bellTower(tile,eye,new Set([b.id])),undefined);
  const heard=[],ctx={currentTime:0},n=neighbourhood(ctx,{get:name=>name},{call:name=>heard.push(name)});
  const stop={s:10,c:{major:true,warning:false}},trip={...p,head:1,speed:10,stops:[stop]};
  const tick=h=>n(eye,{tower},h,env,{trains:{trip}}, {},1);
  tick(11);tick(11.999);tick(12);tick(12);
  assert.deepEqual(heard,['chime']);
  stop.c.warning=true;tick(12);tick(12);
  assert.deepEqual(heard,['chime','crossing']);
});
