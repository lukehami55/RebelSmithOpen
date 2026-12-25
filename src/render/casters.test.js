import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Casters} from './casters.js';

/** three's own walk, as far as who is met. */
function walk(o,camera,met,late) {
  if (o.visible===false) return met;
  if (o.layers.test(camera.layers) && (o.isMesh || o.isLine || o.isPoints) && o.castShadow) {met.push(o.name);late?.(o);}
  for (const c of o.children) walk(c,camera,met,late);
  return met;
}
function scene() {
  let seed=3,n=0;const rnd=k=>(seed=seed*16807%2147483647)%k,g=new THREE.BufferGeometry(),m=new THREE.MeshBasicMaterial();
  const make=depth=>{
    const o=[()=>new THREE.Group(),()=>new THREE.Mesh(g,m),()=>new THREE.InstancedMesh(g,m,4),()=>new THREE.Line(g,m)][rnd(4)]();
    o.name='o'+n++;o.visible=rnd(5)>0;o.castShadow=rnd(3)===0;if (rnd(9)===0) o.layers.mask=0;
    if (depth) for (let i=rnd(7);i--;) o.add(make(depth-1));
    return o;
  };
  const s=new THREE.Scene();s.name='scene';for (let i=0;i<40;i++) s.add(make(3));
  return s;
}

test('every map meets the same casters in the same order as in a walk over the whole scene',()=>{
  const s=scene(),camera=new THREE.PerspectiveCamera(),c=new Casters(),all=walk(s,camera,[]);
  assert.ok(all.length>40);
  const flat=c.of(s,camera,s.children[0]);
  for (let map=0;map<3;map++) assert.deepEqual(walk(flat,camera,[]),all);
  c.done();
  s.children[3].visible=false;s.children[5].add(Object.assign(new THREE.Mesh(),{name:'new',castShadow:true}));
  assert.deepEqual(walk(c.of(s,camera,null),camera,[]),walk(s,camera,[]));
  s.visible=false;assert.deepEqual(walk(c.of(s,camera,null),camera,[]),[]);
});

test('a pool with nothing in it is passed over unless it fills itself for each map; one let through late is met',()=>{
  const s=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),c=new Casters(),pool=(name,o={})=>Object.assign(new THREE.InstancedMesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial(),4),{name,castShadow:true,count:0,...o});
  s.add(pool('empty'),pool('fills',{onBeforeShadow() {this.count=2;}}),pool('full',{count:3}));
  const late=pool('late',{count:1}),flat=c.of(s,camera,null);
  c.add(late);
  assert.deepEqual(walk(flat,camera,[]),['fills','full'],'not before the list is made: the walk will find it');
  c.add(late);c.add(late);
  assert.deepEqual(walk(flat,camera,[]),['fills','full','late']);
});
