import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {STRIDE} from '../../core/packets.js';
import {VegetationLod} from './lod.js';

function garden() {
  const scene=new T.Scene(),material=new T.MeshBasicMaterial(),geometry=new T.PlaneGeometry();
  const tier={name:'near',geometry,material,prepass:material,range:new T.Vector4(0,0,30,50)};
  const form={name:'test',group:'shrub',height:1,reference:1,tiers:[tier],shadow:{geometry,depth:material}};
  const uniforms={uEye:{value:new T.Vector3()},uTime:{value:0}};
  const lod=new VegetationLod({scene,prototypes:{forms:{test:form},uniforms,impostor:{material,farMaterial:material}}});
  const camera=new T.PerspectiveCamera(80,1,.1,200);
  const data=new Float32Array(3*STRIDE);
  for (let i=0;i<3;i++) data.set([i,0,-10,0,1,1,1,0,1,1,1,0],i*STRIDE);
  lod.addTile('tile',[{kind:'test',count:3,data}]);
  return {lod,camera,p:lod.kinds.test.pools[0],shadow:lod.kinds.test.shadow};
}

test('tiny camera motion keeps rows on the GPU, edits upload only their span',()=>{
  const {lod,camera,p,shadow}=garden();
  lod.update(camera);
  for (const q of [p,shadow]) q.buffer.onUploadCallback();
  const version=p.buffer.version;
  camera.position.x+=.001;
  lod.update(camera,1);
  assert.equal(p.buffer.version,version);
  assert.equal(lod.prototypes.uniforms.uTime.value,1);
  assert.equal(shadow.mesh.geometry.instanceCount,0);
  assert.equal(shadow.mesh.visible,true);
  const rows=lod.cells[0].data;
  rows[STRIDE+5]=0;
  lod.update(camera);
  assert.deepEqual(p.buffer.updateRanges,[{start:STRIDE,count:STRIDE}]);
  p.buffer.onUploadCallback();
  rows[8]=.25;
  lod.update(camera);
  assert.deepEqual(p.buffer.updateRanges,[{start:0,count:STRIDE}]);
  assert.deepEqual(shadow.buffer.updateRanges,[{start:0,count:2*STRIDE}],'unrendered changes survive');
  lod.removeTile('tile');lod.update(camera);
  assert.ok(!p.mesh.visible && !p.first.visible && !shadow.mesh.visible);
  lod.dispose();
});

test('vegetation pool growth keeps shared prototype attributes and moves both passes',()=>{
  const {lod,p}=garden(),g=p.mesh.geometry,base=p.base.attributes.position;
  let released=false;
  g.addEventListener('dispose',()=>{released=true;assert.equal(g.attributes.position,undefined);});
  const row=lod.cells[0].data;
  for (let i=0;i<129;i++) p.push(row,0);
  p.flush(true);
  assert.ok(released);
  assert.equal(p.first.geometry,p.mesh.geometry);
  assert.equal(p.mesh.geometry.attributes.position,base);
  assert.equal(p.mesh.geometry.instanceCount,129);
  assert.equal(p.data[128*STRIDE+5],1);
  lod.dispose();
});
