import test from 'node:test';
import assert from 'node:assert/strict';
import {roadSound,screening} from './roadside.js';

const eye={x:249,y:2,z:0};

test('a busy road across the seam has a bearing and a quieter night, and disappears on unload',()=>{
  const lane={rank:7,cls:'primary',aadt:18000,points:[[284,0,-140],[284,0,140]]};
  let tile={meta:{lanes:[lane]}};
  const world={tileAt:x=>x>=256?tile:null},day=roadSound(world,eye,13);
  assert.ok(day.level>roadSound(world,eye,2).level);
  assert.equal(day.x,35);assert.equal(day.z,0);
  lane.rank=4;assert.equal(roadSound(world,eye,12).level,0);
  lane.rank=7;tile=null;assert.equal(roadSound(world,eye,12).level,0);
});

test('buildings and wooded strips screen only a road beyond them at ear height',()=>{
  const wall={kind:'building',y0:0,y1:12,ring:[[254,4],[256,4],[256,-4],[254,-4]]};
  const trees=[255,261,264].map(x=>({kind:'tree',x,z:1,y1:7}));
  assert.equal(screening([wall],eye,40,0),1);
  assert.equal(screening([wall],eye,0,40),0);
  assert.equal(screening([wall],{...eye,y:15},40,0),0);
  assert.equal(screening(trees,eye,-40,0),0);
  assert.ok(screening(trees,eye,40,0)>.3);
});
