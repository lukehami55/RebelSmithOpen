import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {WebGLShadowMap} from 'three/src/renderers/webgl/WebGLShadowMap.js';
import {cascadesNow,innermost,perCascade,setCascades,skipEmpty} from './cascades.js';
import {Instancer} from './instancer.js';

const maps=[38,150,520].map(half=>({half,x:100,y:0,w:0,light:{shadow:{camera:{}}}}));
test('the innermost map that reaches a thing',()=>{
  assert.equal(innermost(0,0,0,1),0,'before there are maps everything is in all');
  setCascades(maps,{x:1,y:0,z:0},{x:0,y:0,z:1});
  assert.equal(innermost(100,0,0,1),0);
  assert.equal(innermost(140,0,0,3),0);
  assert.equal(innermost(142,0,0,3),1);
  assert.equal(innermost(100,0,-400,3),2);
  assert.equal(innermost(900,0,0,3),3);
  maps[0].x=NaN;
  assert.equal(innermost(900,0,0,3),0,'a map that is not placed yet reaches everything');
  maps[0].x=100;
});
test('each map is given its own share of the instances',()=>{
  const mesh={count:50};
  const s={counts:[4,20,45],at:cascadesNow(),room:20};
  perCascade(mesh,()=>s);
  for (const [k,n] of [[0,4],[1,20],[2,45]]) {
    mesh.onBeforeShadow(null,mesh,null,maps[k].light.shadow.camera);
    assert.equal(mesh.count,n);
    mesh.onAfterShadow();
    assert.equal(mesh.count,50);
  }
  mesh.onBeforeShadow(null,mesh,null,{});
  assert.equal(mesh.count,50);
  maps[1].x+=30;
  mesh.onBeforeShadow(null,mesh,null,maps[1].light.shadow.camera);
  assert.equal(mesh.count,50,'a map that has moved on is given them all');
  mesh.onBeforeShadow(null,mesh,null,maps[0].light.shadow.camera);
  assert.equal(mesh.count,4);
  mesh.onAfterShadow();
  for (const [w,n] of [[19,4],[-19,4],[-21,50]]) {
    maps[0].w+=w;
    mesh.onBeforeShadow(null,mesh,null,maps[0].light.shadow.camera);
    assert.equal(mesh.count,n,'in depth, '+w);
    mesh.onAfterShadow();maps[0].w-=w;
  }
});
test('lists with nothing for a map are left out of it, and the maps hold what they held',()=>{
  const lights=[38,150,520].map(half=>{const light=new THREE.DirectionalLight();Object.assign(light.shadow.camera,{left:-half,right:half,top:half,bottom:-half,far:900});light.position.set(0,400,0);light.updateMatrixWorld();return light;});
  setCascades(lights.map((light,k)=>({light,half:[38,150,520][k],x:0,y:0,w:0,behind:400})),{x:1,y:0,z:0},{x:0,y:0,z:-1},{x:0,y:1,z:0});
  const scene=new THREE.Scene(),geometry=new THREE.BoxGeometry(),material=new THREE.MeshBasicMaterial(),meshes=[];
  const list=(name,sorting,inMap)=>{
    const mesh=new THREE.InstancedMesh(geometry,material,60);
    Object.assign(mesh,{name,count:50,castShadow:true,frustumCulled:false});
    perCascade(mesh,()=>sorting && {at:cascadesNow(),room:20,...sorting},inMap);skipEmpty(mesh);
    scene.add(mesh);meshes.push(mesh);
  };
  list('sorted',{counts:[4,20,45]});list('second on',{counts:[0,7,50]});list('nowhere',{counts:[0,0,0]});list('unsorted',null);
  list('only the middle',{counts:[1,1,1]},k=>k===1);
  // The instancer's own hook hands the mesh its whole pool for the maps, and takes it back after.
  const pools=new Instancer(scene,{here:{geometry:new THREE.BoxGeometry(),material,castShadow:true},there:{geometry:new THREE.BoxGeometry(),material,castShadow:true}});
  const at=x=>new Float32Array([x,0,0,0,1,1,1,0,1,1,1,0]),camera=new THREE.PerspectiveCamera();
  pools.add('a',[{kind:'here',data:at(3),count:1},{kind:'there',data:at(90),count:1}]);
  for (let k=0;k<4;k++) pools.update(camera);
  for (const {meshes:[mesh]} of pools.kinds.values()) meshes.push(mesh);
  const counts=meshes.map(mesh=>mesh.count);
  let drawn=[];
  const nothing=()=>{},buffers={color:{setClear:nothing},depth:{getReversed:()=>false,setTest:nothing}};
  const renderer={getRenderTarget:()=>null,getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,setRenderTarget:nothing,clear:nothing,localClippingEnabled:false,
    state:{setBlending:nothing,setScissorTest:nothing,viewport:nothing,buffers},
    renderBufferDirect(camera,_,g,m,object) {drawn.push([lights.findIndex(l=>l.shadow.camera===camera),object.name || object.uuid,object.count,object.instanceMatrix.array]);}};
  const maps=new WebGLShadowMap(renderer,{update:o=>o.geometry},{maxTextureSize:4096});
  maps.enabled=true;
  const render=()=>{drawn=[];maps.render(lights,scene,camera);return drawn;};
  const now=render();
  for (const mesh of meshes) mesh.frustumCulled=false;
  const before=render();
  assert.deepEqual([before.length,now.length],[21,14]);
  assert.deepEqual(now,before.filter(d=>d[2]>0));
  assert.deepEqual(meshes.map(mesh=>mesh.count),counts);
  for (const mesh of meshes) assert.ok(mesh.intersectsFrustum(new THREE.Frustum()),'the picture and the mirror ask for it as ever');
  setCascades([],null,null);
});
