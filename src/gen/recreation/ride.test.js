import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {assemble} from './assemble.js';
import {planPromenade} from './promenade.js';
import {boundsOf,circleRing,insideShape} from './geometry.js';
import {installRides} from './ride-view.js';
import {ridePose} from './ride.js';

const loop=circleRing(0,0,26,32);
const circuit=[...loop,loop[0]],outer=[[22,-9],[34,-9],[34,7],[22,7]];
const hall={outer,box:boundsOf(outer),id:'hall',height:18};
function assembleRide(points=circuit,raw={},bounds=[-64,-64,64,64],height=()=>1) {
  const site={id:'coaster',type:'line',cls:'roller_coaster',raw:{roller_coaster:'track',...raw},points,box:boundsOf(points)};
  const tile={bounds,height,padded:[-72,-72,72,72],vectors:{sites:[site],water:[],parking:[],nearBuildings:[hall],pitches:[],paths:[],roads:[]}};
  return assemble(planPromenade(tile),tile);
}

test('one tile dispatches a lap, stops at the seam and parks overnight',()=>{
  const a=assembleRide(circuit,{},[-64,-64,0,64]),b=assembleRide(circuit,{},[0,-64,64,64]);
  const rides=[...a.meta.rides ?? [],...b.meta.rides ?? []];
  assert.equal(rides.length,1);
  const r=structuredClone(rides[0]),t=r.period-r.offset,p=ridePose(r,t);
  assert.deepEqual(ridePose(r,t+7),p);
  assert.deepEqual(ridePose(r,t+15,1),p);
  assert.notDeepEqual(ridePose(r,t+15),p);
  assert.ok(Math.abs(ridePose(r,t+r.period-.01).x-p.x)<.001);
  assert.equal(a.meshes.length,1);
  assert.equal(b.meshes.length,1);
});

test('the full moving geometry including riders clears an elevated hall at every phase',()=>{
  const [ride]=assembleRide().meta.rides;
  const group=new THREE.Group(),material=new THREE.MeshStandardMaterial();
  installRides(group,[ride],material);
  const car=group.children[0],vertices=car.geometry.attributes.position,p=new THREE.Vector3();
  let over=0,last=null;
  const before=env.uTime.value;
  try {
    for (let i=0;i<=ride.period*24;i++) {
      env.uTime.value=i/24;
      group.updateMatrixWorld();
      if (last) assert.ok(last.distanceTo(car.position)<.42);
      last=car.position.clone();
      for (let j=0;j<vertices.count;j++) {
        p.fromBufferAttribute(vertices,j).applyMatrix4(car.matrixWorld);
        assert.ok(p.y>1);
        if (insideShape(p.x,p.z,hall)) {assert.ok(p.y>19);over++;}
      }
    }
    assert.ok(over>100);
  } finally {env.uTime.value=before;material.dispose();car.geometry.dispose();}
});

test('holdouts include broken circuits, incomplete surveys, disused tracks and cliffs',()=>{
  assert.ok(assembleRide(loop.slice(1)).meta.rides);
  assert.equal(assembleRide(loop.slice(8)).meta.rides,undefined);
  assert.equal(assembleRide(circuit,{disused:'yes'}).meta.rides,undefined);
  assert.equal(assembleRide(circuit,{},undefined,()=>NaN).meta.rides,undefined);
  assert.equal(assembleRide(circuit,{},undefined,(x,z)=>Math.hypot(x,z)>27?50:0).meta.rides,undefined);
  assert.equal(assembleRide(circuit,{roller_coaster:'station'}).meta.rides,undefined);
});
