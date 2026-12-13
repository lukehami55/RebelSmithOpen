import test from 'node:test';
import assert from 'node:assert/strict';
import {golfPieces} from './pieces.js';

test('range boards have legible outward-facing numerals on both sides',()=>{
  const boards=golfPieces(g=>g);
  for (const yards of [50,125,250]) {
    const g=boards['golf.yardBoard'+yards],{position,normal}=g.attributes;
    const front=[],back=[];
    for (let i=0;i<position.count;i++) {
      const z=position.getZ(i);
      if (Math.abs(Math.abs(z)-.028)>.00001) continue;
      const side=Math.sign(z);
      assert.ok(side*normal.getZ(i)>.99);
      (side>0?front:back).push([side*position.getX(i),position.getY(i)]);
    }
    assert.ok(front.length>4*4);
    assert.deepEqual(front,back);
    assert.ok(g.index.count/3<150);
  }
});
