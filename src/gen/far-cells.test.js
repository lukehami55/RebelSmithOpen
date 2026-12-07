import test from 'node:test';
import assert from 'node:assert/strict';
import {byCell} from './horizon.js';

test('far triangles are ordered by the cell that hides them; those across an edge stay drawn', () => {
  // Three triangles: one in cell (0,0), one in cell (1,0) touching its west edge, one across x=256.
  const position=new Float32Array([10,0,10, 100,0,10, 10,0,100,  256,0,10, 300,0,10, 256,0,90,  250,0,10, 270,0,10, 250,0,40]);
  const index=new Uint32Array([3,4,5, 6,7,8, 0,1,2]);
  const out=byCell({position,index},256);
  assert.equal(out.mixed,3);
  assert.deepEqual([...out.index.subarray(0,3)],[6,7,8]);
  assert.deepEqual([...out.cells],[0,0,3,3, 1,0,6,3]);
  assert.deepEqual([...out.index.subarray(3,6)],[0,1,2]);
  assert.deepEqual([...out.index.subarray(6,9)],[3,4,5]);
  assert.equal(out.index.length,index.length);
});
