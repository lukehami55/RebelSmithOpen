import test from 'node:test';
import assert from 'node:assert/strict';
import {pockets} from './network.js';

// Three pieces of one street west to east; the middle one is surveyed with turn lanes counted.
function street(middle) {
  const nodes=[0,200,260,460].map(x=>({key:`n${x}`,x,z:0,edges:[]}));
  const piece=(i,lanes,half)=>{
    const a=nodes[i],b=nodes[i+1],edge={id:`e${i}`,cls:'tertiary',a,b,points:[[a.x,0],[(a.x+b.x)/2,0],[b.x,0]],length:b.x-a.x,lanes,half,laneWidth:3.1,centre:0,oneway:0};
    a.edges.push({edge,out:true});b.edges.push({edge,out:false});
    return edge;
  };
  return [piece(0,[1,1],4.5),piece(1,middle,7.5),piece(2,[1,1],4.5)];
}

test('a short wider piece between two like it keeps their through lanes and turns in its middle', () => {
  const edges=street([2,2]);
  pockets(edges);
  assert.deepEqual(edges[1].lanes,[1,1]);
  assert.ok(edges[1].centre>=2.6 && edges[1].centre<=3.6,`centre ${edges[1].centre}`);
});

test('a street that really widens is left alone', () => {
  const edges=street([2,2]);
  edges[2].lanes=[2,2];
  pockets(edges);
  assert.deepEqual(edges[1].lanes,[2,2]);
});
