import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createVeil,veiled,veils} from './veil.js';
import {readFileSync} from 'node:fs';
import {env} from './environment.js';
import {LEAF_MARK} from './leaf-mark.js';
import {TIERS} from '../gen/vegetation/prototypes.js';

const N8AO=readFileSync(new URL('../../node_modules/n8ao/dist/N8AO.js',import.meta.url),'utf8');
const cloud=n=>{const m=new THREE.Mesh(new THREE.InstancedBufferGeometry(),new THREE.MeshBasicMaterial());m.geometry.instanceCount=n;new THREE.Scene().add(m);return m;};

test('only smoke and fire are drawn again for the ambient occlusion, and only when there is some',()=>{
  const uniforms=Object.fromEntries(['transparencyDWFalse','transparencyDWTrue','transparencyDWTrueDepth','transparencyAware','fog','fogExp','fogNear','fogFar'].map(k=>[k,{value:null}])),passes=[];
  const ao={autoDetectTransparency:true,configuration:{transparencyAware:true},width:640,height:360,depthTexture:{},effectCompositerQuad:{material:{uniforms,fragmentShader:N8AO}},render() {passes.push(uniforms.transparencyAware.value);}};
  const drawn=[],renderer={autoClear:false,target:'frame',getClearAlpha:()=>1,getRenderTarget() {return this.target;},setRenderTarget(t) {this.target=t;},getClearColor(c) {return c;},setClearColor() {},clear() {},render(m) {drawn.push(m);}};
  createVeil(ao,new THREE.PerspectiveCamera());
  assert.equal(ao.autoDetectTransparency || ao.configuration.transparencyAware,false,'the scene is not gone through a second time');
  const smoke=cloud(4),flames=cloud(3);
  veils.add(smoke).add(flames);
  ao.render(renderer);
  assert.ok(!veiled() && !drawn.length,'an exhaust is not worth it');
  smoke.geometry.instanceCount=200;smoke.userData.calm=190;
  assert.ok(!veiled(),'nor is the spray of a fall');
  smoke.userData.calm=0;
  ao.render(renderer);
  assert.deepEqual(drawn.slice(1),[smoke,flames]);
  assert.deepEqual([uniforms.transparencyDWFalse.value.image.width,renderer.target],[320,'frame']);
  smoke.visible=false;drawn.length=0;
  ao.render(renderer);
  assert.equal(drawn.length,0);
  assert.deepEqual(passes,[false,true,false]);
  uniforms.fogExp.value=true;uniforms.fogFar.value=1e9; // (as the pass does before every frame)
  assert.deepEqual([uniforms.fogExp.value,uniforms.fogFar.value],[true,1e9],'dry, walls and cars keep it as far as the haze lets one see');
  const was=env.uWet.value;
  try {
    env.uWet.value=1;
    assert.ok(uniforms.fog.value && !uniforms.fogExp.value,'in the wet it goes by its own reach');
    assert.ok(uniforms.fogFar.value<=TIERS.high.tree.impostor[0],'and is gone where far pictures begin');
  } finally {env.uWet.value=was;}
  assert.equal(uniforms.fogFar.value,1e9);
  veils.clear();
});

test('the ambient occlusion spares what is marked as leaf, and hands on no alpha over one',()=>{
  const material={uniforms:Object.fromEntries(['fog','fogExp','fogNear','fogFar'].map(k=>[k,{value:null}])),fragmentShader:N8AO};
  createVeil({configuration:{},effectCompositerQuad:{material},render() {}},new THREE.PerspectiveCamera());
  assert.match(material.fragmentShader,/ofLeaf=clamp\(sceneTexel\.a-1\.,0\.,1\.\);sceneTexel\.a=min\(sceneTexel\.a,1\.\)/);
  assert.match(material.fragmentShader,/max\(fogFactor,ofLeaf\)/);
  assert.match(LEAF_MARK,/leafWet<=.*gl_FragColor\.a=2\./s);
  assert.throws(()=>createVeil({configuration:{},effectCompositerQuad:{material:{uniforms:{},fragmentShader:'void main() {}'}}},null),/another shader/);
});

test('before play it is drawn once with a puff of each kind, though there is none, and all is as it was',()=>{
  const drawn=[],renderer={autoClear:false,getClearAlpha:()=>1,getRenderTarget:()=>null,setRenderTarget() {},getClearColor(c) {return c;},setClearColor() {},clear() {},render(o) {drawn.push([o,o.visible,o.geometry.instanceCount]);}};
  const uniforms=Object.fromEntries(['transparencyDWFalse','transparencyDWTrue','transparencyDWTrueDepth','transparencyAware','fog','fogExp','fogNear','fogFar'].map(k=>[k,{value:null}])),passes=[];
  const ao={configuration:{},width:640,height:360,depthTexture:{},effectCompositerQuad:{material:{uniforms,fragmentShader:N8AO}},render() {passes.push(uniforms.transparencyAware.value);}},veil=createVeil(ao,new THREE.PerspectiveCamera());
  const smoke=cloud(0),flames=cloud(0);smoke.visible=false;
  veils.add(smoke).add(flames);
  try {
    veil.ahead=true;ao.render(renderer);
    assert.deepEqual(drawn.slice(1),[[smoke,true,1],[flames,true,1]]);
    assert.deepEqual([smoke.visible,smoke.geometry.instanceCount,flames.geometry.instanceCount,uniforms.transparencyDWFalse.value],[false,0,0,null]);
    veil.ahead=false;ao.render(renderer);
    assert.equal(drawn.length,3);assert.deepEqual(passes,[false,false]);
  } finally {veils.clear();}
});
