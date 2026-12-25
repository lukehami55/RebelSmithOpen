import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {prepareLoading,prepareWith} from './prepare.js';

test('while loading, no more programs are linked at a time than asked for, each is questioned once it is linked, and all get made',()=>{
  const programs=[],scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),made=new Set();
  const compile=root=>root.traverse(o=>{
    for (const m of [o.material].flat()) {
      if (made.has(m)) continue;
      made.add(m);
      programs.push({program:{},linked:false,asked:0,isReady() {return this.linked;},getUniforms() {assert.ok(this.linked);this.asked++;},getAttributes() {}});
    }
  });
  const renderer={info:{programs},getContext:()=>({}),getRenderTarget:()=>null,setRenderTarget() {},compile};
  const geometry=new THREE.BoxGeometry();
  for (let i=0;i<9;i++) scene.add(new THREE.Mesh(geometry,new THREE.MeshLambertMaterial()));
  // Two that look the same still each get a program of their own ready.
  assert.equal(prepareLoading(2,1e9,5000),0,'nothing to link before a world is known');
  prepareWith({renderer,compileOnly:compile},scene,camera);
  assert.equal(prepareLoading(2,1e9,5000),2);
  assert.equal(programs.length,2);
  assert.equal(prepareLoading(2,1e9,5010),2);
  assert.equal(programs.length,2,'the driver has not finished either');
  programs[0].linked=true;
  assert.equal(prepareLoading(2,1e9,5020),2);
  assert.equal(programs.length,3);
  assert.deepEqual(programs.map(p=>p.asked),[1,0,0]);
  for (let k=0;k<20;k++) {for (const p of programs) p.linked=true;prepareLoading(2,1e9,5030+k);}
  assert.equal(made.size,9);
  assert.equal(prepareLoading(2,1e9,5100),0);
  assert.ok(programs.every(p=>p.asked===1));
  // What comes later is found, and at the end everything that is left goes at once.
  for (let i=0;i<5;i++) scene.add(new THREE.Mesh(geometry,new THREE.MeshLambertMaterial()));
  assert.equal(prepareLoading(1e9,1e9,7000),5);
  geometry.dispose();
});
