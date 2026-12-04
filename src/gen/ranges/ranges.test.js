import test from 'node:test';
import assert from 'node:assert/strict';
import {layoutOf,DEPTH} from './read.js';
import {poolPixel} from '../recreation/fit-pool.js';
import {areaOf,makeFrame} from '../recreation/geometry.js';

test('pool water is told by infrared against green, from a deep lane to a beach entry; sail cloth and grass are not water',()=>{
  // Measured over a lap pool, its leisure pool, its shade sails and the lawn beside them.
  assert.ok(poolPixel(43,121,131,30),'deep lane');
  assert.ok(poolPixel(14,150,174,58),'deep blue under glare');
  assert.ok(poolPixel(172,204,214,103),'beach entry');
  assert.ok(!poolPixel(38,89,102,85),'blue sail');
  assert.ok(!poolPixel(56,76,46,80),'grass');
  assert.ok(!poolPixel(204,193,188,200),'deck');
});

test('a venue puts its bays along the side that faces the outfield, a strip deep, and the rest is the closed back',()=>{
  const f=makeFrame(0,0,1,0,60,15),building=f.rect(-60,-15,60,15),outfield=[[-70,15],[70,15],[90,230],[-90,230]];
  const L=layoutOf({building:{outer:building},outfield:{outer:outfield}});
  assert.ok(L.bays.length>20);
  for (const b of L.bays) {assert.ok(Math.abs(b.z-15)<.01,'on the outfield face');assert.ok(b.nz<-.99,'facing into the building');}
  const strip=L.strip.reduce((s,q)=>s+areaOf(q),0),back=L.back.reduce((s,q)=>s+areaOf(q),0);
  assert.ok(Math.abs(strip-120*DEPTH)<20 && Math.abs(back-120*(30-DEPTH))<30);
  assert.ok(L.entry && L.entry.nz<-.9,'the entry faces away from the bays');
});
