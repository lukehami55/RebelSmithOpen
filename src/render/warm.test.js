import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {drawOnce} from './warm.js';
import {Many,createLedger,createRuns} from '../game/character/many.js';

test('what is drawn as many runs in one call is stood in for by the same kind, not by a plain mesh',()=>{
  const g=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3)).setIndex([0,1,2]),material=new THREE.MeshBasicMaterial();
  const ledger=createLedger([4]),scene=new THREE.Scene();
  scene.add(new Many(g,material,createRuns(ledger,ledger.first[0],4)),new THREE.Mesh(g,material));
  let kinds;
  drawOnce(scene,()=>{kinds=scene.children.at(-1).children.map(m=>[Boolean(m.isBatchedMesh),m._multiDrawCount]);});
  assert.deepEqual(kinds,[[true,1],[false,undefined]]);
  assert.equal(scene.children.length,2);
});
