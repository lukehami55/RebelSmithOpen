import test from 'node:test';
import assert from 'node:assert/strict';
import {answered} from './sprays.js';

const never=new Promise(()=>{}),now=Promise.resolve();

test('a picture the card has handed over is used, however late it is',async()=>{
  assert.deepEqual(await answered([1,Promise.resolve(2)],never,()=>'again'),[1,2]);
  const early=[Promise.resolve(1)];await now;
  assert.deepEqual(await answered(early,new Promise(done=>setTimeout(done,5)),()=>'again'),[1]);
});

test('a card that never answers, or refuses, does not hold up the start',async()=>{
  assert.equal(await answered([Promise.resolve(1),never],now,()=>'again'),'again');
  assert.equal(await answered([Promise.reject(new Error('lost'))],never,()=>'again'),'again');
});
