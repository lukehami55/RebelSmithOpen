import test from 'node:test';
import assert from 'node:assert/strict';
import {flareBars,flareProfile} from './rail-flare.js';

const at=(s,u)=>[s,u];

test('rail flare requires both widening ground and a consistent curb against the asphalt',()=>{
  const scene=(growth,rim)=>({color(s,u){
    const edge=4+growth*(s-9);
    if (s>=9 && u>=2 && u<=edge-.5) return [155,121,110];
    return Array(3).fill(rim && Math.abs(u-edge)<.24?208:98);
  }});
  const fitted=flareProfile(at,scene(.25,true),9);
  assert.equal(fitted.first,9);
  assert.equal(fitted.left,1.5);
  assert.ok(Math.abs(fitted.length-20)<=1);
  assert.equal(flareProfile(at,scene(0,true),9),undefined);
  assert.equal(flareProfile(at,scene(.25,false),9),undefined);
  assert.equal(flareProfile(at,{color:()=>null},9),undefined);
});

test('only repeated diagonal bars can extend the flare along the pocket',()=>{
  const marks=stations=>({color(s,u){
    const v=s+.7*(u-.38*5);
    return Array(3).fill(stations.some(k=>Math.abs(v-k)<.1)?210:105);
  }});
  assert.deepEqual(flareBars(at,marks([-12,0]),5,25),[-12,0]);
  assert.deepEqual(flareBars(at,marks([0]),5,25),[]);
  assert.deepEqual(flareBars(at,marks([-12,0]),5,12),[]);
  assert.deepEqual(flareBars(at,{color:(s,u)=>Array(3).fill(u<2?210:105)},5,25),[]);
});
