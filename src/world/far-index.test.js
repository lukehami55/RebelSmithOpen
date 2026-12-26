import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {FarIndex} from './far-index.js';

test('far off a face draws its coarse index, near by its full one, and does not waver between them',()=>{
  const packet={index:Uint16Array.from({length:60},(_,i)=>i%9),far:Uint16Array.from({length:12},(_,i)=>i%5),bounds:[0,0,0,10,10,10]},g=new THREE.BufferGeometry(),held=new FarIndex();
  g.setIndex(new THREE.BufferAttribute(FarIndex.of(packet),1));
  held.join({geometry:g},packet);
  const at=x=>{held.update({x,y:5,z:5});return [g.drawRange.start,g.drawRange.count];};
  assert.deepEqual(at(100),[0,60]);
  assert.deepEqual(at(600),[60,12]);
  assert.deepEqual([...g.index.array.subarray(60)],[...packet.far]);
  assert.deepEqual(at(375),[60,12]);
  assert.deepEqual(at(340),[0,60]);
  assert.deepEqual(at(375),[0,60]);
  g.dispose();
  assert.equal(held.held.size,0);
});
