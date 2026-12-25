import test from 'node:test';
import assert from 'node:assert/strict';
import {decodePave,paveAt} from './pave-facts.js';

// One bucket near 41.6 N 93.6 W: an arterial east to west, a side street across it, a freeway's one line, a gravel road.
const b=decodePave({r:[[3,3,6,1],[7,2,0,0],[1,4,0,0],[7,1,0,0]],l:[[0,100,500,3000,0],[1,1000,100,0,3000],[2,100,2000,1500,0,1500,0],[3,4000,4000,900,0]]},-93.6,41.6);
const at=(x,z)=>[41.6-z*1e-5,-93.6+x*1e-5];

test('a street takes the word of the line beside it that runs its way and is of its rank',()=>{
  assert.deepEqual(paveAt(b,{cls:'secondary'},...at(1000,505),1,0),{stone:3,year:2021,worn:1});
  // The same spot, crossing: the side street's own line, not the arterial's.
  assert.equal(paveAt(b,{cls:'residential'},...at(1003,505),0,1).stone,2);
  assert.equal(paveAt(b,{cls:'residential'},...at(4400,4005),-1,0).stone,1);
  assert.equal(paveAt(b,{cls:'secondary'},...at(1000,540),1,0),null);
});

test('one line serves both halves of a divided road, but not the street beside it',()=>{
  assert.equal(paveAt(b,{cls:'motorway',oneway:true},...at(2500,2022),1,0).stone,4);
  assert.equal(paveAt(b,{cls:'residential'},...at(2500,2022),1,0),null);
  assert.equal(paveAt(b,{cls:'motorway',oneway:true,link:true},...at(2500,2022),1,0),null);
});
