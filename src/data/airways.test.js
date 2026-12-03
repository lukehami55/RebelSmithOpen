import test from 'node:test';
import assert from 'node:assert/strict';
import {joinPieces} from './airways.js';

test('pieces of a runway that overlap where map tiles meet become one line, in any order and either way round',()=>{
  const a=[[0,0],[500,100],[600,120]],b=[[580,116],[900,180],[1500,300]];
  for (const list of [[a,b],[b,a],[a.toReversed(),b],[a,b.toReversed()]]) {
    const line=joinPieces(list),ends=[line[0],line.at(-1)].sort((p,q)=>p[0]-q[0]);
    assert.deepEqual(ends,[[0,0],[1500,300]]);
    for (let i=2;i<line.length;i++) assert.ok((line[i][0]-line[i-1][0])*(line[1][0]-line[0][0])>0);
  }
  assert.equal(joinPieces([a,[[5000,0],[6000,0]]]),null);
});
