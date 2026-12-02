import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adaptiveTerrainIndexBands,terrainIndexBands} from './terrain-detail.js';
import {surfaceHeight} from './geography.js';
import {terrainMesh} from './mesh.js';
import {MeshBasicMaterial,Raycaster,Vector3} from '../vendor/three.module.js';

function verifyMeshCoverage(side,{indices,ranges}) {
  const edge=side-1;
  const point=id=>[id%side,Math.floor(id/side)];
  const id=(x,z)=>z*side+x;
  const pair=(a,b)=>a<b?`${a}:${b}`:`${b}:${a}`;
  const perimeter=new Set();
  for (let i=0;i<edge;i++) {
    for (const z of [0,edge]) perimeter.add(pair(id(i,z),id(i+1,z)));
    for (const x of [0,edge]) perimeter.add(pair(id(x,i),id(x,i+1)));
  }
  for (const {start,count} of ranges) {
    let area=0;
    const edges=new Map();
    for (let i=start;i<start+count;i+=3) {
      const [a,b,c]=indices.subarray(i,i+3);
      const [[x,z],[u,v],[m,n]]=[a,b,c].map(point);
      const twice=(v-z)*(m-x)-(u-x)*(n-z);
      assert.ok(twice>0);
      area+=twice/2;
      for (const [p,q] of [[a,b],[b,c],[c,a]]) {
        const key=pair(p,q);
        edges.set(key,(edges.get(key) ?? 0)+1);
      }
    }
    assert.equal(area,edge**2);
    assert.deepEqual(new Set([...edges].filter(([,n])=>n===1).map(([key])=>key)),perimeter);
    assert.ok([...edges.values()].every(n=>n<=2));
  }
}

test('all terrain detail levels cover the same tile and keep each perimeter edge',()=>{
  const side=33, bands=terrainIndexBands(side);
  assert.equal(bands.ranges.length,3);
  assert.ok(bands.ranges[2].count<bands.ranges[0].count/5);
  verifyMeshCoverage(side,bands);
});

test('adaptive terrain keeps mixed detail watertight and preserves the road grade',()=>{
  const side=33,bounds=[0,0,128,128];
  const heights=Float32Array.from({length:side*side},(_,i)=>{
    const x=i%side,z=Math.floor(i/side);
    return 114+x*.11+z*.045+(z===15 && x>=7 && x<=17?1.9:0);
  });
  const terrain={side,bounds,heights};
  const features={
    woods:[],land:[],roads:[{stations:[[17,60],[91,60]],width:7}],
    buildings:[{box:[36,52,56,68]}],
  };
  const detail=adaptiveTerrainIndexBands(terrain,features);
  assert.ok(detail.ranges[2].count<detail.ranges[0].count/4);
  verifyMeshCoverage(side,detail);
  const packet=structuredClone(detail,{transfer:[detail.indices.buffer]});
  const mesh=terrainMesh(terrain,new MeshBasicMaterial(),features,packet);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for (const {start,count} of packet.ranges) {
    mesh.geometry.setDrawRange(start,count);
    for (let x=24.5;x<73;x+=2.25) for (let z=55.25;z<=64;z+=1.25) {
      ray.ray.origin.set(x,200,z);
      const [ground]=ray.intersectObject(mesh);
      assert.ok(ground);
      assert.ok(Math.abs(ground.point.y-surfaceHeight(terrain,x,z))<=.03501);
    }
  }
});

test('transferring a terrain packet does not detach a shared index cache',()=>{
  const terrain={side:9,bounds:[0,0,32,32],heights:new Float32Array(81)};
  const saved=terrainIndexBands(terrain.side).indices;
  const copy=adaptiveTerrainIndexBands(terrain);
  structuredClone(copy,{transfer:[copy.indices.buffer]});
  assert.ok(saved.byteLength>0);
  assert.equal(adaptiveTerrainIndexBands(terrain).indices.length,terrainIndexBands(terrain.side).ranges[0].count);
});
