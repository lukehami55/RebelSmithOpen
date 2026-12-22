import test from 'node:test';
import assert from 'node:assert/strict';
import {frameOf} from '../data/frame.js';
import {createEarly} from './early.js';

function rig() {
  const log=[];let due=null;
  const early=createEarly({frameOf,lay:p=>log.push(`lay ${p.name}`),drop:()=>log.push('drop'),later:f=>{due=f;return 1;},forget:()=>{due=null;}});
  return {early,log,wait() {const f=due;due=null;f?.();}};
}
const a={name:'a',lat:39.7,lon:-86.1},near={name:'a2',lat:39.7004,lon:-86.1004},b={name:'b',lat:35.1,lon:-90};

test('a picked place is begun once the kits stand, and Launch goes on with it',()=>{
  const {early,log,wait}=rig();
  early.pick(a);wait();
  assert.deepEqual(log,[],'the kits are not there yet');
  early.ready();
  assert.deepEqual(log,['lay a']);
  // The pin's address, a few metres off: the same ground.
  early.pick(near);wait();
  assert.deepEqual(log,['lay a']);
  assert.equal(early.take(near),true);
  assert.equal(early.place,null);
  assert.equal(early.take(near),false,'taken once');
});

test('another pick drops the first at once, and begins only when it settles',()=>{
  const {early,log,wait}=rig();
  early.ready();
  early.pick(a);wait();
  early.pick(b);
  assert.deepEqual(log,['lay a','drop']);
  wait();
  assert.deepEqual(log,['lay a','drop','lay b']);
  assert.equal(early.take(a),false,'a place opened that is not the one under way starts afresh');
});

test('letting go of a place drops it, and one let go in time was never begun',()=>{
  const {early,log,wait}=rig();
  early.ready();
  early.pick(a);early.clear();wait();
  assert.deepEqual(log,[]);
  early.pick(a);wait();early.clear();
  assert.deepEqual(log,['lay a','drop']);
});
