import test from 'node:test';
import assert from 'node:assert/strict';
import {smoothDips} from './dips.js';

// One-way pieces along x, joined end to end at connectors k0..kn.
const street=(counts,lengths,extra=[])=>{
  let x=0;
  return counts.map((n,i)=>{
    const L=lengths[i],road={id:`r${i}`,cls:'secondary',name:'Main',oneway:1,points:[[x,0],[x+L/2,0],[x+L,0]],joints:[{i:0,key:`k${i}`},{i:2,key:`k${i+1}`}],facts:{tags:{lanes:String(n),...extra[i]}}};
    x+=L;
    return {road,tags:{lanes:String(n)}};
  });
};
const lanes=items=>items.map(it=>Number(it.tags.lanes));

test('a one-block dip between equal neighbours takes their count',()=>{
  const s=street([3,2,3],[130,125,130]);
  assert.equal(smoothDips(s),1);
  assert.deepEqual(lanes(s),[3,3,3]);
});
test('a dip mapped as two short pieces is one stretch',()=>{
  const s=street([3,2,2,3],[130,60,70,130]);
  smoothDips(s);
  assert.deepEqual(lanes(s),[3,3,3,3]);
});
test('a long stretch, a real drop, or unequal neighbours stay',()=>{
  const long=street([3,2,3],[130,240,130]);smoothDips(long);assert.deepEqual(lanes(long),[3,2,3]);
  const drop=street([3,2,2],[130,125,130]);smoothDips(drop);assert.deepEqual(lanes(drop),[3,2,2]);
  const two=street([4,2,4],[130,125,130]);smoothDips(two);assert.deepEqual(lanes(two),[4,2,4]);
});
test('a turn lane, parking or a bike lane explains the dip',()=>{
  const trap=street([3,2,3],[130,125,130],[{'turn:lanes':'||right'},{},{}]);smoothDips(trap);assert.deepEqual(lanes(trap),[3,2,3]);
  const park=street([3,2,3],[130,125,130],[{},{'parking:right':'lane'},{}]);smoothDips(park);assert.deepEqual(lanes(park),[3,2,3]);
  // The same tag on all three explains nothing.
  const same=street([3,2,3],[130,125,130],[{'cycleway:right':'lane'},{'cycleway:right':'lane'},{'cycleway:right':'lane'}]);smoothDips(same);assert.deepEqual(lanes(same),[3,3,3]);
});
test('a street turning a corner or meeting another name is not a neighbour',()=>{
  const s=street([3,2,3],[130,125,130]);
  s[2].road.name='Other';
  smoothDips(s);
  assert.deepEqual(lanes(s),[3,2,3]);
});
