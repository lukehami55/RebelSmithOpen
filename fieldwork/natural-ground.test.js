import test from 'node:test';
import assert from 'node:assert/strict';
import {inferSubstrateFinish} from './ground-finish.js';
import {stoneStations} from './ground-cover.js';
import {surfaceHeight} from './geography.js';
import {landmarkMesh} from './landmark-mesh.js';
import {terrainMesh} from './mesh.js';
import {naturalGroundAt,naturalGroundKind} from './natural-ground.js';
import {buildTerrainFinish,showTerrainFinish} from './terrain-finish.js';

const ring=([w,n,e,s])=>[[w,n],[e,n],[e,s],[w,s]];
const area=(box,kind,holes=[])=>({box,outer:ring(box),holes,kind,source:'Overture'});
const bounds=[0,0,64,64];
const terrain={bounds,side:17,heights:Float32Array.from({length:289},(_,i)=>5+i%17*.45)};

test('mapped natural surfaces distinguish rocky beaches, holes and broad dry ground',()=>{
  assert.equal(naturalGroundKind({class:'land',subtype:'rock'}),'rock');
  assert.equal(naturalGroundKind({class:'beach'},{natural:'beach',surface:'pebbles'}),'scree');
  assert.equal(naturalGroundKind({class:'forest'}),null);
  const at=naturalGroundAt([area(bounds,'desert'),area([7,7,50,50],'rock',[ring([24,24,40,40])])],bounds);
  assert.equal(at(16,16),'rock');
  assert.equal(at(31,31),'desert');
  assert.equal(at(53,32),'desert');
});

test('neighboring NAIP samples refine mapped minerals and preserve DEM positions and the base switch',()=>{
  const vectors={woods:[],land:[],naturalGround:[area(bounds,'rock')],
    water:[area([24,24,48,48],'water')]};
  const sample=(x,z)=>x<45 && z<45?[153,123,100]:[70,97,50];
  const finish=inferSubstrateFinish(vectors,bounds,bounds,sample);
  assert.ok(finish.counts[0]>0);
  assert.deepEqual(finish.counts.slice(1),[0,0]);
  assert.equal(inferSubstrateFinish({...vectors,naturalGround:[]},bounds,bounds,sample),null);
  const base=terrainMesh(terrain,undefined,{...vectors,naturalGround:[]});
  const mesh=terrainMesh(terrain,undefined,vectors);
  assert.deepEqual(mesh.geometry.attributes.position.array,base.geometry.attributes.position.array);
  const state=buildTerrainFinish(mesh,null,finish);
  assert.notDeepEqual(state.base,state.refined);
  showTerrainFinish(state,true);
  assert.deepEqual(mesh.geometry.attributes.color.array,state.refined);
  showTerrainFinish(state,false);
  assert.deepEqual(mesh.geometry.attributes.color.array,state.base);
});

test('representative stones follow measured slopes and respect paths, water and mapped holes',()=>{
  const vectors={naturalGround:[area(bounds,'rock',[ring([26,26,36,36])])],
    courts:[],water:[area([1,1,17,17],'water')],
    roads:[{width:6,box:[0,21,64,21],stations:[[0,21],[64,21]]}]};
  const stones=stoneStations(vectors,terrain,bounds);
  assert.ok(stones.length>50);
  assert.ok(stones.every(p=>Math.abs(p.z-21)>3+p.radius && Math.abs(p.slopeX-.1125)<.00001 &&
    p.y===surfaceHeight(terrain,p.x,p.z)));
  assert.ok(stones.every(({x,z})=>!(x>=1 && x<=17 && z>=1 && z<=17) && !(x>=26 && x<=36 && z>=26 && z<=36)));
  assert.deepEqual(stoneStations({naturalGround:[area(bounds,'sand')]},terrain,bounds),[]);
});

test('a mapped beach is reported without a second surface above the terrain',()=>{
  const beach={...area(bounds,'beach'),profile:'surface',type:3,id:'beach-1',surface:'sand'};
  const {mesh,rendered}=landmarkMesh({landmarks:[beach]},terrain,undefined);
  assert.equal(mesh,null);
  assert.deepEqual(rendered.map(({id,surfaceModel})=>[id,surfaceModel]),[['beach-1','terrain']]);
});
