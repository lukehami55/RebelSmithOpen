import test from 'node:test';
import assert from 'node:assert/strict';
import {footfall,useOf} from './footfall.js';

test('schools fill at the bell, shops by day, homes alone stay quiet',()=>{
  assert.equal(useOf('school'),'school');assert.equal(useOf('strip'),'shop');assert.equal(useOf('house'),'home');
  assert.ok(footfall({school:4},7.8,false)>5 && footfall({school:4},22,false)<.2 && footfall({school:4},8,true)<.5);
  assert.ok(footfall({shop:6},13,false)>footfall({shop:6},2,false)*5);
  assert.ok(footfall({home:20},12,false)<.5 && footfall({home:20,shop:2},12,false)>1);
  assert.ok(footfall({park:1},11,true)>footfall({park:1},11,false));
});
