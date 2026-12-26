import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {STRIDE} from '../../core/packets.js';
import {Felling} from './felling.js';

const row=(x,z)=>[x,2,z,.4,1,1.1,1,0,1,1,1,.5];
function stub() {
  const data=Float32Array.from([...row(10,10),...row(14,10)]),buffer=new THREE.InstancedInterleavedBuffer(data.slice(),STRIDE,1);
  const geometry=new THREE.InstancedBufferGeometry();
  geometry.setAttribute('iPlace',new THREE.InterleavedBufferAttribute(buffer,4,0));
  const form={name:'oak',group:'tree',height:14,reference:12,tiers:[]};
  return {edits:0,changed() {this.edits++;},about() {return this.cells;},cells:[{tile:'0,0',kind:{form},data,count:2,x:12,z:10,r:12}],tiles:new Map([['0,0',{meshes:[{geometry}]}]]),group:new THREE.Group(),buffer};
}

test('felling takes one tree out of every tier, once, and leaves its neighbour',()=>{
  const lod=stub(),f=new Felling(lod),tree=f.fell(10.3,10,{object:false});
  assert.equal(tree.species,'oak');
  assert.ok(Math.abs(tree.height-15.4)<.01);
  assert.ok(Math.abs(tree.matrix.elements[12]-10)<1e-4 && Math.abs(tree.matrix.elements[14]-10)<1e-4);
  assert.equal(lod.edits,1);
  assert.equal(lod.cells[0].data[5],0);
  assert.equal(lod.buffer.array[5],0);
  assert.ok(lod.cells[0].data[STRIDE+5]>1 && lod.buffer.array[STRIDE+5]>1);
  assert.equal(f.stumps.count,1);
  assert.equal(f.fell(10,10,{object:false,reach:.5}),null);
  assert.ok(f.isGone(10,10) && !f.isGone(14,10));
  assert.equal(f.find(50,50),null);
});
