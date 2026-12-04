import test from 'node:test';
import assert from 'node:assert/strict';
import {cutPolygon,overPassage,passagesOf} from './passage.js';

const ring=[[-60,-30],[60,-30],[60,30],[-60,30]];
const road=(points,extra={})=>({cls:'residential',points,box:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],...extra});

test('a street through a garage is a passage; drives, tunnels and streets beside it are not', () => {
  const list=passagesOf(ring,[road([[10,-80],[10,80]]),road([[-20,-80],[-20,80]],{cls:'service'}),road([[30,-80],[30,80]],{tunnel:true}),road([[-80,40],[80,40]])]);
  assert.equal(list.length,1);
  assert.ok(overPassage(list,10,0) && overPassage(list,16,0) && !overPassage(list,20,0));
});

test('a deck across a passage is cut into the two sides, with an edge along each', () => {
  const list=passagesOf(ring,[road([[10,-80],[10,80]])]);
  const {pieces,cuts}=cutPolygon([[-60,3,-30],[60,3,-30],[60,3,30],[-60,3,30]],list);
  assert.equal(pieces.length,2);
  assert.equal(cuts.length,2);
  for (const p of pieces) for (const q of p) assert.ok(!overPassage(list,q[0]+(q[0]>10?.01:-.01),q[2]));
  // A deck wholly beside it stays whole.
  assert.equal(cutPolygon([[-60,3,-30],[-20,3,-30],[-20,3,30],[-60,3,30]],list).pieces.length,1);
});
