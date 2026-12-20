import test from 'node:test';
import assert from 'node:assert/strict';
import {createHeap} from './heap.js';

test('rubble is solid only once it has landed, and only on the land it fell on',()=>{
  const h=createHeap();
  h.add(5,5,2,null,3,10);
  assert.ok(h.depth(5,5)>.05,'planned at once');
  assert.equal(h.firm(5,5,10),0,'not yet stood on');
  h.update(2.9);
  assert.equal(h.firm(5,5,10),0);
  h.update(3.1);
  assert.ok(h.firm(5,5,10)>.05,'landed');
  assert.equal(h.firm(5,5,4),0,'not on a floor far below it');
  h.lay(0,0,4,4,()=>1.2,5,10);
  assert.equal(h.firm(2,2,10),0);
  h.update(6);
  assert.ok(Math.abs(h.firm(2,2,10)-1.2)<.05);
});
test('what is pushed off the heap leaves it lower',()=>{
  const h=createHeap();
  h.add(1,1,1);
  const before=h.firm(1.25,1.25);
  h.take(1.25,1.25,.05);
  assert.ok(h.firm(1.25,1.25)<before);
});
test('out-of-order landings keep exact ticks, including pushes and a reset mid-fall',()=>{
  const h=createHeap(),at=()=>h.firm(.25,.25);
  const lay=(d,t)=>h.lay(0,0,0,0,()=>d,t);
  lay(1,1.03);lay(2,1.01);lay(3,1.01);lay(4,5);
  h.update(1);
  assert.deepEqual([at(),h.version],[0,0]);
  h.update(1.01);
  assert.deepEqual([at(),h.version],[3+2.35*.35,2]);
  h.take(.25,.25,.25);
  h.update(1.03);
  assert.deepEqual([at(),h.version],[3+2.35*.35-1,4]);
  h.clear();
  lay(1,5);
  h.update(8);
  assert.deepEqual([at(),h.depth(.25,.25),h.version],[1,1,6]);
});

test('cell history survives emptying, page boundaries and distant signed coordinates',()=>{
  const h=createHeap();
  const points=[[-8.25,-8.25],[-7.75,-7.75],[-.25,-.25],[.25,.25],[7.75,7.75],[8.25,8.25],
    [32768.25,.25],[-32767.75,.25],[1e7+.25,-2e7+.25]];
  for (const [i,[x,z]] of points.entries()) {
    h.lay(x,z,x,z,()=>.125);
    h.take(x,z,1);
    h.lay(x,z,x,z,()=>i+1,1,0);
    h.lay(x,z,x,z,()=>.5,1.02,10);
  }
  assert.equal(h.cells,points.length);
  h.update(1);
  for (const [i,[x,z]] of points.entries()) {
    assert.equal(h.firm(x,z,0),i+1);
    assert.equal(h.firm(x,z,10),0);
    assert.equal(h.depth(x,z),i+1+.5*.35);
  }
  assert.equal(h.version,points.length*3);
  h.clear();h.update(2);
  assert.equal(h.cells,0);
  assert.equal(h.version,points.length*3+1);
  for (const [x,z] of points) assert.equal(h.depth(x,z),0);
});

test('a large landing keeps every cell and tick across a bin boundary',()=>{
  const h=createHeap(),d=(x,z)=>1+x*.001+z*.002;
  h.lay(-128,-128,128,128,d,2);
  assert.equal(h.cells,513*513);
  h.update(1.99999);
  assert.equal(h.version,0);
  h.update(2);
  assert.equal(h.version,h.cells);
  for (const x of [-127.75,-.25,128.25]) for (const z of [-127.75,.25,128.25]) assert.equal(h.firm(x,z),d(x,z));
});
