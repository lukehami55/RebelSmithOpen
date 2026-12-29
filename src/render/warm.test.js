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

test('a few kinds at a time: each once, alone with the lights, and the scene is as it was after each',()=>{
  const g=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3)).setIndex([0,1,2]),scene=new THREE.Scene(),town=new THREE.Group(),car=new THREE.Group(),off=new THREE.Group();
  const mats=Array.from({length:7},()=>new THREE.MeshBasicMaterial());
  for (const m of [...mats,...mats]) town.add(new THREE.Mesh(g,m));
  car.add(new THREE.Group().add(new THREE.SpotLight()));off.visible=false;
  scene.add(town,car,off);
  const met=new Set(),drawn=[],sizes=[];
  for (let n;n=drawOnce(scene,()=>{assert.deepEqual([town.visible,car.visible],[false,true]);drawn.push(...scene.children.at(-1).children.map(m=>m.material));},met,3);) sizes.push(n);
  assert.deepEqual(sizes,[3,3,1]);
  assert.deepEqual(new Set(drawn),new Set(mats));assert.equal(drawn.length,7);
  assert.deepEqual([town.visible,car.visible,off.visible,scene.children.length],[true,true,false,3]);
  // Two materials of one program are one kind, unless they are set differently; without a program each is its own.
  const [a,b,c]=[0,1,2].map(()=>new THREE.MeshBasicMaterial()),few=new THREE.Scene();c.side=THREE.DoubleSide;
  few.add(...[a,b,c].map(m=>new THREE.Mesh(g,m)));
  assert.equal(drawOnce(few,()=>{},new Set(),9,()=>7),2);assert.equal(drawOnce(few,()=>{},new Set(),9,()=>undefined),3);
  // One that comes later is found; one that fails leaves nothing hidden.
  town.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial()));
  assert.throws(()=>drawOnce(scene,()=>{throw new Error('lost');},met,3));
  assert.equal(town.visible,true);
});
