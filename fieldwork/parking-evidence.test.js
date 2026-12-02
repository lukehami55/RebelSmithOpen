import {test} from 'node:test';
import assert from 'node:assert/strict';
import {insidePolygon,surfaceHeight} from './geography.js';
import {inferParkingIslands} from './parking-evidence.js';
import {parkingIslandMeshes} from './mesh.js';

const bounds=[0,0,60,60];
const square=(x,z,a,b)=>({outer:[[x,z],[a,z],[a,b],[x,b]],holes:[],box:[x,z,a,b]});
const lot={...square(2,2,50,50),id:'lot'};
const map={parking:[lot],buildings:[],water:[],courts:[],roads:[]};
const paving=[132,134,133], turf=[97,124,65], dry=[181,168,140];
const oval=(x,z,a,b,r,s)=>((x-a)/r)**2+((z-b)/s)**2<1;

test('bounded imagery traces smooth turf and dry soil islands within a mapped parking lot',()=>{
  const sample=(x,z)=>oval(x,z,21,15,6.1,4.6)?turf:oval(x,z,34,31,5.8,5.15)?dry:paving;
  const result=inferParkingIslands(map,bounds,sample);
  assert.deepEqual(result.map(p=>p.finish),['turf','dry']);
  for (const island of result) {
    assert.equal(island.lotId,'lot');
    assert.ok(island.confidence>=.8);
    assert.ok(island.outer.every(p=>insidePolygon(...p,lot)));
    assert.ok(island.outer.some(([x,z])=>x%1.5!==0 && z%1.5!==0));
  }
  const terrain={bounds,side:3,heights:[101,104,103,101,106,107,102,104,107]};
  const meshes=parkingIslandMeshes(result,terrain,{terrain:'grass',soil:'earth',landmarks:'concrete'});
  assert.deepEqual(meshes.map(mesh=>mesh.material),['grass','earth','concrete']);
  for (const mesh of meshes.slice(0,2)) {
    const {position}=mesh.geometry.attributes;
    for (let i=0;i<position.count;i++) {
      assert.ok(Math.abs(position.getY(i)-surfaceHeight(terrain,position.getX(i),position.getZ(i))-.218)<1e-4);
    }
  }
});

test('ambiguous pavement, occluded regions and vegetation touching the lot edge keep the mapped surface',()=>{
  for (const sample of [()=>null,()=>dry,(x,z)=>oval(x,z,5,22,6,7)?turf:paving,
    (x,z)=>oval(x,z,23,23,1.2,2.1)?dry:paving,
    (x,z)=>oval(x,z,28,22,6,4)?[55,55,55]:paving]) {
    assert.deepEqual(inferParkingIslands(map,bounds,sample),[]);
  }
  const sample=(x,z)=>oval(x,z,18,19,6.3,5.6)?turf:paving;
  assert.deepEqual(inferParkingIslands({...map,buildings:[square(12,13,25,25)]},bounds,sample),[]);
  const road={width:11,points:[[0,19],[60,19]]};
  assert.deepEqual(inferParkingIslands({...map,roads:[road]},bounds,sample),[]);
});
