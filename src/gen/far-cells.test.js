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

test('cell batching keeps input order inside negative owners and mixed runs',()=>{
  const position=new Float32Array([-512,0,-256, -511,0,-240, -500,0,-240,  10,0,10, 20,0,10, 10,0,20]);
  const index=new Uint16Array([3,4,5, 2,3,4, 2,0,1, 3,2,1, 1,2,0, 4,5,3]);
  const out=byCell({position,index},256);
  assert.equal(out.mixed,6);
  assert.deepEqual(out.index,new Uint16Array([2,3,4, 3,2,1, 2,0,1, 1,2,0, 3,4,5, 4,5,3]));
  assert.deepEqual([...out.cells],[-2,-1,6,6, 0,0,12,6]);
});
