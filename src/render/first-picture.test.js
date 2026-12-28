import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirstPicture} from './first-picture.js';

const card=n=>({share:Infinity,whole:false,only:false,unsent:n});
test('pieces go on until nothing is left, and leave the drawing as it was, also when one fails',()=>{
  const t=card(9),first=createFirstPicture(t);assert.equal(first.done,0);
  let last=-1;
  while (first.piece(()=>{assert.ok(t.whole && t.only && t.share<Infinity);t.unsent=Math.max(0,t.unsent-2);},16)) {assert.ok(first.done>=last && first.done<1);last=first.done;}
  assert.equal(first.done,1);assert.deepEqual({...t},{share:Infinity,whole:false,only:false,unsent:0});
  assert.throws(()=>first.piece(()=>{throw new Error('lost');},16));assert.equal(t.share,Infinity);assert.equal(t.only,false);
});
test('a piece is smaller after a long frame and larger after a short one, within bounds',()=>{
  const first=createFirstPicture(card(5)),a=first.share;
  first.piece(()=>{},80);assert.ok(first.share<a);
  for (let k=0;k<40;k++) first.piece(()=>{},10);assert.ok(first.share<=2.4e7 && first.share>a);
  for (let k=0;k<40;k++) first.piece(()=>{},90);assert.ok(first.share>=5e5);
});
