import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from './network.js';

const piece=(id,x1,x2,z,opts={})=>({
  id,name:'River',cls:'tertiary',oneway:1,level:0,points:[[x1,z],[x2,z]],
  box:[Math.min(x1,x2),z,Math.max(x1,x2),z],...opts,
});

test('a street continuing along a reversed map segment keeps its through lanes on their original side',()=>{
  for (const length of [55,120]) {
    const before=piece('a',-200,0,0,{oneway:0,facts:{lanes:3,fwd:2,back:1}});
    const after=piece('b',length,0,0,{oneway:0});
    const e=buildNetwork([before,after]).edges[1];
    assert.deepEqual(e.lanes,[1,2]);
  }
});

test('a class guess at the edge of the image cannot widen a street into its median',()=>{
  // Both tiles see the same geometry. Only one has the opposite road in its
  // image window (40 m beyond the padded tile). Neither has a lane survey.
  const roads=[piece('a',0,100,0),piece('b',100,0,-11)];
  const build=north=>buildNetwork(roads,null,[],[-20,north,130,200]).edges[0];
  const a=build(-100),b=build(35);
  assert.deepEqual(a.lanes,[2,0]);
  assert.deepEqual(b.lanes,a.lanes);
  assert.equal(b.half,a.half);
  assert.deepEqual(b.points,a.points);
});

test('nearby opposite traffic on an elevated road is not a street width measurement',()=>{
  const a=piece('a',0,150,0);
  const b=piece('b',150,0,-18,{bridge:true,level:1,facts:{lanes:4}});
  const alone=buildNetwork([a]).edges[0],withDeck=buildNetwork([a,b]).edges[0];
  assert.deepEqual(withDeck.lanes,alone.lanes);
  assert.equal(withDeck.half,alone.half);
});
