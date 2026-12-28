import test from 'node:test';
import assert from 'node:assert/strict';
import {confirmShops} from './confirmed-shops.js';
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
