import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {leanDraws} from './lean-draws.js';

/** three's part and the card's, as far as they are asked. */
function stage() {
  const log=[],props=new WeakMap(),program={getUniforms:()=>({setValue:(gl,name)=>log.push(['matrix',name])})},own=new Map();
  let bound=null,three=null;
  const gl={TRIANGLES:4,UNSIGNED_INT:5125,UNSIGNED_SHORT:5123,VERTEX_ARRAY_BINDING:1,getParameter:()=>bound,bindVertexArray(v) {bound=v;},
    drawElements:(m,n,t,at)=>log.push(['draw',bound,n,at]),drawElementsInstanced:(m,n,t,at,k)=>log.push(['copies',bound,n,at,k])};
  const renderer={getContext:()=>gl,info:{render:{frame:1},update() {}},state:{setMaterial:m=>log.push(['side',m.side])},properties:{get(o) {if (!props.has(o)) props.set(o,{});return props.get(o);}},
    renderBufferDirect(c,s,g,m,o) {
      assert.equal(bound,three,'three finds its own arrays bound');
      renderer.properties.get(m).currentProgram=program;
      const k=o.isInstancedMesh?o:g;
      if (!own.has(k)) own.set(k,`arrays ${own.size+1}`);
      bound=three=own.get(k);
      log.push(['three',o.name]);
    }};
  const lean=leanDraws(renderer),eye={},scene={};
  return {renderer,lean,log,eye,ask(o,{camera=eye,m=o.material,group=null}={}) {o.updateMatrixWorld();renderer.renderBufferDirect(camera,scene,o.geometry,m,o,group);return log.splice(0).map(l=>l.join(' '));},frame() {renderer.info.render.frame++;}};
}
const geometry=()=>new THREE.BoxGeometry(),named=(name,o)=>{o.name=name;return o;};

test('no copies, no work',()=>{
  const s=stage(),m=new THREE.MeshBasicMaterial(),pool=named('pool',new THREE.InstancedMesh(geometry(),m,4)),many=named('many',new THREE.Mesh(new THREE.InstancedBufferGeometry().copy(geometry()),m));
  pool.count=0;assert.deepEqual(s.ask(pool),[]);
  pool.count=2;assert.deepEqual(s.ask(pool),['three pool']);
  many.geometry.instanceCount=0;assert.deepEqual(s.ask(many),[]);
  many.geometry.instanceCount=3;assert.deepEqual(s.ask(many),['three many']);
});

test('what follows its like is drawn from the arrays three made for it, with its own matrices where it stands elsewhere',()=>{
  const s=stage(),m=new THREE.MeshBasicMaterial(),a=named('a',new THREE.Mesh(geometry(),m)),b=named('b',new THREE.Mesh(geometry(),m)),c=named('c',new THREE.Mesh(geometry(),new THREE.MeshBasicMaterial()));
  assert.deepEqual(s.ask(a),['three a']);assert.deepEqual(s.ask(b),['three b']);
  s.frame();
  assert.deepEqual(s.ask(a),['three a'],'a new view: the first of a material by three');
  assert.deepEqual(s.ask(b),['draw arrays 2 36 0']);
  b.position.x=3;
  assert.deepEqual(s.ask(b),['matrix modelViewMatrix','matrix normalMatrix','matrix modelMatrix','draw arrays 2 36 0']);
  assert.deepEqual(s.ask(b,{group:{start:6,count:12}}),['draw arrays 2 12 12']);
  assert.deepEqual(s.ask(c),['three c'],'and three has its own arrays back');
  assert.deepEqual(s.ask(b),['three b']);
  assert.deepEqual(s.ask(a,{camera:{}}),['three a'],'another eye');
  b.scale.x=-1;
  assert.deepEqual(s.ask(b),['three b'],'inside out');
});

test('one depth material, turned to each caster in its turn',()=>{
  const s=stage(),m=new THREE.MeshDepthMaterial(),a=named('a',new THREE.Mesh(geometry(),m)),b=named('b',new THREE.Mesh(geometry(),m));
  s.ask(a);s.ask(b);
  m.side=THREE.BackSide;assert.deepEqual(s.ask(a),['side 1','draw arrays 1 36 0']);
  assert.deepEqual(s.ask(b),['draw arrays 2 36 0']);
  m.side=THREE.FrontSide;assert.deepEqual(s.ask(b),['side 0','draw arrays 2 36 0']);
});

test('new buffers, an edited index, another look of a pool: three first',()=>{
  const s=stage(),m=new THREE.MeshBasicMaterial(),pool=named('pool',new THREE.InstancedMesh(geometry(),m,4)),lead=named('lead',new THREE.InstancedMesh(geometry(),m,1));
  s.ask(lead);s.ask(pool);
  assert.deepEqual(s.ask(pool),['copies arrays 2 36 0 4']);
  pool.geometry.index.needsUpdate=true;
  assert.deepEqual(s.ask(pool),['three pool']);
  pool.instanceMatrix=pool.instanceMatrix.clone();
  assert.deepEqual(s.ask(pool),['three pool']);
  assert.deepEqual(s.ask(pool),['copies arrays 2 36 0 4']);
  pool.geometry.setAttribute('position',pool.geometry.attributes.position.clone());
  assert.deepEqual(s.ask(pool),['three pool']);
  pool.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(12),3);
  assert.deepEqual(s.ask(pool),['three pool']);
  m.needsUpdate=true;
  assert.deepEqual(s.ask(pool),['three pool']);
});

test('switched off, three does all of it',()=>{
  const s=stage(),m=new THREE.MeshBasicMaterial(),a=named('a',new THREE.InstancedMesh(geometry(),m,1));
  s.ask(a);s.ask(a);s.lean.on=false;a.count=0;
  assert.deepEqual(s.ask(a),['three a']);
});
