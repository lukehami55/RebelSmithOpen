import test from 'node:test';
import assert from 'node:assert/strict';
import {Keep,weigh} from './keep.js';

test('lets go of what was used longest ago, by weight and by number',()=>{
  const gone=[],k=new Keep('a',{bytes:100,of:v=>v.n,gone:v=>gone.push(v.id)});
  k.set('a',{id:'a',n:40}).set('b',{id:'b',n:40});
  assert.equal(k.get('a').id,'a');
  k.set('c',{id:'c',n:40});
  assert.deepEqual(gone,['b']);
  assert.equal(k.bytes,80);
  k.set('d',{id:'d',n:500});
  assert.deepEqual([k.size,k.has('d'),k.bytes],[1,true,500],'what was just put in stays, however heavy');
  const few=new Keep('b',{count:2});
  few.set(1,{}).set(2,{}).set(3,{});
  assert.deepEqual([few.has(1),few.size],[false,2]);
  few.set(3,{});
  assert.equal(few.size,2);
});
test('weighs arrays',()=>{
  assert.equal(weigh(new Float32Array(4)),16);
  assert.ok(weigh({a:new Uint8Array(100),b:3})>=100);
});
