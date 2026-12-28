// A damaged building stays in the picture until its pieces take its place: its patches are read first and taken away after.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createShells} from './shell.js';

test('what is left of a building can be lifted while it still stands, and goes only when told',()=>{
  const extras=new Map(),shells=createShells({solids:{addExtra:(key,body)=>extras.set(key,body),removeExtra:key=>extras.delete(key)}}),group=new THREE.Group(),tile={key:'0,0',group},source=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial());
  source.userData.packet={material:'bldgWall'};group.add(source);
  const piece={material:'bldgWall',stride:3,layout:[{name:'position',size:3,type:Float32Array}],count:6,data:new Float32Array([0,0,0,2,0,0,2,2,0,0,0,0,2,2,0,0,2,0])};
  const p=shells.patchFor(tile,'b:1',source,piece);
  p.append(piece);
  const shown=()=>{let n=0;group.traverse(o=>{if (/^patch/.test(o.name)) n+=o.geometry.drawRange.count/3;});return n;};
  assert.equal(shown(),2);
  const left=shells.left(tile,'b:1');
  assert.equal(left[0].count,6);
  assert.equal(shown(),2,'lifting it takes nothing away');
  shells.hush(tile,'b:1',true);
  assert.equal(p.body.count,0,'the ground is read through it');
  shells.hush(tile,'b:1',false);
  assert.ok(p.body.count>0 && shown()===2,'and it is solid again');
  shells.drop(tile,'b:1');
  assert.equal(shown(),0);
  assert.equal(shells.left(tile,'b:1').length,0);
});
