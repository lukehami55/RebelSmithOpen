import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mappedOr} from './plan.js';

test('returns that read a storey short never lower a mapped height; a map far off is overruled',()=>{
  assert.equal(mappedOr({height:10},7.8),10);
  assert.equal(mappedOr({height:10},12.5),12.5);
  assert.equal(mappedOr({height:30},6),6);
  assert.equal(mappedOr({levels:2},6.4),6.4);
});
