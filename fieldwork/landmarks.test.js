import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {computeWorldOrigin,toGeo} from './geography.js';
import {discoverLandmarks} from './landmarks.js';
import {landmarkMesh} from './landmark-mesh.js';
import {makeMaterials} from './materials.js';
import {prepareRoads} from './roads.js';
import {planStreetFixture} from './street-fixtures.js';
import {buildPlaygroundDetails} from './playground-kit.js';
import {inferPlaygroundPlacement} from './playground-evidence.js';

const origin=computeWorldOrigin(45,-93);
const bounds=[-32,-32,32,32];
const geo=([x,z])=>toGeo(x,z,origin);
const square=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
const point=(id,kind,x,z)=>({type:1,tags:{id,class:kind},geom:[geo([x,z])]});
const line=(id,kind,points,tags={})=>({type:2,tags:{id,class:kind,...tags},geom:[points.map(geo)]});
const polygon=(id,kind,ring)=>({type:3,tags:{id,class:kind},geom:[{outer:ring.map(geo),holes:[]}]});

test('mapped classes discover geometry, preserve source attributes and report unsupported fixtures',()=>{
  const input=[{infrastructure:[
    line('p','pier',[[-12,0],[12,0]],{source_tags:'{"width":"8 ft","material":"wood"}'}),
    line('b','bridge',[[0,-18],[0,18]],{subtype:'bridge',source_tags:'{"highway":"footway"}'}),
    line('r','bridge',[[7,-18],[7,18]],{subtype:'bridge',source_tags:'{"highway":"secondary"}'}),
    point('lamp','street_lamp',4,2),point('far','crossing',90,0),
  ],land_use:[polygon('play','playground',square(-9,10,4,20))],
  land:[{...point('t','tree',2,-4),tags:{id:'t',class:'tree',
    source_tags:'{"leaf_type":"needleleaved","height":"23 m","diameter_crown":"8 m"}'}},point('duplicate-tree','tree',2,-4)]}];
  const result=discoverLandmarks(input,[{transportation:[line('secondary-pier','pier',[[12,0],[-12,0]])],
    landuse:[polygon('secondary-play','playground',square(-9,10,4,20)),polygon('second-play','playground',square(11,10,20,20))]}],bounds,origin);
  assert.equal(result.features.length,5);
  const pier=result.features.find(f=>f.kind==='pier');
  assert.equal(pier.source,'Overture');
  assert.ok(Math.abs(pier.width-2.4384)<1e-8);
  assert.equal(pier.surface,'wood');
  assert.equal(result.features.find(f=>f.id==='b').kind,'footbridge');
  assert.equal(result.features.find(f=>f.id==='second-play').source,'OpenFreeMap');
  assert.equal(result.trees.length,1);
  assert.deepEqual(result.trees[0][2],{leafType:'needleleaved',height:23,radius:4});
  assert.deepEqual(result.unmodeled,{bridge:1});
});

test('mapped street furniture stays outside travel lanes and withholds ambiguous hardware',()=>{
  const tagged=(id,kind,x,z,tags)=>({...point(id,kind,x,z),tags:{id,class:kind,source_tags:JSON.stringify(tags)}});
  const input=[{infrastructure:[
    tagged('bus','bus_stop',-12,6,{highway:'bus_stop',public_transport:'platform'}),
    tagged('inline','bus_stop',-13,0,{highway:'bus_stop',public_transport:'stop_position'}),
    tagged('rack','bicycle_parking',14,8,{bicycle_parking:'stands',capacity:'6'}),
    tagged('locker','bicycle_parking',14,12,{bicycle_parking:'lockers'}),
    tagged('blocked','bicycle_parking',16,0,{bicycle_parking:'stands'}),
    tagged('light','traffic_signals',0,0,{traffic_signals:'signal'}),
    tagged('blinker','traffic_signals',4,2,{traffic_signals:'blinker'}),
    point('stop','stop',-9,0),
  ]}];
  const {features,unmodeled}=discoverLandmarks(input,[],bounds,origin);
  assert.deepEqual(features.map(x=>x.id),['bus','rack','blocked','light','stop']);
  assert.deepEqual(unmodeled,{bus_stop:1,bicycle_parking:1,traffic_signals:1});
  const roads=prepareRoads([
    {points:[[-26,0],[0,0],[26,0]],kind:'residential',width:6,box:[-26,0,26,0]},
    {points:[[0,-26],[0,0],[0,26]],kind:'residential',width:6,box:[0,-26,0,26]},
  ]);
  const vectors={water:[],roads,landmarks:features};
  const intended=features.find(f=>f.id==='rack');
  const fit=planStreetFixture(intended,vectors,bounds);
  assert.equal(fit.loops,3);
  assert.equal(fit.anchor,intended.point);
  const terrain={side:2,bounds,heights:[118,120,118,120]};
  const {rendered,withheld,mesh}=landmarkMesh(vectors,terrain,makeMaterials().landmarks);
  assert.deepEqual(rendered.map(x=>x.id),['bus','rack','light','stop']);
  assert.deepEqual(withheld,{bicycle_parking:1});
  assert.ok(rendered.every(f=>f.representative && f.placement && f.appearance));
  const light=rendered.find(f=>f.id==='light');
  assert.ok(Math.abs(light.anchor[0])>3.45 && Math.abs(light.anchor[1])>3.45);
  assert.ok(mesh.geometry.attributes.position.count>180);
});

test('source-clipped dock lines are removed only when the retained alignment supports their full path',()=>{
  const base=[{infrastructure:[line('west','pier',[[-20,0],[0,0]]),line('east','pier',[[.3,0],[20,0]])]}];
  const open=[{transportation:[
    line('clipped','pier',[[14,.2],[4,.2],[-14,.2]]),
    line('parallel','pier',[[-20,1.25],[20,1.25]]),
    line('extends-beyond','pier',[[-15,0],[25,0]]),
    line('different-path','pier',[[-20,0],[0,4],[20,0]]),
  ]}];
  const result=discoverLandmarks(base,open,bounds,origin);
  assert.deepEqual(result.features.map(f=>f.id),['west','east','parallel','extends-beyond','different-path']);
  assert.equal(result.duplicateDockLines,1);
  assert.equal(discoverLandmarks([],open,bounds,origin).features.length,4);
});

test('utility structures retain mapped dimensions and use a nearby line for orientation',()=>{
  const pylon=point('tower','power_tower',4,5);
  pylon.tags.source_tags='{"structure":"tubular","design":"flag","height":"28 m"}';
  const result=discoverLandmarks([{infrastructure:[pylon,line('corridor','power_line',[[4,-18],[4,18]])]}],[],bounds,origin);
  const [tower]=result.features;
  assert.equal(tower.design,'flag');
  assert.equal(tower.structure,'tubular');
  assert.equal(tower.height,28);
  assert.equal(tower.orientationBasis,'nearby mapped power line');
  assert.ok(Math.abs(Math.abs(tower.orientation-90)-180)<1e-5);
  assert.equal(result.unmodeled.power_line,1);
  const mesh=landmarkMesh({water:[],landmarks:[tower]},{side:2,bounds,heights:[120,120,120,120]},makeMaterials().landmarks);
  const vertices=mesh.mesh.geometry.attributes.position;
  assert.equal(mesh.rendered[0].heightBasis,'mapped');
  assert.ok(Math.abs(Math.max(...vertices.array.filter((_,i)=>i%3===1))-148)<1e-5);
  assert.ok(Math.min(...vertices.array.filter((_,i)=>i%3===1))<120);
});

test('park fixtures require mapped points and explicit evidence for information boards',()=>{
  const board=point('board','information',-8,0);
  board.tags.source_tags='{"information":"map"}';
  const fountain=point('bubbler','drinking_water',4,-4);
  fountain.tags.source_tags='{"fountain":"bubbler"}';
  const {features,unmodeled}=discoverLandmarks([{infrastructure:[board,fountain,
    point('unknown','information',0,0),point('bin','waste_basket',0,9)]}],[],bounds,origin);
  assert.deepEqual(features.map(f=>f.kind),['information_board','drinking_water','waste_basket']);
  assert.equal(unmodeled.information,1);
  assert.equal(features[1].outlet,'bubbler');
  const scene=landmarkMesh({water:[],landmarks:features},{side:2,bounds,heights:[120,120,120,120]},makeMaterials().landmarks);
  assert.equal(scene.rendered.length,3);
  assert.ok(scene.rendered.every(f=>f.representative && f.appearance));
});

test('deck vertices sit above the mapped water plane and are clipped to their chunk',()=>{
  const river={outer:square(-30,-25,30,25),holes:[],box:[-30,-25,30,25]};
  const variants=[{id:'pier',kind:'pier',profile:'deck',type:2,source:'Overture',
    points:[[-45,0],[45,0]],box:[-45,0,45,0],width:2}];
  const material=new THREE.MeshStandardMaterial();
  const terrain={side:2,bounds,heights:[120,120,120,120]};
  const {mesh,rendered}=landmarkMesh({water:[river],landmarks:variants},terrain,material);
  assert.deepEqual(rendered.map(f=>[f.id,f.representative]),[['pier',true]]);
  const vertices=mesh.geometry.getAttribute('position');
  const deckAtCenter=Array.from({length:vertices.count},(_,i)=>i).filter(i=>
    Math.abs(vertices.getX(i))<15 && vertices.getZ(i)>0.98);
  assert.ok(deckAtCenter.some(i=>vertices.getY(i)>=120.69));
  const range=Array.from({length:vertices.count},(_,i)=>vertices.getX(i));
  assert.ok(Math.min(...range)>=bounds[0] && Math.max(...range)<=bounds[2]);
  mesh.geometry.dispose();
  material.dispose();
});

test('a playground gets a labeled representative model only where mapped geometry leaves space',()=>{
  const data={side:2,bounds,heights:[120,120,120,120]};
  const material=new THREE.MeshStandardMaterial();
  const [pad]=discoverLandmarks([{land_use:[polygon('play','playground',square(-18,-18,18,18))]}],[],bounds,origin).features;
  const block={outer:square(-3,-3,3,3),holes:[],box:[-3,-3,3,3]};
  const vectors={water:[],buildings:[block],parking:[],courts:[],landmarks:[pad]};
  const input={terrain:data,features:vectors,materials:{landmarks:material}};
  const [base]=buildPlaygroundDetails(input).values();
  assert.equal(base.record.representative,true);
  assert.equal(base.record.placement,'Mapped play area');
  assert.ok(base.record.anchor.some(coordinate=>Math.abs(coordinate)>3));
  const evidence=inferPlaygroundPlacement(vectors,bounds,[
    {material:'pale-mineral',role:'playground',featureId:pad.id,box:[-17.5,-12.5,-7.5,0],confidence:.92},
  ]);
  const [aerial]=buildPlaygroundDetails(input,evidence).values();
  assert.equal(aerial.record.placement,'NAIP-supported play surface');
  assert.ok(aerial.record.anchor[0]<-8);
  assert.equal(aerial.record.model,base.record.model);
  assert.equal(inferPlaygroundPlacement(vectors,bounds,[{material:'pale-mineral',role:'playground',
    featureId:pad.id,box:[-17.5,-12.5,-7.5,-10],confidence:.99}]).length,0);
  base.mesh.geometry.dispose();
  aerial.mesh.geometry.dispose();
  material.dispose();
});

test('mapped equipment stays at its tagged point and suppresses a generic assembly',()=>{
  const swing=point('swing','playground',2,2);
  swing.tags.source_tags='{"playground":"swing","width":"3.8 m"}';
  const {features:landmarks}=discoverLandmarks([{land_use:[polygon('play','playground',square(-10,-10,10,10))],
    infrastructure:[swing,point('point-only','playground',16,2)]}],[],bounds,origin);
  assert.equal(landmarks.length,2);
  const terrain={side:2,bounds,heights:[120,120.2,120,120.2]};
  const input={terrain,features:{landmarks},materials:makeMaterials()};
  const [[id,{record,mesh}]]=buildPlaygroundDetails(input);
  assert.equal(id,'swing');
  assert.equal(record.placement,'Mapped equipment point');
  assert.equal(record.model,'swing');
  assert.ok(Math.hypot(record.anchor[0]-2,record.anchor[1]-2)<1e-5);
  const {position}=mesh.geometry.attributes;
  assert.ok(position.array.every(Number.isFinite));
  assert.ok(position.count>125);
  input.features.roads=prepareRoads([{points:[[-13,3],[13,3]],kind:'footway',width:1.8,box:[-13,3,13,3]}]);
  assert.equal(buildPlaygroundDetails(input).size,0);
});

test('wire panels honor mapped finish and mark evidence-limited sports fences as representative',()=>{
  const field={outer:square(-10,-10,10,10),holes:[],box:[-10,-10,10,10],sport:'baseball'};
  const fence=(id,z,fenceType)=>({id,profile:'barrier',kind:'fence',type:2,source:'Overture',
    points:[[-15,z],[15,z]],box:[-15,z,15,z],height:2.1,fenceType});
  const vectors={water:[],courts:[field],landmarks:[fence('wire',20,'chain_link'),fence('near',11),fence('wood',9,'wood'),fence('far',-22)]};
  const terrain={bounds,side:2,heights:[84,85,85,86]};
  const materials=makeMaterials();
  const {fenceMesh,rendered}=landmarkMesh(vectors,terrain,materials.landmarks,null,materials.fenceScreen);
  assert.ok(fenceMesh);
  assert.equal(fenceMesh.material.alphaTest,.39);
  assert.ok(fenceMesh.material.map.image.data.some((value,i)=>i%4===3 && value===0));
  assert.ok(fenceMesh.material.map.image.data.some((value,i)=>i%4===3 && value===255));
  assert.deepEqual(rendered.map(f=>[f.id,f.fenceFabric]),[['wire','mapped'],['near','representative'],['wood',undefined],['far',undefined]]);
  const {position,uv}=fenceMesh.geometry.attributes;
  assert.equal(uv.count,position.count);
  const rows=new Set(Array.from({length:position.count},(_,i)=>position.getZ(i)));
  assert.deepEqual(rows,new Set([20,11]));
});

test('a mapped fence which crosses a chunk seam keeps a continuous wire pattern',()=>{
  const fence={id:'f',profile:'barrier',kind:'fence',type:2,source:'Overture',fenceType:'chain_link',
    points:[[-20,0],[-6,1],[20,1]],box:[-20,0,20,1]};
  const materials=makeMaterials();
  const seam=[];
  for (const b of [[-32,-32,0,32],[0,-32,32,32]]) {
    const {fenceMesh}=landmarkMesh({water:[],landmarks:[fence]},{bounds:b,side:2,heights:[80,80,80,80]},
      materials.landmarks,null,materials.fenceScreen);
    const {position,uv}=fenceMesh.geometry.attributes;
    seam.push(Array.from({length:position.count},(_,i)=>i).filter(i=>position.getX(i)===0).map(i=>uv.getX(i)));
  }
  assert.ok(seam.every(side=>side.length));
  assert.equal(seam[0][0],seam[1][0]);
});
