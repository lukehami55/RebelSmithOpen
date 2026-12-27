import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {SPECS,buildBody} from './bodies.js';
import {LIGHT} from './shell.js';
import {env} from '../../render/environment.js';
import {createBeams} from '../fx/beams.js';
import {buildWheel} from './wheel.js';

test('the instanced heavy wheel cannot alias an earlier pickup or van mesh',()=>{
  const styles=new Map();
  for (const spec of Object.values(SPECS)) {
    const heavy=!!(spec.tractor || spec.tandem || spec.trailer || spec.bus);
    if (!styles.has(spec.wheel)) styles.set(spec.wheel,heavy);
    assert.equal(styles.get(spec.wheel),heavy);
    if (heavy) assert.equal(buildWheel({...spec,radius:1}).triangles,buildWheel({...SPECS.bus,radius:1}).triangles);
  }
});

test('conventional tractor headlight glass emits only through the forward face',()=>{
  for (const tier of ['near','mid']) {
    const mesh=buildBody('rig',tier);
    let count=0;
    for (let i=0;i<mesh.count;i++) if (mesh.s[3*i+2]===LIGHT.head) {
      assert.ok(mesh.n[3*i+2]>.99);
      assert.ok(Math.abs(mesh.p[3*i+2]-3.367)<.001);
      count++;
    }
    assert.ok(count>=24);
  }
});

test('an articulated truck lights the road at the cab and casts brake light behind the trailer',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),beams=createBeams(scene);
  const make=(spec,yaw,z)=>({spec,x:0,y:0,z,yaw,front:spec.front,rear:spec.end,width:spec.width,head:1,brake:1,lamp:1});
  const cab=make(SPECS.rig,0,0),van=make(SPECS.trailer,Math.PI/2,-9);
  const night=env.uNight.value,previous=env.beams.slice();
  try {
    env.uNight.value=1;
    camera.position.set(0,1.6,12);
    beams.update([{...cab,towing:true},van],camera);
    assert.equal(env.beams.length,2);
    const [forward,stop]=env.beams;
    assert.ok(forward.z>cab.front && forward.uz===1 && forward.lensY===1.24);
    assert.equal(stop.x,van.rear);
    assert.equal(stop.ux,-1);
    assert.equal(stop.lensY,1.02);
    beams.update([{...van,brake:0}],camera);
    assert.equal(env.beams.length,0);
    beams.update([cab],camera);
    assert.equal(env.beams[1].z,cab.rear);
  } finally {beams.dispose();env.beams.length=0;env.beams.push(...previous);env.uNight.value=night;}
});
