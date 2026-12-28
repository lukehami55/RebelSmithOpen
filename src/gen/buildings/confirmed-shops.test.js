import test from 'node:test';
import assert from 'node:assert/strict';
import {confirmShops} from './confirmed-shops.js';
import {shopBays} from './shopfront.js';
import {fillShops} from './shop-trades.js';
import {frame} from './poly.js';
import {ringEdges} from './flat.js';

function plan() {
  const ring=[[0,0],[40,0],[40,20],[0,20]];
  return {owned:true,id:'row',kind:'strip',front:3,b:{box:[0,0,40,20],outer:ring},reg:{ring,frame:frame(0,0,0)},biz:{tenants:[]}};
}
const q={id:'a',name:'Indigo Ink',category:'book_store',confidence:.9,x:8,z:-12};
const point={name:'Indigo Ink',x:6,z:3};
const bays=[{s0:0,s1:20},{s0:20,s1:40}];

test('a corroborated misplaced shop uses only its vacant opening, without changing the business plan',()=>{
  const p=plan(),original=structuredClone(p.biz);
  confirmShops([p],[q],[point,point]);
  const e=ringEdges(p.reg.ring,p)[0],known={text:'Other',place:{id:'b'}};
  assert.deepEqual(p.biz,original);
  assert.equal(p.confirmed.length,1);
  assert.equal(fillShops(p,e,bays,new Map()).get(1).place.id,q.id);
  assert.equal(fillShops(p,e,bays,new Map([[1,known]])).get(1),known);
  assert.equal(q.z,-12);
});

test('another assignment, ambiguous shop names and competing roofs prevent recovery',()=>{
  for (const points of [[],[{...point,name:'Indigo'}],[point,{...point,x:15}]]) {
    const p=plan();
    confirmShops([p],[q],points);
    assert.equal(p.confirmed,undefined);
  }
  for (const place of [{...q,confidence:.5},{...q,z:-41},{...q,category:'professional_service'}]) {
    const p=plan();
    confirmShops([p],[place],[point]);
    assert.equal(p.confirmed,undefined);
  }
  const p=plan(),other=plan();
  confirmShops([p,other],[q],[point]);
  assert.equal(p.confirmed,undefined);
  other.b.box=[0,-20,40,-4];other.b.outer=[[0,-20],[40,-20],[40,-4],[0,-4]];
  confirmShops([p,other],[q],[point]);
  assert.equal(p.confirmed,undefined);
  p.biz.tenants=[{place:q,text:q.name}];
  confirmShops([p],[q],[point]);
  assert.equal(p.confirmed,undefined);
});

test('a pin displaced past its neighbour swaps occupied bays without dropping either name',()=>{
  const p=plan(),e=ringEdges(p.reg.ring,p)[0];
  const left={text:'Left',x:24,z:2},right={text:'Right',x:18,z:2};
  const input=new Map([[0,right],[1,left]]);
  const out=fillShops(p,e,bays,input);
  assert.equal(out.get(0),left);
  assert.equal(out.get(1),right);
  assert.equal(input.get(0),right);
  const third={text:'End',x:22,z:2};
  const narrow=Array.from({length:4},(_,i)=>({s0:10*i,s1:10*i+10}));
  const fixed=fillShops(p,e,narrow,new Map([[0,{...right,x:28}],[1,{...left,x:33}],[3,third]]));
  assert.deepEqual([0,1,3].map(i=>fixed.get(i).text),['Left','Right','End']);
});

test('a row with a pin for every door divides the space between shops before assigning names',()=>{
  const p=plan(),edges=ringEdges(p.reg.ring,p),e=edges[0];
  p.seed=0;
  const named=(id,s)=>({text:id,place:{id,confidence:.96,category:'book_store'},x:40-s,z:4});
  p.biz.tenants=[named('A',14),named('B',5),named('C',22),named('D',36)];
  p.shopOrder=[{id:'A',x:36,z:4,edge:e.i},{id:'B',x:24,z:4,edge:e.i}];
  p.confirmed=[{...named('E',10),edge:e.i},{...named('F',30),edge:e.i}];
  const run=shopBays(p,e,edges,true);
  assert.equal(run.length,6);
  assert.equal(run[0].s1,7);
  assert.equal(run.at(-1).s1,40);
  assert.ok(run.every(b=>b.s1-b.s0>=5 && b.s>b.s0 && b.s<b.s1));
  assert.deepEqual([...fillShops(p,e,run,new Map()).values()].map(t=>t.text),['A','E','B','C','F','D']);
  p.shopOrder[1].x=35;
  assert.ok(shopBays(p,e,edges,true).every(b=>!b.tenant));
});

test('a second pin for an assigned tenant can locate it but cannot add it twice',()=>{
  const p=plan();
  p.biz.tenants=[{place:q,text:q.name}];
  confirmShops([p],[q],[point]);
  assert.equal(p.confirmed,undefined);
  assert.equal(p.shopOrder.length,1);
  assert.equal(p.shopOrder[0].id,q.id);
  assert.equal(p.biz.tenants[0].place.z,-12);
});
