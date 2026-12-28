import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createFleet} from './fleet.js';
import {createSun} from '../../render/sun.js';
import {lays} from '../../render/moving.js';
import {STRIDE} from '../../core/packets.js';

const packet=()=>{const data=new Float32Array(3*STRIDE);[[4,0,-12],[7,0,-12],[90,0,-60]].forEach(([x,y,z],i)=>data.set([x,y,z,0,0,0,0,0,.5,.5,.5,0],i*STRIDE));return {count:3,data};};
/** Where the casters of the fleet stand that move, and those that do not. */
const casters=f=>{
  const out={run:[],stand:[]};
  f.group.traverse(o=>{
    if (!o.isInstancedMesh || !o.castShadow || !o.count) return;
    let moving=false;for (let p=o;p;p=p.parent) if (p.moves) moving=true;
    const a=o.instanceMatrix.array;for (let i=0;i<o.count;i++) if (a[i*16+13]>-1e4) (moving?out.run:out.stand).push([a[i*16+12],a[i*16+14]].map(v=>+v.toFixed(2)).join());
  });
  for (const k in out) out[k]=[...new Set(out[k])].sort();
  return out;
};
test('a car that is driven off leaves the shadow of what stands in the frame it moves, which is told where, and has its own at once',()=>{
  lays.on=true;
  const scene=new THREE.Scene(),sun=createSun(scene,new THREE.Vector3(.5,.6,.3).normalize(),'high');sun.update(new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,-1));
  const f=createFleet(scene),cars=f.addPacket(packet()),camera=new THREE.PerspectiveCamera(60,16/9,.1,4000),told=[];
  camera.position.set(0,2,0);camera.updateMatrixWorld();
  f.stood=(...s)=>told.push(s);
  f.update(camera,1/60,0);
  const at=c=>[c.x,c.z].map(v=>+v.toFixed(2)).join();
  assert.deepEqual(casters(f),{run:[],stand:cars.map(at).sort()});
  const own=f.take(cars[0]);
  own.x+=.4;own.z+=.3;f.pose(own);f.update(camera,1/60,0);
  assert.equal(told.length,1);
  assert.ok(Math.hypot(told[0][0]-cars[0].x,told[0][2]-cars[0].z)<.01 && told[0][3]>2);
  const now=casters(f);
  assert.deepEqual(now.run,[at(own)]);
  assert.deepEqual(now.stand,cars.slice(1).map(at).sort());
  // Without the overlay it is one of the rest, as before.
  lays.on=false;f.update(camera,1/60,0);
  assert.deepEqual(casters(f).run,[]);
  assert.ok(casters(f).stand.includes(at(own)));
  f.dispose();sun.dispose();
});
