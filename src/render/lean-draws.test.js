import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {leanDraws} from './lean-draws.js';
import {byKin,kin} from './kin.js';

/** three's part and the card's, as far as they are asked. */
function stage() {
  const log=[],props=new WeakMap(),map={range:{cache:[],setValue:(gl,v)=>log.push(['own',v])},skin:{cache:[5]}},program={getUniforms:()=>({map,setValue:(gl,name)=>log.push(['matrix',name])})},own=new Map();
  let bound=null,three=null;
  const gl={TRIANGLES:4,TEXTURE0:100,TEXTURE_2D:9,UNSIGNED_INT:5125,UNSIGNED_SHORT:5123,VERTEX_ARRAY_BINDING:1,getParameter:()=>bound,bindVertexArray(v) {bound=v;},
    drawElements:(m,n,t,at)=>log.push(['draw',bound,n,at]),drawElementsInstanced:(m,n,t,at,k)=>log.push(['copies',bound,n,at,k])};
  const renderer={getContext:()=>gl,info:{render:{frame:1},update() {}},state:{setMaterial:m=>log.push(['side',m.side]),bindTexture:(type,t,unit)=>log.push(['picture',t,unit])},properties:{get(o) {if (!props.has(o)) props.set(o,{});return props.get(o);}},
    renderBufferDirect(c,s,g,m,o) {
      assert.equal(bound,three,'three finds its own arrays bound');
      Object.assign(renderer.properties.get(m),{currentProgram:program,__version:m.version});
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

test('of a family three sets one; each other is given what is its own, and three finds its own again',()=>{
  const s=stage(),family={},t=k=>{const x=new THREE.Texture();Object.assign(s.renderer.properties.get(x),{__webglTexture:'skin '+k,__version:x.version});return x;};
  const [a,b,c]=['a','b','c'].map((n,k)=>named(n,new THREE.InstancedMesh(geometry(),kin(new THREE.MeshBasicMaterial(),family,{range:{value:k},skin:{value:t(n)}}),1)));
  assert.deepEqual([s.ask(a),s.ask(b),s.ask(c)],[['three a'],['three b'],['three c']],'none is known yet');
  s.frame();
  assert.deepEqual(s.ask(a),['three a']);
  assert.deepEqual(s.ask(b),['own 1','picture skin b 105','copies arrays 2 36 0 1']);
  assert.deepEqual(s.ask(b),['copies arrays 2 36 0 1'],'put on once');
  assert.deepEqual(s.ask(a),['own 0','picture skin a 105','copies arrays 1 36 0 1']);
  s.ask(c);
  a.receiveShadow=true;
  assert.deepEqual(s.ask(a),['own 0','picture skin a 105','three a'],'three takes the program to be as it left it');
  b.receiveShadow=true;b.material.needsUpdate=true;
  assert.deepEqual(s.ask(b),['three b'],'changed since');
  c.receiveShadow=true;c.material.kin.own.skin.value.needsUpdate=true;
  assert.deepEqual(s.ask(c),['own 1','picture skin b 105','three c'].slice(2),'a picture not on the card');
});

test('a family is drawn together, where its first would be',()=>{
  const family={},item=(material,z,renderOrder=0)=>({groupOrder:0,renderOrder,material,materialVariant:0,z,id:z});
  const a=kin(new THREE.Material(),family,{}),x=new THREE.Material(),b=kin(new THREE.Material(),family,{}),y=new THREE.Material();
  assert.deepEqual([item(y,1),item(b,2),item(x,3),item(a,4),item(b,1),item(y,9,-1)].sort(byKin).map(i=>[i.material,i.z]),[[y,9],[a,4],[b,1],[b,2],[x,3],[y,1]]);
});

test('switched off, three does all of it',()=>{
  const s=stage(),m=new THREE.MeshBasicMaterial(),a=named('a',new THREE.InstancedMesh(geometry(),m,1));
  s.ask(a);s.ask(a);s.lean.on=false;a.count=0;
  assert.deepEqual(s.ask(a),['three a']);
});
