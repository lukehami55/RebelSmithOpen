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

test('a turn bay lies within a bay length of an opening, or where the median narrows toward its end',async ()=>{
  const {turnBay,BAY}=await import('./medians.js');
  const run=Array.from({length:101},(_,i)=>({s:i*2,gap:12})),r=(open)=>({run,open});
  const at=(a,b)=>run.slice(a,b);
  assert.ok(turnBay(r([true,false]),at(0,12),12,12));
  assert.ok(!turnBay(r([true,false]),at(50,62),12,12));
  assert.ok(!turnBay(r([false,false]),at(0,12),12,12),'an end with no street across it is no opening');
  assert.ok(turnBay(r([false,true]),at(90,101),12,12));
  assert.ok(turnBay(r([false,false]),at(0,8),7,12),'a taper toward the end');
  assert.ok(BAY>=45);
});
