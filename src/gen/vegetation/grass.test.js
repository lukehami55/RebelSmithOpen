import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGrass} from './grass.js';

test('a tile arriving is read into the grass field a few rows a frame, only inside its bounds',()=>{
  const read=[];
  const grass=createGrass({quality:'balanced',world:{heightAt:(x,z)=>{read.push([x,z]);return 0;},tintAt:()=>[.1,.15,.05,1],clearanceAt:()=>1}});
  const camera=new THREE.PerspectiveCamera(60,1.6,.1,1000);
  camera.position.set(.3,1.7,.3);
  camera.updateMatrixWorld();
  grass.update(camera,0);
  const lattice=()=>read.filter(([x,z])=>x%1===.5 || x%1===-.5);
  assert.equal(lattice().length,128*128,'the first frame reads the whole field');
  read.length=0;
  grass.update(camera,0);
  assert.equal(lattice().length,0,'standing still reads nothing');
  grass.invalidate([10,-20,40,5]);
  const frames=[];
  for (let k=0;k<40;k++) {read.length=0;grass.update(camera,0);frames.push(lattice().slice());}
  const all=frames.flat();
  assert.ok(Math.max(...frames.map(f=>f.length))<=8*32,'a few rows a frame');
  assert.ok(all.every(([x,z])=>x>=9 && x<=41 && z>=-21 && z<=6),'nothing outside the bounds');
  const keys=new Set(all.map(p=>p.join()));
  assert.equal(keys.size,all.length,'each read once');
  for (let z=-20;z<5;z++) for (let x=10;x<40;x++) assert.ok(keys.has(`${x+.5},${z+.5}`),`read ${x},${z}`);
  grass.dispose();
});
