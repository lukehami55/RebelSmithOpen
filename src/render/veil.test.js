import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createVeil,veiled,veils} from './veil.js';

const cloud=n=>{const m=new THREE.Mesh(new THREE.InstancedBufferGeometry(),new THREE.MeshBasicMaterial());m.geometry.instanceCount=n;new THREE.Scene().add(m);return m;};

test('only smoke and fire are drawn again for the ambient occlusion, and only when there is some',()=>{
  const uniforms=Object.fromEntries(['transparencyDWFalse','transparencyDWTrue','transparencyDWTrueDepth','transparencyAware'].map(k=>[k,{value:null}])),passes=[];
  const ao={autoDetectTransparency:true,configuration:{transparencyAware:true},width:640,height:360,depthTexture:{},effectCompositerQuad:{material:{uniforms}},render() {passes.push(uniforms.transparencyAware.value);}};
  const drawn=[],renderer={autoClear:false,target:'frame',getClearAlpha:()=>1,getRenderTarget() {return this.target;},setRenderTarget(t) {this.target=t;},getClearColor(c) {return c;},setClearColor() {},clear() {},render(m) {drawn.push(m);}};
  createVeil(ao,new THREE.PerspectiveCamera());
  assert.equal(ao.autoDetectTransparency || ao.configuration.transparencyAware,false,'the scene is not gone through a second time');
  const smoke=cloud(4),flames=cloud(3);
  veils.add(smoke).add(flames);
  ao.render(renderer);
  assert.ok(!veiled() && !drawn.length,'an exhaust is not worth it');
  smoke.geometry.instanceCount=200;
  ao.render(renderer);
  assert.deepEqual(drawn.slice(1),[smoke,flames]);
  assert.deepEqual([uniforms.transparencyDWFalse.value.image.width,renderer.target],[320,'frame']);
  smoke.visible=false;drawn.length=0;
  ao.render(renderer);
  assert.equal(drawn.length,0);
  assert.deepEqual(passes,[false,true,false]);
  veils.clear();
});
