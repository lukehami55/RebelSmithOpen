import test from 'node:test';
import assert from 'node:assert/strict';
import {needOf} from './arrival.js';

test('far behind, what the way comes near to is wanted before what is only seen',()=>{
  const player={x:0,z:0,vx:14,vz:0},near=[400,60,656,316],seen=[100,250,356,506];
  assert.ok(needOf(near,{...player,tight:true})<needOf(seen,{...player,tight:true}));
  assert.ok(needOf([200,-100,456,156],{...player,tight:true})<needOf(near,{...player,tight:true}),'in the order the way comes to it');
});
