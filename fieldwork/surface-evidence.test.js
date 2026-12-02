import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inferRecreationSurfaces} from './surface-evidence.js';
import {landmarkMesh,reconstructedSurfaceMesh} from './landmark-mesh.js';
import {insidePolygon,surfaceHeight} from './geography.js';
import {polygonsMeshes} from './mesh.js';
import {makeMaterials} from './materials.js';

const square=(w,n,e,s)=>({box:[w,n,e,s],outer:[[w,n],[e,n],[e,s],[w,s]],holes:[]});
const area={kind:'playground',id:'mapped-area',...square(0,0,25,25)};
const vectors={landmarks:[area],buildings:[square(0,17.5,25,25)],water:[]};

test('image agreement produces bounded, compact material geometry within mapped recreation areas',()=>{
  const patches=inferRecreationSurfaces(vectors,[0,0,25,25],x=>x<12.5?[96,128,78]:[175,161,133]);
  assert.ok(patches.some(p=>p.material==='vegetation'));
  assert.ok(patches.some(p=>p.material==='pale-mineral'));
  assert.ok(patches.length<20);
  assert.ok(patches.every(p=>p.featureId==='mapped-area' && p.box[0]>=0 && p.box[2]<=25 && p.box[3]<=17.5));
  assert.ok(patches.every(p=>p.confidence>=.8));
});

test('neutral pixels and a mapped surface measurement keep the baseline',()=>{
  assert.deepEqual(inferRecreationSurfaces(vectors,[0,0,25,25],()=>[114,114,114]),[]);
  assert.deepEqual(inferRecreationSurfaces({...vectors,landmarks:[{...area,surface:'asphalt'}]},
    [0,0,25,25],()=>[96,130,80]),[]);
});

test('playground surfaces keep their separation on either side of a terrain triangle',()=>{
  const bounds=[0,0,25,25];
  const terrain={bounds,side:4,heights:[120,120,122,124,123,121,119,120,122,121,125,123,120,120,121,120]};
  const playground={...area,profile:'surface',type:3};
  const features={landmarks:[playground]};
  const evidence=[{role:'playground',featureId:area.id,material:'painted-blue',box:[5,5,20,20],confidence:1}];
  const {landmarks,land}=makeMaterials();
  const {mesh}=landmarkMesh(features,terrain,landmarks);
  const overlay=reconstructedSurfaceMesh(evidence,features,terrain,land);
  for (const [surface,lift] of [[mesh,.095],[overlay,.15]]) {
    const {array}=surface.geometry.attributes.position;
    assert.ok(array.length>=9*18);
    for (let i=0;i<array.length;i+=9) {
      // Centroids also need to stay on the underlying face. Checking vertices
      // alone would miss the old triangular gaps between different tessellations.
      const x=(array[i]+array[i+3]+array[i+6])/3;
      const y=(array[i+1]+array[i+4]+array[i+7])/3;
      const z=(array[i+2]+array[i+5]+array[i+8])/3;
      assert.ok(Math.abs(y-surfaceHeight(terrain,x,z)-lift)<.00002);
    }
  }
});

test('a mapped ballfield reconstructs supported infield soil inside its footprint',()=>{
  const bounds=[0,0,50,50];
  const field={id:'mapped-ballfield',sport:'baseball',...square(...bounds)};
  const vectors={courts:[field],landmarks:[],buildings:[],water:[]};
  const scored=inferRecreationSurfaces(vectors,bounds,(x,z)=>x<23 && z<24 ? [173,125,88] : [102,141,74]);
  assert.ok(scored.length);
  assert.ok(scored.every(p=>p.material==='infield' && p.role==='ballfield' && p.box[2]<=25 && p.box[3]<=25));
  const mesh=reconstructedSurfaceMesh(scored,vectors,{bounds,side:2,heights:[120,121,122,123]},undefined);
  assert.ok(mesh.geometry.attributes.position.count>0);
  assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
});

test('a ballfield needs both supported turf and soil evidence unless the mapped surface supplies the answer',()=>{
  const bounds=[0,0,50,50];
  const field={id:'f',sport:'softball',...square(...bounds)};
  const clay=[173,125,88], turf=[102,141,74];
  assert.deepEqual(inferRecreationSurfaces({courts:[field]},bounds,()=>clay),[]);
  assert.deepEqual(inferRecreationSurfaces({courts:[field]},bounds,(x,z)=>x<5 && z<5 ? clay : turf),[]);
  assert.deepEqual(inferRecreationSurfaces({courts:[{...field,surface:'grass'}]},bounds,x=>x<25 ? clay : turf),[]);
});

test('pale infield soil can be distinguished from yellow turf and narrow paths',()=>{
  const bounds=[0,0,50,50];
  const field={id:'f',sport:'baseball',...square(...bounds)};
  const pale=[212,202,192], dry=[154,140,113], turf=[135,137,109];
  const score=sample=>inferRecreationSurfaces({courts:[field]},bounds,sample);
  assert.deepEqual(score((x,z)=>x<21 && z<21 ? dry : turf),[]);
  assert.deepEqual(score(x=>x>=20 && x<25 ? pale : turf),[]);
  const patches=score((x,z)=>x<20 && z<20 ? pale : turf);
  assert.ok(patches.length);
  assert.ok(patches.every(p=>p.material==='infield' && p.box[2]<=22.5 && p.box[3]<=22.5));
});

test('the ballfield kit builds a smooth soil outline and retains observed grass islands',()=>{
  const bounds=[0,0,60,60];
  const field={id:'ring',sport:'baseball',...square(...bounds)};
  const [ground]=inferRecreationSurfaces({courts:[field]},bounds,(x,z)=>{
    const distance=Math.hypot(x-30,z-30);
    return distance>=6 && distance<=19 ? [210,199,182] : [135,137,109];
  });
  assert.equal(ground.polygons.length,1);
  const [polygon]=ground.polygons;
  assert.equal(polygon.holes.length,1);
  assert.ok(insidePolygon(40,30,polygon));
  assert.ok(!insidePolygon(30,30,polygon));
  assert.ok(polygon.outer.some(([x,z])=>x%2.5!==0 && z%2.5!==0));
  assert.equal(ground.pale,true);
});

test('a curved soil edge tracks the imagery between coarse admission cells',()=>{
  const bounds=[0,0,60,60], radius=16.7;
  const field={id:'c',sport:'softball',...square(...bounds)};
  const sample=(x,z)=>Math.hypot(x-30,z-30)<=radius ? [206,191,166] : [103,146,84];
  const [ground]=inferRecreationSurfaces({courts:[field]},bounds,sample);
  const points=ground.polygons[0].outer;
  const squared=points.reduce((n,[x,z])=>n+(Math.hypot(x-30,z-30)-radius)**2,0);
  assert.ok(Math.sqrt(squared/points.length)<.65);
});

test('a mapped ballfield outline alone leaves the underlying terrain continuous',()=>{
  const bounds=[0,0,60,60];
  const field={id:'mapped',sport:'baseball',...square(...bounds)};
  const terrain={bounds,side:2,heights:[11,11,11,11]};
  const materials=makeMaterials(), vectors={parking:[],water:[],courts:[field]};
  assert.deepEqual(polygonsMeshes(vectors,terrain,materials),[]);
  const [soil]=polygonsMeshes({...vectors,courts:[{...field,surface:'clay'}]},terrain,materials);
  assert.equal(soil.material,materials.soil);
});
