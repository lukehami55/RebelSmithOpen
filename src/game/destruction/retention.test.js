import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3,PerspectiveCamera,DirectionalLight,Scene} from 'three';
import {createRetention} from './retention.js';

function setup(t,vertices=12000001) {
  let now=0;
  t.mock.method(performance,'now',()=>now);
  const wreck={vertices},camera=new PerspectiveCamera(60,1,.1,4000),target=new Scene(),removed=[];
  const {keepFew,afterDraw}=createRetention(wreck,{eye:camera.position});
  function add(key,z=800,extra={}) {
    const centre=new Vector3(0,0,z),boundingBox=new Box3().setFromCenterAndSize(centre,new Vector3(20,20,20));
    const handle={centre,done:true,baked:true,meshes:[{parent:{visible:true},geometry:{boundingBox}}],
      remove() {removed.push(key);wreck.vertices-=100000;},...extra};
    keepFew(key,handle);
    return handle;
  }
  function draw(count=1,secondary=false) {
    camera.updateMatrixWorld();
    for (let i=0;i<count;i++) {now+=100;afterDraw({target,camera,secondary});}
  }
  return {add,draw,removed,target,camera};
}

test('one oldest eligible fall per picture, stopping at the vertex limit',t=>{
  const {add,draw,removed}=setup(t,12200000);
  add('visible',-800);
  add('first');add('second');add('third');
  draw(15);
  assert.deepEqual(removed,[]);
  draw();
  assert.deepEqual(removed,['first']);
  draw(30);
  assert.deepEqual(removed,['first','second']);
});

test('no pressure below the limit, even with more than twelve visible tiles',t=>{
  const {add,draw,removed}=setup(t,11999999);
  for (let i=0;i<14;i++) add(i);
  draw(30);
  assert.deepEqual(removed,[]);
});

test('keep airborne, unbaked, near, in view, incomplete and partly near falls',t=>{
  const {add,draw,removed}=setup(t,15000000);
  add('air',800,{done:false});
  add('baking',800,{baked:false});
  add('near',490);
  add('front',-900);
  add('no bounds').meshes[0].geometry.boundingBox=null;
  add('margin',560);
  add('spanning').meshes.push(add('close',500).meshes[0]);
  add('far');
  draw(30);
  assert.deepEqual(removed,['far']);
});

test('a secondary view, a fast turn or a shadow camera restarts the grace period',t=>{
  const {add,draw,removed,target,camera}=setup(t);
  add('behind');
  draw(15);draw(2,true);draw(15);
  camera.rotation.y=Math.PI;draw();camera.rotation.y=0;draw(15);
  const light=new DirectionalLight();
  light.castShadow=true;
  light.shadow.map={};
  const eye=light.shadow.camera;
  eye.position.z=900;eye.updateMatrixWorld();
  target.add(light);draw(20);
  target.remove(light);draw(15);
  assert.deepEqual(removed,[]);
  draw();
  assert.deepEqual(removed,['behind']);
});

test('hidden tiles still release distant landed falls under the old thresholds',t=>{
  const {add,draw,removed}=setup(t,1500000);
  for (const h of [add('near',259),add('moving',800,{done:false}),add('a',300,{baked:false}),add('b')]) h.meshes[0].parent.visible=false;
  draw();
  assert.deepEqual(removed,['a']);
  draw();
  assert.deepEqual(removed,['a','b']);
});
