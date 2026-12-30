import test from 'node:test';
import assert from 'node:assert/strict';
import {collapse} from '../../world/destruction.js';
import {note,noted,noteTriangles,noting,openJournal} from '../../world/undo.js';
import {hideRow} from './bodies.js';
import {createHeap} from './heap.js';
import {createUndo,listsOf,putLists} from './undo.js';

const packet=()=>({material:'bldgWall',index:new Uint32Array([0,1,2,2,1,3,4,5,6])});

/** The engine's parts, as far as going back asks them for anything. */
function town() {
  const p=packet(),row={kind:'cone',data:new Float32Array(32).fill(1),count:2},index={cleared:0,clearUpdateRanges() {this.cleared++;},needsUpdate:false};
  const colliders=[{id:'a',gone:false},{id:'b',gone:true}],covers=[{kind:'shop'}];
  const tile={key:'0,0',colliders,meta:{vegetation:{list:[{gone:false}]},buildings:{covers}},group:{children:[{userData:{packet:p},geometry:{index,attributes:{}}}]}};
  const dirty=new Set(),source={tiles:new Map([['0,0',tile]]),instancer:{dirty}};
  const handles=new Set(),handle=()=>{const h={gone:false,remove() {h.gone=true;handles.delete(h);}};handles.add(h);return h;};
  const ledger={events:0,clear() {this.events=0;}},heap=createHeap(),jobs=[];
  const undo=createUndo({source,ledger,heap,fire:{fires:[],dropFor() {}},trees:{list:[],keep() {}},build:{forget() {}},wreck:{handles},
    bodies:{list:[],remove() {}},shells:{reset() {}},groups:new Map(),work:[jobs],dirty() {}});
  return {p,row,index,tile,colliders,covers,dirty,source,handles,handle,ledger,heap,jobs,undo};
}

test('nothing is noted while no game asks for it',()=>{
  openJournal(false);
  assert.equal(noting(),false);
  noteTriangles(packet(),[0]);note({run() {}});
});

test('a town broken and broken again goes back to how it stood',()=>{
  const t=town(),start=t.undo.mark();
  collapse(t.p,[0]);collapse(t.p,[1,2]);
  hideRow(t.source.instancer,t.row,16);
  t.colliders[0].gone=true;t.colliders.push({id:'rubble'});t.covers.length=0;t.tile.meta.vegetation.list[0].gone=true;
  t.heap.add(3,3,4);t.handle();t.jobs.push(1);t.ledger.events=5;
  t.undo.back(start);
  assert.deepEqual([...t.p.index],[0,1,2,2,1,3,4,5,6]);
  assert.ok(t.row.data.every(v=>v===1));
  assert.deepEqual(t.colliders.map(c=>[c.id,c.gone]),[['a',false],['b',true]]);
  assert.equal(t.covers.length,1);
  assert.equal(t.tile.meta.vegetation.list[0].gone,false);
  assert.equal(t.heap.depth(3,3),0);
  assert.deepEqual([t.handles.size,t.jobs.length,t.ledger.events],[0,0,0]);
  assert.ok(t.index.needsUpdate && t.dirty.has('cone'));
  // The mark stands: a second round is taken back the same way.
  collapse(t.p,[2]);t.undo.back(start);
  assert.deepEqual([...t.p.index],[0,1,2,2,1,3,4,5,6]);
  openJournal(false);
});

test('a later mark takes back only what came after it',()=>{
  const t=town(),start=t.undo.mark();
  assert.ok(!noted(),'back to a whole town the rubble is thrown away: nothing of it is remembered');
  collapse(t.p,[0]);const old=t.handle();t.ledger.events=1;
  const fall=t.undo.mark(),depth=t.heap.depth(0,0);
  assert.ok(noted(),'from here on it is');
  collapse(t.p,[1]);const late=t.handle();t.heap.add(0,0,2);
  t.undo.back(fall);
  assert.deepEqual([...t.p.index],[0,0,0,2,1,3,4,5,6]);
  assert.deepEqual([old.gone,late.gone],[false,true]);
  assert.equal(t.heap.depth(0,0),depth);
  assert.equal(t.ledger.events,1,'the first fall still counts');
  assert.ok(noted());t.undo.back(start);assert.ok(!noted());
  openJournal(false);
});

test('a tile that arrives in the middle of a round is remembered whole',()=>{
  const t=town(),start=t.undo.mark(),tile={...t.tile,key:'1,0',colliders:[{id:'c',gone:false}],meta:{}};
  t.source.tiles.set('1,0',tile);t.undo.add(tile);
  tile.colliders[0].gone=true;
  t.undo.back(start);
  assert.equal(tile.colliders[0].gone,false);
  const l=listsOf(tile);tile.colliders.length=0;putLists(l);
  assert.equal(tile.colliders.length,1);
  openJournal(false);
});
