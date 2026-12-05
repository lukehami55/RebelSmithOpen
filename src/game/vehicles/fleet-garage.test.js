import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createFleet} from './fleet.js';
import {STRIDE} from '../../core/packets.js';

// A garage of three decks (the lower two under another deck) and an open roof, 60 m x 35 m: two bays of two rows each, the rows of
// one bay facing across a 7 m aisle, the bays back to back; cars square to the rows (yaw 0: along +z).
function garage(id=777) {
  const rows=[2.65,14.95,20.25,32.55],cars=[];
  for (let k=0;k<3;k++) for (const v of rows) for (let u=1.35;u<60;u+=2.7) cars.push([u,k*3.1,v,0,id,4,k<2?2:1,0,.5,.5,.5,0]);
  const data=new Float32Array(cars.length*STRIDE);
  cars.forEach((c,i)=>data.set(c,i*STRIDE));
  return {count:cars.length,data};
}
// Covered cars drawn in the low and far bodies from an eye, with the rule and without.
function drawn(eye,look) {
  const f=createFleet(new THREE.Scene()),cars=f.addPacket(garage());
  for (const c of cars) c.hidden=false;
  const camera=new THREE.PerspectiveCamera(60,16/9,1,4000);
  camera.position.set(...eye);camera.lookAt(...look);camera.updateMatrixWorld();
  const count=k=>{f.rule.covered=k;for (let i=0;i<40;i++) f.update(camera,0,0);return Object.values(f.counts()).reduce((a,c)=>a+c[2]+c[3],0);};
  return {rule:count(1),none:count(3),covered:cars.filter(c=>c.under).length};
}

test('from high above, the covered cars past the first rows are left out; the rows at the open side stay',()=>{
  // 22 cars a row. Toward the eye: rows 2.65 (at the side) and 20.25 (at the slot between the back-to-back bays) can show through an
  // opening; rows 14.95 and 32.55 lie 12-15 m in, under the deck over them. The roof's 88 are not covered.
  const {rule,none}=drawn([30,180,-240],[30,0,17]);
  assert.equal(none,3*88);
  assert.equal(rule,88+2*44,`rule ${rule}`);
});
test('an eye level with the decks sees into them: every covered car within the low body is drawn',()=>{
  const {rule,none}=drawn([30,4.5,-150],[30,4.5,17]);
  assert.equal(rule,none);
});
test('past the far body start, from no higher than its ceiling, an upper covered deck (a strip over the spandrel) is left out; the ground deck is not',()=>{
  const {rule,none}=drawn([30,4.5,-400],[30,4.5,17]);
  assert.equal(none-rule,88,'the 88 cars of the deck at 3.1 m');
});
test('on the roof deck every car of its garage is drawn',()=>{
  const {rule,none}=drawn([30,8.4,17],[30,8.4,500]);
  assert.equal(rule,none);
});

test('a cell drawn whole (one block a type) gives the same instances, car for car, as drawn one by one',()=>{
  // 40 parked sedans in one 48 m cell, 300 m off: past the mid body, inside the far end (the whole-cell path).
  const rows=[];
  for (let k=0;k<40;k++) rows.push([3+(k%10)*4,0,3+Math.floor(k/10)*8,k*.1,0,4,1,0,.1+k/100,.2,.3,0]);
  const data=new Float32Array(rows.length*STRIDE);rows.forEach((c,i)=>data.set(c,i*STRIDE));
  const f=createFleet(new THREE.Scene()),cars=f.addPacket({count:rows.length,data});
  for (const c of cars) c.hidden=false;
  cars[5].hidden=true;
  const camera=new THREE.PerspectiveCamera(60,16/9,1,4000);
  camera.position.set(24,2,-290);camera.lookAt(24,0,20);camera.updateMatrixWorld();
  f.update(camera,0,0);
  // Some sedans are drawn as coupes (fleet addPacket): every type's far list, every attribute.
  const shown=cars.filter(c=>!c.hidden),got=new Set(),key=(m,p,l,w)=>[m,p,l,w].map(a=>[...a].map(v=>v.toFixed(3)).join()).join('|');
  let n=0;
  for (const t of Object.values(f.tiers)) {
    const list=t.far,mesh=list.mesh,a=mesh.geometry.attributes;
    n+=list.count;
    for (let i=0;i<list.count;i++) got.add(key(mesh.instanceMatrix.array.slice(i*16,i*16+16),a.aPaint.array.slice(i*4,i*4+4),a.aLights.array.slice(i*4,i*4+4),a.aWear.array.slice(i*4,i*4+4)));
  }
  assert.equal(n,shown.length);
  for (const c of shown) assert.ok(got.has(key(c.matrix,[c.paint[0],c.paint[1],c.paint[2],c.who],c.lamps,c.wear)),'car missing');
});
