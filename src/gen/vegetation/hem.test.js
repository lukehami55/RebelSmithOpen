import test from 'node:test';
import assert from 'node:assert/strict';
import {LIMB,SIDES,hemOf} from './hem.js';

const tree=(x,z,more={})=>({x,z,radius:4,height:12,...more}),count=b=>b.toString(2).replaceAll('0','').length;
test('a tree on its own is open on every side',()=>{
  assert.deepEqual(hemOf([tree(0,0),tree(30,0)]),[0,0]);
});
test('two crowns that touch close each other in on the side they touch, no other',()=>{
  const [a,b]=hemOf([tree(0,0),tree(7,0)]);
  assert.ok(a&1);assert.ok(b>>SIDES/2&1);
  assert.ok(!(a>>SIDES/2&1));assert.ok(!(b&1));
  assert.ok(count(a)<=3 && count(b)<=3);
});
test('a sapling closes nothing of a tall tree, which closes a side of it',()=>{
  const [tall,small]=hemOf([tree(0,0),tree(5,0,{height:4,radius:2})]);
  assert.equal(tall,0);assert.ok(small>0);
});
test('within a wood every side is closed, at its rim the outer ones are open',()=>{
  const wood=[];for (let i=0;i<7;i++) for (let j=0;j<7;j++) wood.push(tree(i*6,j*6));
  const hem=hemOf(wood);
  assert.equal(hem[3*7+3],2**SIDES-1);
  assert.ok(!(hem[3]>>SIDES/2&1),'west of the western row');
});
test('at the border of a tile a wood is taken to go on, a single tree is not',()=>{
  const wood=[];for (let i=0;i<5;i++) for (let j=0;j<5;j++) wood.push(tree(1+i*6,j*6));
  assert.equal(hemOf(wood,[0,-100,100,100])[2]>>SIDES/2&1,1);
  assert.equal(hemOf([tree(1,0)],[0,-100,100,100])[0],0);
});
test('the height a crown is pruned to is kept beside the bits, in single precision',()=>{
  const packed=new Float32Array([3.37+LIMB*255])[0];
  assert.ok(Math.abs(packed%LIMB-3.37)<.001);assert.equal(Math.floor(packed/LIMB),255);
});
