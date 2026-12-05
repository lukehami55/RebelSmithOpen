import test from 'node:test';
import assert from 'node:assert/strict';
import {widthPieces} from './medians.js';

test('a median is finished piece by piece where its width changes (a turn pocket beside a planted stretch)', () => {
  const run=[...Array(20)].map((_,i)=>({s:i*2,gap:i<10?6:2.5}));
  const pieces=widthPieces(run);
  assert.equal(pieces.length,2);
  assert.ok(pieces[0].every(q=>q.gap===6));
  // Pieces meet with a sample's overlap, so no ground shows between them.
  assert.equal(pieces[1][0],pieces[0].at(-1));
  // A steady median is one piece.
  assert.equal(widthPieces(run.slice(0,10)).length,1);
});
