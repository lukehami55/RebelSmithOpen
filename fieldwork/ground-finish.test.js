import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MeshBasicMaterial} from '../vendor/three.module.js';
import {inferGroundFinish,groundFinishWeights} from './ground-finish.js';
import {buildTerrainFinish,showTerrainFinish} from './terrain-finish.js';
import {terrainMesh} from './mesh.js';
import {createGroundCover,grassStations} from './ground-cover.js';

const rectangle=(w,n,e,s)=>({box:[w,n,e,s],outer:[[w,n],[e,n],[e,s],[w,s]],holes:[]});
const bounds=[0,0,128,80], image=[-15,-15,143,95];
const green=[82,126,76], pale=[142,146,103];
const field={...rectangle(-20,-20,146,98),kind:'meadow'};
const pass=(vectors,sample)=>inferGroundFinish(vectors,bounds,image,sample);
const weights=(finish,x,z)=>groundFinishWeights(finish,x,z,[0,0,0]);

test('continuous grass signatures are classified and ambiguous pixels and mapped hardscape stay clear',()=>{
  const shade=(x,z)=>x<48 ? green : x<80 ? pale :
    (Math.floor(x)+Math.floor(z))%2 ? [85,109,65] : [111,141,91];
  const parking=rectangle(13,41,36,68);
  const road={stations:[[0,24],[128,24]],width:12,box:[0,24,128,24]};
  const finish=pass({land:[field],parking:[parking],roads:[road]},shade);
  assert.ok(finish.counts.every(n=>n>5));
  assert.ok(weights(finish,20,4)[0]>.5);
  assert.ok(weights(finish,60,12)[1]>.5);
  assert.ok(weights(finish,108,52)[2]>.5);
  assert.deepEqual(weights(finish,20,52),[0,0,0]);
  assert.deepEqual(weights(finish,56,24),[0,0,0]);
  assert.equal(pass({land:[field]},()=>[105,105,105]),null);
  assert.equal(pass({land:[field]},()=>[180,133,94]),null);
  assert.equal(pass({},()=>pale),null);
  assert.equal(pass({land:[field]},(x,z)=>Math.abs(x-36)<3 && Math.abs(z-36)<3?green:[118,118,118]),null);
});

test('adjacent chunks share blended material samples at their common edge',()=>{
  const sample=(x,z)=>z<36 ? green : pale;
  const west=inferGroundFinish({land:[field]},[0,0,64,80],[-15,-15,79,95],sample);
  const east=inferGroundFinish({land:[field]},[64,0,128,80],[49,-15,143,95],sample);
  for (let z=0;z<=80;z+=.5) assert.deepEqual(weights(west,64,z),weights(east,64,z));
});

test('the same grass evidence drives a blend on terrain and terrain-following near-ground geometry',()=>{
  const height=Float32Array.from({length:9},(_,i)=>30+(i%3)*.43+Math.floor(i/3)*.27);
  const terrain={bounds,side:3,heights:height};
  const map={land:[],woods:[]};
  const finish=pass(map,()=>green);
  const mesh=terrainMesh(terrain,new MeshBasicMaterial(),map);
  const positions=mesh.geometry.attributes.position.array.slice();
  const tones=buildTerrainFinish(mesh,finish);
  assert.equal(tones.attribute,mesh.geometry.attributes.color);
  assert.notDeepEqual(tones.base,tones.refined);
  showTerrainFinish(tones,true);
  assert.deepEqual(tones.attribute.array,tones.refined);
  showTerrainFinish(tones,false);
  assert.deepEqual(tones.attribute.array,tones.base);
  assert.deepEqual(mesh.geometry.attributes.position.array,positions);
  assert.deepEqual(grassStations(map,terrain,[0,0,8,8]),[]);
  const tufts=grassStations(map,terrain,[0,0,8,8],{groundFinish:finish});
  assert.ok(tufts.length>50 && tufts.every(p=>p.green>.34 && p.pale===0));
  assert.ok(tufts.every(p=>p.y>=30 && p.y<=30.2));
});

test('pale grass evidence builds taller seed heads during low flight',()=>{
  const terrain={bounds,side:2,heights:[31,31,31,31]};
  const vectors={land:[field]};
  const groundFinish=pass(vectors,()=>pale);
  const cover=createGroundCover();
  const tile={terrain,complete:true,aerialApplied:true,inference:{groundFinish},data:{vectors}};
  cover.update(12,12,1.72,100,()=>tile,true);
  const stems=cover.group.children.find(mesh=>mesh.userData.roughGrass);
  assert.ok(stems.count>20);
  stems.geometry.computeBoundingBox();
  assert.ok(stems.geometry.boundingBox.max.y>.14);
  cover.update(12,12,1.72,240,()=>tile,false);
  assert.ok(cover.group.children.every(mesh=>!mesh.userData.roughGrass));
  cover.reset();
});
