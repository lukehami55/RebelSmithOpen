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
test('nothing more is asked of the card until it is through with the last piece, and slow ones make the next smaller',()=>{
  let state=0,made=0,asked=[];
  const gl={SYNC_GPU_COMMANDS_COMPLETE:1,SYNC_STATUS:2,SIGNALED:3,fenceSync:()=>{made++;state=0;return {};},flush() {},deleteSync() {},getSyncParameter:()=>state};
  const first=createFirstPicture(card(0),gl);
  assert.equal(first.busy,false);
  let left=9;
  const draw=(met,most)=>{asked.push(most);const n=Math.min(most,left);left-=n;return n;};
  assert.equal(first.kinds(draw),false);assert.equal(first.busy,true);assert.equal(first.busy,true);
  state=3;assert.equal(first.busy,false);
  assert.equal(first.kinds(draw),false);assert.ok(asked[1]>asked[0]);
  state=3;assert.equal(first.busy,false);
  assert.equal(first.kinds(draw),true);assert.equal(first.busy,false,'nothing was drawn');assert.equal(made,2);
});
test('a piece is smaller after a long frame and larger after a short one, within bounds',()=>{
  const first=createFirstPicture(card(5)),a=first.share;
  first.piece(()=>{},80);assert.ok(first.share<a);
  for (let k=0;k<40;k++) first.piece(()=>{},10);assert.ok(first.share<=2.4e7 && first.share>a);
  for (let k=0;k<40;k++) first.piece(()=>{},90);assert.ok(first.share>=5e5);
});
