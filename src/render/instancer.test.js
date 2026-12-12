import test from 'node:test';
import assert from 'node:assert/strict';
import {STRIDE} from '../core/packets.js';
import {cells,Instancer,withDissolve} from './instancer.js';

test('skip dissolved cells, preserving shadows, mixed parts and rapid close approaches',async()=>{
  const T=await import('three'),scene=new T.Scene(),geometry=new T.BoxGeometry(1,1,1);
  const faded={geometry,material:withDissolve(new T.MeshBasicMaterial(),50),castShadow:true};
  const ins=new Instancer(scene,{short:{...faded,range:50},mixed:{parts:[faded,{geometry,material:new T.MeshBasicMaterial()}],range:50}});
  const row=new Float32Array([0,0,-70,0,1,1,1,0,.5,.5,.5,0]);
  ins.add('a',['short','mixed'].map(kind=>({kind,data:row,count:1})));
  const cam=new T.PerspectiveCamera(70,1,.1,200);
  // The upload budget guarantees one kind per frame even under CPU load.
  for (let i=0;i<2;i++) ins.update(cam);
  assert.equal(ins.dirty.size,0);
  const mesh=ins.kinds.get('short').meshes[0];
  assert.equal(mesh.count,0);
  assert.equal(ins.kinds.get('mixed').seen.count,1);
  mesh.onBeforeShadow(null,scene,cam,new T.OrthographicCamera());
  assert.equal(mesh.count,1);
  mesh.onAfterShadow();
  assert.equal(mesh.count,0);
  cam.position.z=-20.1;
  ins.update(cam);
  assert.equal(mesh.count,1);
});

test('cells share memory with their packet, so hiding a row in either hides it in both',()=>{
  const data=new Float32Array(6*STRIDE);
  [[10,10],[200,10],[12,14],[130,130],[205,9],[11,80]].forEach(([x,z],k)=>{data[k*STRIDE]=x;data[k*STRIDE+2]=z;data[k*STRIDE+4]=1;data[k*STRIDE+7]=k;});
  const packet={kind:'boat.canoe',count:6,data},parts=cells(packet);
  assert.equal(parts.reduce((s,p)=>s+p.count,0),6);
  for (const p of parts) for (let k=0;k<p.count;k++) {
    assert.equal(Math.floor(p.data[k*STRIDE]/64),Math.floor(p.data[0]/64));
    assert.equal(Math.floor(p.data[k*STRIDE+2]/64),Math.floor(p.data[2]/64));
  }
  assert.deepEqual([...Array(6).keys()].map(k=>data[k*STRIDE+7]).sort(),[0,1,2,3,4,5]);
  for (let k=0;k<6;k++) data[k*STRIDE+4]=0;
  for (const p of parts) for (let k=0;k<p.count;k++) assert.equal(p.data[k*STRIDE+4],0);
});

test('the picture draws only the cells in view; shadow maps and other eyes draw the whole pool',async ()=>{
  const THREE=await import('three');
  const {Instancer}=await import('./instancer.js');
  const scene=new THREE.Scene(),geometry=new THREE.BoxGeometry(1,1,1);
  const ins=new Instancer(scene,{box:{geometry,material:new THREE.MeshBasicMaterial(),range:300,castShadow:true}});
  // Four cells of 64 m: two ahead of the eye (-z), two behind it, three posts each.
  const rows=[];
  for (const z of [-100,-40,40,100]) for (let k=0;k<3;k++) rows.push([k*3+1,0,z+k,0,1,1,1,0,.5,.5,.5,0]);
  const data=new Float32Array(rows.length*STRIDE);rows.forEach((r,i)=>data.set(r,i*STRIDE));
  ins.add('t',[{kind:'box',count:rows.length,data}]);
  const camera=new THREE.PerspectiveCamera(60,16/9,.5,2000);camera.position.set(0,2,0);camera.lookAt(0,2,-1);
  for (let i=0;i<4;i++) ins.update(camera);
  const pool=ins.kinds.get('box'),mesh=pool.meshes[0];
  assert.equal(pool.count,12);
  assert.equal(mesh.count,6,'the two cells ahead');
  const seen=[];for (let i=0;i<mesh.count;i++) seen.push(mesh.instanceMatrix.array[i*16+14]);
  assert.ok(seen.every(z=>z<0),'only what is ahead');
  // A shadow map: the whole pool for the pass, the cells in view after it.
  mesh.onBeforeShadow(null,scene,camera,new THREE.OrthographicCamera());
  assert.equal(mesh.count,12);assert.equal(mesh.instanceMatrix,pool.matrix);
  mesh.onAfterShadow(null,scene,camera,new THREE.OrthographicCamera());
  assert.equal(mesh.count,6);assert.equal(mesh.instanceMatrix,pool.seen.matrix);
  // The main eye as chosen draws the cells; another eye, or the main one moved since, the whole pool.
  mesh.onBeforeRender(null,scene,camera);assert.equal(mesh.count,6);mesh.onAfterRender();
  mesh.onBeforeRender(null,scene,camera.clone());assert.equal(mesh.count,12);mesh.onAfterRender();assert.equal(mesh.count,6);
  camera.rotation.y+=Math.PI;camera.updateMatrixWorld();
  mesh.onBeforeRender(null,scene,camera);assert.equal(mesh.count,12);mesh.onAfterRender();
  // Turned about, the other two cells.
  ins.update(camera);
  assert.equal(mesh.count,6);
  for (let i=0;i<mesh.count;i++) assert.ok(mesh.instanceMatrix.array[i*16+14]>0);
});
