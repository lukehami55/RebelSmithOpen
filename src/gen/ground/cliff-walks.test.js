import test from 'node:test';
import assert from 'node:assert/strict';
import {endAtRim,tooSteep} from './cliff-walks.js';

// Level at 20 m up to x=20, a face of 60 degrees down to the foot, level again.
const cliff=x=>20-Math.max(0,Math.min(16,(x-20)*1.7)),line=[[0,0],[60,0]];
test('a walk down a cliff ends at its rim and goes on at its foot',()=>{
  const cuts=tooSteep(line,x=>cliff(x));
  assert.equal(cuts.length,1);
  assert.ok(cuts[0][0]>17.5 && cuts[0][0]<21 && cuts[0][1]>28.5 && cuts[0][1]<32,cuts[0].join());
  const tile={walkPlan:{lines:[{points:line,half:.8,kind:'path',path:{}},{points:line,half:.8,kind:'walk',crossing:true,path:{}}],pads:[]}};
  const gone=endAtRim(tile,{base:x=>cliff(x)},[-20,-50,90,50]);
  assert.ok(gone.length>8);
  assert.equal(tile.walkPlan.lines.length,3);
  assert.ok(tile.walkPlan.pads);
});
test('stairs, hills and one wall across a walk are left alone',()=>{
  assert.deepEqual(tooSteep(line,x=>-.55*x),[]);
  assert.deepEqual(tooSteep(line,x=>x>30?1.8:0),[]);
  assert.equal(endAtRim({walkPlan:{lines:[{points:line,half:.8,kind:'path',path:{}}]}},{base:x=>.2*x},[-20,-50,90,50]),null);
});
