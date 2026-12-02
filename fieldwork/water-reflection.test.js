import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,PerspectiveCamera,Vector3} from '../vendor/three.module.js';
import {createWaterReflection,mirrorCamera} from './water-reflection.js';

test('the mirror camera projects the same water contact and clips below the water level',()=>{
  const camera=new PerspectiveCamera(58,1.7,.2,670);
  camera.position.set(10,6,8);
  const contact=new Vector3(-3,2,-16);
  camera.lookAt(contact);
  camera.updateMatrixWorld();
  const mirror=new PerspectiveCamera();
  assert.equal(mirrorCamera(camera,mirror,2),true);
  assert.deepEqual(mirror.position.toArray(),[10,-2,8]);
  const reflected=contact.clone().project(mirror);
  assert.ok(Math.abs(reflected.x)<1e-9 && Math.abs(reflected.y)<1e-9);
  assert.ok(contact.clone().setY(2.5).project(mirror).z>-1);
  assert.ok(contact.clone().setY(1.5).project(mirror).z<-1);
  const original=mirror.projectionMatrix.toArray();
  assert.equal(mirrorCamera(camera,mirror,2),true);
  assert.deepEqual(mirror.projectionMatrix.toArray(),original);
});

test('a parked view reuses its reflection and a stressed moving view defers updates',()=>{
  let renders=0, target=null;
  const renderer={shadowMap:{needsUpdate:true},getRenderTarget:()=>target,
    setRenderTarget:value=>{target=value;},render:()=>{renders++;}};
  const sky={position:new Vector3()}, grass={visible:true};
  const uniforms={reflectionMatrix:{value:new Matrix4()},reflectionMap:{},reflectionHeight:{},reflectionStrength:{}};
  const reflection=createWaterReflection(renderer,{},sky,grass,uniforms);
  const camera=new PerspectiveCamera(58,1.7,.2,670);
  camera.position.set(10,6,8);
  camera.lookAt(-3,2,-16);
  const box=[-25,-30,20,12], waterMesh={visible:true,userData:{waterPlanes:[{box,level:2}]}};
  const items=[{bounds:box,group:new Group(),waterMesh}];
  const frame=(now,frameEstimate)=>reflection.update(camera,items,{now,frameEstimate,paused:false,sceneChanged:false});
  frame(100,16);
  frame(5000,18);
  assert.equal(renders,1);
  assert.equal(reflection.stats().active,true);
  camera.position.x+=4;
  frame(5100,80);
  assert.equal(renders,1);
  frame(5800,80);
  assert.equal(renders,2);
  assert.equal(target,null);
  assert.equal(waterMesh.visible,true);
  assert.equal(renderer.shadowMap.needsUpdate,true);
});

test('a visible pond beyond the old shoreline range reflects at drone height',()=>{
  let renders=0, target=null;
  const renderer={shadowMap:{},getRenderTarget:()=>target,
    setRenderTarget:value=>{target=value;},render:()=>{renders++;}};
  const camera=new PerspectiveCamera(59,1.7,.2,960);
  camera.position.set(0,110,0);
  camera.lookAt(0,2,-300);
  const uniforms={reflectionMatrix:{value:new Matrix4()},reflectionMap:{},reflectionHeight:{},reflectionStrength:{}};
  const reflection=createWaterReflection(renderer,{}, {position:new Vector3()}, {visible:true},uniforms);
  const box=[-45,-345,44,-263];
  const items=[{bounds:box,group:new Group(),waterMesh:{visible:true,userData:{waterPlanes:[{box,level:2}]}}}];
  reflection.update(camera,items,{now:100,frameEstimate:16,paused:false,sceneChanged:false});
  assert.equal(renders,1);
  assert.equal(reflection.stats().active,true);
});
