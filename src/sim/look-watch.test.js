import test from 'node:test';
import assert from 'node:assert/strict';
import {stillness} from '../../tools/look/watch.mjs';

test('a look tool counts how long the game stands still, but not the time it was held itself',()=>{
  const q=stillness();let now=0;q.tick(now);q.see('a');
  for (let k=0;k<100;k++) q.tick(now+=1000);
  assert.equal(q.tick(now),100);
  assert.ok(q.tick(now+=3600e3)<102,'an hour in which the process was held is one tick');
  q.see(undefined);assert.ok(q.tick(now+=1000)>102,'no answer is no movement');
  q.see('a');assert.ok(q.tick(now+=1000)>103);
  q.see('b');assert.equal(q.tick(now+=1000),1);
});
