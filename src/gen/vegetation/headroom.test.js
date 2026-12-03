import test from 'node:test';
import assert from 'node:assert/strict';
import {decksBy,fitToDecks} from './headroom.js';
const tree=o=>({height:14,radius:5,scaleXZ:1,scaleY:1,...o});
test('a tall tree beside a low deck is pruned over it',()=>{
  const t=tree();
  assert.ok(fitToDecks(t,0,[{gap:2,y:1.8,clear:4.4}]));
  assert.ok(Math.abs(t.limb-6.2)<1e-9 && t.radius===5);
});
test('beside a high deck it is kept back, below it kept low, under it left alone, and gone where nothing fits',()=>{
  const a=tree();
  assert.ok(fitToDecks(a,0,[{gap:4,y:8,clear:4.4}]) && a.radius<=3.5+1e-9 && a.height>10);
  const b=tree();
  assert.ok(fitToDecks(b,0,[{gap:.2,y:9,clear:4.4}]) && b.height<=7.3+1e-9);
  const c=tree();
  assert.ok(fitToDecks(c,0,[{gap:-1,y:17,clear:4.4}]) && c.height===14);
  assert.equal(fitToDecks(tree(),0,[{gap:.2,y:3.5,clear:5.6}]),false);
});
test('decks and rail bridges are found by their edges',()=>{
  const near=decksBy({structures:{edges:[1],at:()=>[{edge:{half:4,length:50},d:7,s:20,y:9}]},railBridges:[{box:[0,0,30,0],right:2.85,pts:[{x:0,z:0,y:6},{x:10,z:0,y:6}]}]});
  assert.deepEqual(near(0,6,4).map(q=>[q.gap,q.clear]).map(([g,c])=>[+g.toFixed(2),c]),[[3,4.4],[3.15,5.6]]);
});
