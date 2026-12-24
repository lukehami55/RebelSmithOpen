import test from 'node:test';
import assert from 'node:assert/strict';
import {homesNear,likelyCrown} from './yard-crowns.js';
import {makeGrid} from './raster.js';

const grid=makeGrid([0,0,60,60],.5);
const seg=(score,green)=>({score:new Float32Array(grid.size).fill(score),mask:new Uint8Array(grid.size).fill(1),vegMean:new Float32Array(grid.size).fill(green)});

test('a yard is the ground round a home, not round a warehouse',()=>{
  const near=homesNear([{box:[20,20,32,30],area:120},{box:[200,20,260,80],area:3600}]);
  assert.ok(near(26,25) && near(40,25));
  assert.ok(!near(50,25) && !near(230,85));
  assert.ok(!homesNear()(0,0));
});

test('bright even lawn is not taken for a tree; a sure, dark and broad crown is',()=>{
  assert.equal(likelyCrown({grid,seg:seg(.55,.42)},{radius:2},30,30,false),false);
  assert.equal(likelyCrown({grid,seg:seg(.85,.2)},{radius:4},30,30,false),true);
  // One the rule wavers over goes with the measured crowns beside it.
  const open=seg(.6,.25);
  assert.equal(likelyCrown({grid,seg:open},{radius:3.6},30,30,false),false);
  assert.equal(likelyCrown({grid,seg:open},{radius:3.6},30,30,true),true);
});
