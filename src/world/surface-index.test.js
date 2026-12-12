import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSurfaceIndex,sampleSurface} from './surface-index.js';

test('a razed triangle is no ground, never NaN', () => {
  const walk={material:'sidewalk',position:new Float32Array([0,1,0, 4,1,0, 0,1,4, 4,1,4]),index:new Uint32Array([0,2,1, 1,2,3])};
  const tile={index:buildSurfaceIndex([walk],[0,0,8,8]),packets:[walk],bounds:[0,0,8,8]};
  assert.equal(sampleSurface(tile,1,1).y,1);
  walk.onDeck=true;
  assert.equal(sampleSurface(tile,1,1).onDeck,true);
  assert.equal(sampleSurface(tile,1,1,Infinity,.6,'deck'),null);
  // world.raze fills a destroyed part's index with one corner: the cell still lists its triangles.
  walk.index.fill(walk.index[0]);
  assert.equal(sampleSurface(tile,1,1),null);
  assert.equal(sampleSurface(tile,3,3),null);
});
