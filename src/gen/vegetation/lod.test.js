import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {STRIDE} from '../../core/packets.js';
import {VegetationLod,vinePool} from './lod.js';
import {vineStrips} from './prototypes.js';
import {buildForm} from './forms.js';
import {LAYER} from './layers.js';

test('distant trellises keep both slopes and all headland rows on the original vertices',()=>{
  for (const [name,rows] of [['vineyard',4],['vineyardEnd',1]]) {
    const {far}=buildForm(name),full=new T.BufferGeometry();
    full.setIndex(new T.BufferAttribute(far.index,1));
    full.setAttribute('vegData',new T.BufferAttribute(far.data,4));
    full.setAttribute('position',new T.BufferAttribute(far.position,3));
    const roof=vineStrips(full);
    assert.equal(roof.attributes.position,full.attributes.position);
    assert.equal(roof.index.count,rows*12);
    assert.equal(roof.index.count*2,full.index.count);
    const kept=new Set(roof.index.array);
    for (const i of full.index.array) {
      assert.equal(kept.has(i),far.data[4*i]===LAYER.cropMass_vineyard);
    }
  }
});

test('vine strips never drop a front-facing triangle, including scaled and rotated end rows',()=>{
  for (const [name,margin] of [['vineyard',4.6],['vineyardEnd',.1]]) {
    const {far}=buildForm(name),g=new T.BufferGeometry();
    g.setIndex(new T.BufferAttribute(far.index,1));
    g.setAttribute('normal',new T.BufferAttribute(far.normal,3,true));
    g.setAttribute('vegData',new T.BufferAttribute(far.data,4));
    const masks=[null,null,...[0,-1,1].map(side=>new Set(vineStrips(g,side).index.array))];
    const used=new Set();
    for (const width of [.4,1,1.65]) for (const yaw of [0,1.7,-2.1]) {
      const data=[0,0,0,yaw,1.35,.85,1,width],up=new T.Vector3(0,1,0);
      const vertices=Array.from({length:far.position.length/3},(_,i)=>{
        const v=new T.Vector3().fromArray(far.position,3*i),x=far.root[4*i];
        v.x=x+(v.x-x)*width;
        return v.multiply(new T.Vector3(1.35,.85,1)).applyAxisAngle(up,yaw);
      });
      const faces=[];
      for (let j=0;j<far.index.length;j+=3) {
        const [a,b,c]=far.index.subarray(j,j+3);
        faces.push([a,new T.Plane().setFromCoplanarPoints(vertices[a],vertices[b],vertices[c])]);
      }
      for (let angle=-90;angle<=90;angle++) {
        const q=angle*Math.PI/180,eye=new T.Vector3(160*Math.sin(q),160*Math.cos(q),53).applyAxisAngle(up,yaw);
        const pool=vinePool(data,0,-eye.x,-eye.y,-eye.z,margin);
        used.add(pool);
        if (pool===1) continue;
        for (const [i,plane] of faces) if (!masks[pool].has(i)) assert.ok(plane.distanceToPoint(eye)<0);
      }
      assert.equal(vinePool(data,0,-160,10,0,margin),1);
    }
    assert.deepEqual([...used].sort(),[1,2,3,4]);
  }
});

test('dense orchard batches retain every tree and its sun-facing card, including across negative coordinates',()=>{
  const {lod}=garden(),form=lod.kinds.test.form;
  form.group='tree';
  const imp=lod.prototypes.impostor;
  imp.index={test:0};imp.farMaterial=new T.MeshBasicMaterial();
  imp.atlas={forms:[new T.Vector4(30,9,12,0)]};
  const data=new Float32Array(STRIDE*1024);
  for (let j=0;j<1024;j++) data.set([j%32*8-126,0,(j>>5)*8-126,0,1,1,1,0,1,1,1,0],j*STRIDE);
  lod.addTile('grove',[{kind:'test',data,count:1024}]);
  const {meshes}=lod.tiles.get('grove');
  assert.equal(meshes.length,4);
  const positions=new Set();
  for (const mesh of meshes) {
    assert.ok(mesh.castShadow);
    const g=mesh.geometry,p=g.attributes.iPlace;
    for (let i=0;i<g.instanceCount;i++) {
      positions.add(p.getX(i)+','+p.getZ(i));
      assert.ok(g.boundingSphere.containsPoint(new T.Vector3(p.getX(i)+9,32,p.getZ(i))));
    }
  }
  assert.equal(positions.size,1024);
  lod.removeTile('grove');
  assert.ok(meshes.every(m=>!m.parent));
  lod.dispose();
});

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
