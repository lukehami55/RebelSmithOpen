import test from 'node:test';
import assert from 'node:assert/strict';
import {STRIDE} from '../core/packets.js';
import {cells,Instancer,withDissolve} from './instancer.js';

test('growth releases every old part and its geometry, keeping prototype buffers intact',async()=>{
  const T=await import('three'),scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const geometry=new T.BoxGeometry(),slope=new T.BoxGeometry().rotateY(.3),material=new T.MeshBasicMaterial();
  const ins=new Instancer(scene,{part:{parts:[{geometry,material},{geometry:slope,material}]}});
  const add=n=>{
    const data=new Float32Array(n*STRIDE);
    for (let i=0;i<n;i++) data.set([0,0,-3,0,1,1,1,0,1,1,1,0],i*STRIDE);
    ins.add('tile',[{kind:'part',data,count:n}]);
    ins.update(camera);
    return ins.kinds.get('part');
  };
  const pool=add(1),disposed=new Set();
  for (const m of pool.meshes) for (const obj of [m,m.geometry]) obj.addEventListener('dispose',()=>disposed.add(obj));
  geometry.addEventListener('dispose',()=>assert.fail('prototype disposed'));
  const grown=add(pool.capacity+1);
  assert.equal(disposed.size,4);
  assert.deepEqual(scene.children,grown.meshes);
  const [flat,rotated]=grown.meshes.map(m=>m.geometry.attributes.normal);
  assert.equal(flat.itemSize,4);
  assert.equal(flat.normalized,true);
  assert.ok(flat.array instanceof Int8Array);
  assert.equal(geometry.attributes.normal.itemSize,3);
  for (let i=0;i<flat.count;i++) for (const component of ['getX','getY','getZ'])
    assert.equal(flat[component](i),geometry.attributes.normal[component](i));
  assert.deepEqual(rotated.array,slope.attributes.normal.array);
  ins.remove('tile');ins.update(camera);
  assert.ok(grown.meshes.every(m=>!m.visible));
  assert.ok(add(1).meshes.every(m=>m.visible && m.count===1));
});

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

test('instances that cast no shadow come and go without a redraw of the shadow maps',async()=>{
  const T=await import('three'),geometry=new T.BoxGeometry(),material=new T.MeshBasicMaterial(),cam=new T.PerspectiveCamera();
  const ins=new Instancer(new T.Scene(),{wire:{geometry,material,wire:true,castShadow:false},pole:{geometry,material,castShadow:true}});
  const data=new Float32Array([0,0,-3,0,1,1,1,0,1,1,1,0]),settle=()=>{for (let i=0;i<3;i++) ins.update(cam);return Boolean(ins.changed);};
  ins.add('a',[{kind:'wire',data,count:1}]);assert.equal(settle(),false);
  ins.remove('a');assert.equal(settle(),false);
  ins.add('b',[{kind:'pole',data,count:1}]);assert.equal(settle(),true);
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

test('a pool none of whose pieces reach a shadow map is not drawn into it',async()=>{
  const T=await import('three'),{setCascades}=await import('./cascades.js'),geometry=new T.BoxGeometry(),material=new T.MeshBasicMaterial(),eye=new T.PerspectiveCamera(),scene=new T.Scene();
  const ins=new Instancer(scene,{here:{geometry,material,castShadow:true},there:{geometry,material,castShadow:true},wire:{geometry,material,castShadow:true,wire:true}});
  const at=x=>new Float32Array([x,0,0,0,1,1,1,0,1,1,1,0]);
  ins.add('a',[{kind:'here',data:at(3),count:1},{kind:'there',data:at(90),count:1},{kind:'wire',data:at(90),count:1}]);
  for (let k=0;k<4;k++) ins.update(eye);
  const maps=[40,150].map(half=>({half,x:0,y:0,w:0,behind:80,light:{shadow:{camera:new T.OrthographicCamera()}}}));
  setCascades(maps,{x:1,y:0,z:0},{x:0,y:0,z:1},{x:0,y:1,z:0});
  const into=(kind,k)=>{const mesh=ins.kinds.get(kind).meshes[0],was=mesh.count,cam=maps[k]?.light.shadow.camera ?? {};mesh.onBeforeShadow(null,mesh,eye,cam);const n=mesh.count;mesh.onAfterShadow(null,mesh,eye,cam);assert.equal(mesh.count,was);return n;};
  assert.deepEqual([into('here',0),into('there',0),into('here',1),into('there',1),into('there',2)],[1,0,1,1,1]);
  assert.equal(into('wire',0),0);
  maps[0].x=45;assert.equal(into('there',0),0);
  maps[0].x=55;assert.equal(into('there',0),1,'as soon as it could reach in');
  setCascades([],null,null);
});
