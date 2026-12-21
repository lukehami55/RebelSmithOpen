import test from 'node:test';
import assert from 'node:assert/strict';
import {deckAt,isDeck} from './bridges.js';

const deck=(x,z,y1,more={})=>({kind:'deck',material:'concrete',y0:y1-1,y1,ring:[[x-3,z-7],[x+3,z-7],[x+3,z+7],[x-3,z+7]],...more});
test('the nearest stretch of a bridge that still stands, and no porch, pier or causeway',()=>{
  const list=[deck(0,0,8),deck(6,0,8),deck(12,0,8,{gone:true}),deck(5,1,8,{id:'house'}),deck(5,0,1.5),{...deck(5,0,8),kind:'pier'}];
  const found=deckAt(list,7,0,()=>0);
  assert.equal(found.c,list[1]);
  assert.ok(found.half>7 && found.half<8);
  assert.equal(deckAt(list.slice(2),7,0,()=>0),null);
  assert.equal(isDeck(deck(0,0,8,{material:'wood'})),false);
});
