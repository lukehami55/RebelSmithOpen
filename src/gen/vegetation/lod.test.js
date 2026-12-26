import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {STRIDE} from '../../core/packets.js';
import {VegetationLod} from './lod.js';

test('a dense orchard tile keeps one batch with every tree and its sun-facing card, including across negative coordinates',()=>{
  const {lod}=garden(),form=lod.kinds.test.form;
  form.group='tree';
  const imp=lod.prototypes.impostor;
  imp.index={test:0};imp.farMaterial=new T.MeshBasicMaterial();
  imp.atlas={forms:[new T.Vector4(30,9,12,0)]};
  const data=new Float32Array(STRIDE*1024);
  for (let j=0;j<1024;j++) data.set([j%32*8-126,0,(j>>5)*8-126,0,1,1,1,0,1,1,1,0],j*STRIDE);
  lod.addTile('grove',[{kind:'test',data,count:1024}]);
  const {meshes}=lod.tiles.get('grove');
  assert.equal(meshes.length,1);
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

test('near cards occlude terrain while distant cards wait for the opaque scene, independent of shadow settings',()=>{
  const {lod}=garden(),imp=lod.prototypes.impostor;
  imp.farMaterial=new T.MeshBasicMaterial();
  lod.shadows=false;
  lod.farShadow=false;
  const trees=[{layers:new Uint8Array(1),data:new Float32Array([0,0,0,0,1,1,1,0,1,1,1,0]),count:1}];
  const near=lod.impostors('tile',trees,imp.material),far=lod.impostors('patch',trees,imp.farMaterial);
  assert.ok(near.renderOrder<0 && far.renderOrder>0);
  assert.ok(near.receiveShadow && !near.castShadow);
  assert.ok(!far.receiveShadow && !far.castShadow);
  lod.tiles.set('tile',{meshes:[near,far]});
  lod.dispose();
});

test('plants near a point are found by square just as in a walk over all of them, also after tiles went',()=>{
  const {lod}=garden(),form=lod.kinds.test.form;
  form.group='shrub';form.name='boxwood';
  let seed=7;
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const tile=(i,j)=>{
    const n=60,data=new Float32Array(STRIDE*n);
    for (let k=0;k<n;k++) data.set([(i+rnd())*80-3,0,(j+rnd())*80-3,0,1,.5+rnd(),1,0,1,1,1,0],k*STRIDE);
    lod.addTile(i+','+j,[{kind:'test',data,count:n}]);
  };
  for (let i=-3;i<3;i++) for (let j=-3;j<3;j++) tile(i,j);
  for (const key of ['0,0','-1,2','-3,-3']) lod.removeTile(key);
  tile(0,0);
  const quick=lod.about.bind(lod);
  for (let k=0;k<300;k++) {
    const x=rnd()*500-250,z=rnd()*500-250,reach=[.45,3,9,40][k%4];
    const squares=[lod.felling.shrubs(x,z,reach),lod.felling.find(x,z,reach,'shrub')];
    lod.about=()=>lod.cells;
    assert.deepEqual(squares,[lod.felling.shrubs(x,z,reach),lod.felling.find(x,z,reach,'shrub')]);
    lod.about=quick;
  }
  assert.ok(lod.felling.shrubs(20,20,40).length>20);
  lod.dispose();
  assert.equal(lod.squares.size,0);
});

test('far trees stand in for a tile that is late, and only there',()=>{
  const {lod}=garden(),imp=lod.prototypes.impostor,camera=new T.PerspectiveCamera(80,1,.1,5000);
  imp.farMaterial=new T.MeshBasicMaterial();
  const uniforms=imp.farMaterial.userData.uniforms={uShown:{value:null},uShownAt:{value:null},uShownSpan:{value:1}};
  Object.assign(lod.prototypes.uniforms,{uHorizon:{value:new T.Vector2(500,640)},uFarLimit:{value:new T.Vector2(2300,2900)}});
  imp.atlas={forms:[new T.Vector4(14,5,13,0)]};
  lod.shadows=false;
  const mesh=lod.impostors('0:0,0',[{layers:new Uint8Array(1),data:new Float32Array([40,0,40,0,1,1,1,0,1,1,1,0]),count:1}],imp.farMaterial);
  lod.tiles.set('0:0,0',{meshes:[mesh]});
  lod.update(camera);
  assert.equal(mesh.visible,false,'near trees stand there');
  lod.setLate(new Set(['0:0,0']));lod.update(camera);
  assert.equal(mesh.visible,true);
  lod.setLate(new Set());lod.update(camera);
  assert.equal(mesh.visible,false);
  const texture=new T.Texture(),corner=new T.Vector2(3,4);
  lod.setShown(texture,corner,16384);
  assert.deepEqual([uniforms.uShown.value,uniforms.uShownAt.value,uniforms.uShownSpan.value],[texture,corner,16384]);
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

test('in winter a tile draws leaves only of trees that have them and twigs only of those that lost some, and every tree still casts',()=>{
  const {lod,camera}=garden(),imp=lod.prototypes.impostor;
  imp.farMaterial=new T.MeshBasicMaterial();imp.twigMaterial=new T.MeshBasicMaterial();imp.atlas={forms:[new T.Vector4(12,4,12,0)]};
  Object.assign(lod.prototypes.uniforms,{uHorizon:{value:new T.Vector2(500,640)},uFarLimit:{value:new T.Vector2(2300,2900)},uAutumn:{value:1},uLeaf:{value:.5},uBloom:{value:0}});
  // Evergreen, maples early and late in the fall, by turns.
  const codes=[0,1.02,1.5,1.98],data=new Float32Array(STRIDE*40);
  for (let i=0;i<40;i++) data.set([i,0,-20,0,1,1,1,0,1,1,1,codes[i%4]],i*STRIDE);
  const mesh=lod.impostors('t',[{layers:new Uint8Array(40),data,count:40}],imp.material),{twigs}=mesh;
  lod.tiles.set('t',{meshes:[mesh]});
  const rows=g=>{const p=g.attributes.iPlace,t=g.attributes.iTint;return Array.from({length:g.instanceCount},(_,i)=>[p.getX(i),t.getW(i)]);};
  const shown=()=>{mesh.onBeforeRender();const leafy=rows(mesh.geometry),bare=rows(twigs.geometry);mesh.onBeforeShadow();return {leafy,bare,cast:mesh.geometry.instanceCount};};
  const run=leaf=>{lod.prototypes.uniforms.uLeaf.value=leaf;lod.update(camera);const moving=shown();for (let i=0;i<30;i++) lod.update(camera);return [moving,shown()];};
  const [moving,rest]=run(.3);
  assert.deepEqual([moving.leafy.length,moving.bare.length],[40,40],'while the year moves none can be missing');
  assert.equal(rest.cast,40);
  assert.ok(rest.leafy.every(([,c])=>Math.abs(c-1.02)>.01) && rest.bare.every(([,c])=>c>0));
  assert.equal(new Set([...rest.leafy,...rest.bare].map(r=>r[0])).size,40);
  for (const [x,c] of [...rest.leafy,...rest.bare]) assert.ok(Math.abs(codes[x%4]-c)<1e-5,'a row keeps its own season');
  const [,winter]=run(0);
  assert.deepEqual([winter.leafy.length,winter.bare.length],[10,30]);
  assert.equal(run(1)[1].leafy.length,40);
  lod.dispose();
});

test('which individual stands at a place hangs on the place alone, not on what came before, and the atlas holds them all',async()=>{
  const {GROWN,roster}=await import('./kinds.js');
  const list=roster('high'),forms=GROWN.map(name=>({name,group:'tree',models:list.map((o,i)=>o.form===name?i:-1).filter(i=>i>=0)}));
  const asked=forms.flatMap((form,k)=>Array.from({length:40},(_,i)=>[form,i*13.7+k,i*i*3.1-k]));
  const visit=order=>{
    const lod={layers:new Map(),owed:[],prototypes:{impostor:{atlas:{used:7}}}},ask=VegetationLod.prototype.modelFor,seen=new Map();
    for (const [form,x,z] of order) seen.set(`${form.name} ${x} ${z}`,ask.call(lod,form,x,z));
    assert.ok(new Set(lod.layers.values()).size===lod.layers.size && lod.layers.size<=list.length);
    return seen;
  };
  const a=visit(asked),b=visit([...asked].reverse());
  for (const [k,m] of a) assert.equal(b.get(k),m);
  for (const f of forms) assert.ok(new Set(asked.filter(q=>q[0]===f).map(([,x,z])=>a.get(`${f.name} ${x} ${z}`))).size===f.models.length,f.name);
});
