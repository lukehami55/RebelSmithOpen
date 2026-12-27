import test from 'node:test';
import assert from 'node:assert/strict';
import {makeFrame,boundsOf,insideShape} from './geometry.js';
import {apron} from './recess-apron.js';
import {findBlacktops} from './read-games.js';
import {assemble} from './assemble.js';
import {planPlayground} from './plan-playground.js';
import {findPlay} from './find-play.js';
import {groundVisible} from './read-roofs.js';
import {readDiamond} from './read-diamond.js';

const f=makeFrame(0,0,1,0);
function item(kind,...bounds) {
  const outer=f.rect(...bounds);
  return {kind,id:kind,outer,holes:[],box:boundsOf(outer)};
}
function campus(color) {
  const grounds=[item('school',-40,-40,40,40)],nearBuildings=[item('school',-32,-30,-20,30)];
  return {vectors:{grounds,nearBuildings},region:{},bounds:[-48,-48,48,48],
    imagery:{ndvi:()=>0,color(x,z,c=[]) {const rgb=color(x,z);for (let i=0;i<3;i++) c[i]=rgb[i];return c;}}};
}

test('crosses repeat on a school apron and disappear over parking, unlike parallel parking stripes',()=>{
  let cross=true;
  const tile=campus((x,z)=>{
    const u=Math.abs(x-.25),v=Math.abs(Math.abs(z-.25)-5);
    const stroke=u<=2.1 && v<=2.1 && (Math.abs(u-Math.round(u/2)*2)<.12 || cross && Math.abs(v-Math.round(v/2)*2)<.12);
    return stroke?[143,143,143]:[128,128,128];
  });
  const a=findBlacktops(tile,[],[]);
  assert.equal(a.length,1);
  assert.equal(a[0].paint.length,14);
  assert.deepEqual(findBlacktops({...tile,bounds:[0,0,256,256]},[],[]),a);
  tile.vectors.parking=[item('parking',-10,-10,10,10)];
  assert.deepEqual(findBlacktops(tile,[],[]),[]);
  tile.vectors.parking=[];cross=false;
  assert.deepEqual(findBlacktops(tile,[],[]),[]);
});

test('a raised cluster requires both heights and a safety surface, and never duplicates a mapped pad',()=>{
  let green=false;
  const tile=campus(()=>[54,112,103]),n=96*96,g={bounds:tile.bounds,cols:96,rows:96,step:1,tall:new Uint8Array(n),car:new Uint8Array(n),bare:new Uint8Array(n)};
  tile.lidar={vehicles:g};tile.imagery.ndvi=()=>green?.5:0;
  for (let x=45;x<=50;x++) for (let z=46;z<=49;z++) g.car[x+96*z]=1;
  assert.deepEqual(findPlay(tile,[]),[]);
  for (let x=45;x<=50;x++) for (let z=46;z<=49;z+=2) g.tall[x+96*z]=1;
  const a=findPlay(tile,[]);
  assert.equal(a.length,1);
  assert.equal(a[0].finish,'rubber-teal');
  const deck=planPlayground(a[0]);
  tile.height=()=>2;
  const own=assemble([deck],tile);
  assert.equal(own.meshes.length,0);
  assert.deepEqual(own.instances.map(p=>[p.kind,p.count]),[['play.measuredTower',1]]);
  assert.ok(own.instances[0].data.every(Number.isFinite));
  assert.equal(own.instances[0].data[1],2);
  assert.equal(own.colliders.length,1);
  assert.equal(own.colliders[0].id,'r:playground:'+deck.id+':deck');
  const other=assemble([deck],{...tile,bounds:[48,-48,144,48]});
  assert.equal(other.meshes.length+other.colliders.length+other.instances.length,0);
  assert.deepEqual(findPlay({...tile,bounds:[0,-256,256,0]},[]).map(q=>q.shape),a.map(q=>q.shape));
  assert.deepEqual(findPlay(tile,[item('playground',-8,-7,8,7)]),[]);
  green=true;
  assert.deepEqual(findPlay(tile,[]),[]);
});

test('exposed ground rules out a roof only with enough survey coverage',()=>{
  const n=400,g={bounds:[-10,-10,10,10],step:1,cols:20,rows:20,tall:new Uint8Array(n),car:new Uint8Array(n),bare:new Uint8Array(n)};
  const roof={x:0,z:0,ux:1,uz:0,long:10,short:7};
  assert.equal(groundVisible(g,roof),false);
  g.bare.fill(1);
  assert.equal(groundVisible(g,roof),true);
  g.tall.fill(1);
  assert.equal(groundVisible(g,roof),false);
});

test('an entirely green shared field cannot support a skinned infield',()=>{
  const tile=campus(()=>[80,120,64]);
  tile.imagery.ndvi=()=>.47;
  assert.equal(readDiamond(tile,{...item('pitch',-32,-32,32,32),sport:'baseball'}),null);
});

test('diagonal four-square neighbours survive partial imagery at a school boundary',()=>{
  const tile=campus((x,z)=>{
    const u=Math.abs(Math.abs(x-.25)-4),v=Math.abs(Math.abs(z-.25)-4);
    const ink=(x-.25)*(z-.25)>0 && u<=2.6 && v<=2.6 &&
      (Math.abs(u-Math.round(u/2.5)*2.5)<.12 || Math.abs(v-Math.round(v/2.5)*2.5)<.12);
    return ink?[151,151,151]:[128,128,128];
  });
  const sample=tile.imagery.color;
  const read=side=>findBlacktops({...tile,imagery:{...tile.imagery,
    color:(x,z,c)=>x*side>80?null:sample(x,z,c)},bounds:side>0?[-256,-128,0,128]:[0,-128,256,128]},[],[]);
  const left=read(1);
  assert.equal(left.length,1);
  assert.equal(left[0].paint.length,14);
  assert.deepEqual(read(-1),left);
});

test('the painted apron reaches grass but stops at a measured bed and a building',()=>{
  const tile=campus(x=>x<17?[135,135,135]:[75,122,76]);
  const bed=item('playground',-2,9,9,18);
  const [patch]=apron(tile,tile.vectors.grounds[0],[{x:0,z:0}],tile.vectors.nearBuildings.concat(bed));
  assert.ok(insideShape(14,30,patch));
  assert.ok(!insideShape(22,0,patch));
  assert.ok(!insideShape(0,13,patch));
  assert.ok(!insideShape(-25,5,patch));
  assert.match(patch.finish,/^recess@/);
});

test('a measured pair has one instance, with the canopy and collider sharing its id',()=>{
  const tile=campus(()=>[95,112,144]);
  tile.height=()=>1;
  const shape=item('playground',-7,-6.5,7,6.5);
  const deck=planPlayground({id:'deck',measured:true,frame:f.shift(0,0,7,6.5),shape,finish:'rubber-teal',home:[0,0],canopy:true});
  const {meshes,colliders,instances}=assemble([deck],tile);
  assert.deepEqual(instances.map(p=>[p.kind,p.count]),[['play.measuredTwin',1]]);
  assert.equal(colliders.length,1);
  assert.equal(meshes.length,1);
  assert.equal(meshes[0].parts[0].id,colliders[0].id);
  assert.ok(meshes[0].position.every(Number.isFinite));
  assert.equal(boundsOf(colliders[0].ring)[3],2.65);
});

function surveyBed() {
  const tile=campus((x,z)=>Math.hypot(x,z)<8?[185,159,130]:[86,119,76]);
  const n=96*96,g={bounds:tile.bounds,cols:96,rows:96,step:1,tall:new Uint8Array(n),car:new Uint8Array(n),bare:new Uint8Array(n)};
  tile.lidar={vehicles:g};
  tile.imagery.ndvi=(x,z)=>Math.hypot(x,z)<8?.04:.42;
  g.bare.fill(1);
  for (let x=45;x<=50;x++) for (let z=46;z<=49;z++) {
    g.car[x+96*z]=1;
    if (x%2===0 && z!==49) g.tall[x+96*z]=1;
  }
  return tile;
}

test('surveyed school grounds stop at road, fence and nearby homes, and need a roof',()=>{
  const tile=surveyBed(),v=tile.vectors;
  v.grounds=[];
  assert.deepEqual(findPlay(tile,[]),[]);
  tile.schools=[{x:-26,z:0}];
  assert.equal(findPlay(tile,[]).length,1);
  const line={points:[[-13,-40],[-13,40]],box:[-13,-40,-13,40]};
  v.roads=[line];
  assert.deepEqual(findPlay(tile,[]),[]);
  v.roads=[];v.barriers=[line];
  assert.deepEqual(findPlay(tile,[]),[]);
  v.barriers=[];v.nearBuildings.push(item('house',11,-8,23,8));
  assert.deepEqual(findPlay(tile,[]),[]);
  v.nearBuildings=[];
  assert.deepEqual(findPlay(tile,[]),[]);
});

test('a park point needs a measured surface and two height bands, even beside a path',()=>{
  const tile=surveyBed(),v=tile.vectors,g=tile.lidar.vehicles;
  v.grounds=[];
  v.places=[{x:20,z:10,category:'park',confidence:.9}];
  assert.equal(findPlay(tile,[]).length,1);
  const flat=surveyBed();
  flat.imagery.ndvi=()=>.04;
  flat.imagery.color=(x,z,c)=>{c[0]=185;c[1]=159;c[2]=130;return c;};
  assert.deepEqual(findPlay(flat,[]),[]);
  g.tall.fill(0);
  for (let x=46;x<50;x++) g.tall[x+96*45]=1;
  g.car.fill(0);
  for (let i=0;i<11;i++) g.car[46+i%4+96*(47+Math.floor(i/4))]=1;
  assert.deepEqual(findPlay(tile,[]),[]);
  const bare=surveyBed();
  bare.imagery.ndvi=()=>.46;
  assert.deepEqual(findPlay(bare,[]),[]);
});

test('a walk trims a safety apron without taking away a measured deck',()=>{
  const tile=surveyBed();
  tile.vectors.paths=[{points:[[-20,5],[20,5]]}];
  const [bed]=findPlay(tile,[]);
  assert.ok(bed.shape.outer.every(([x,z])=>z<=4.2));
  assert.equal(planPlayground(bed).counts.structure,1);
  tile.vectors.paths=[{points:[[-20,3],[20,3]]}];
  assert.deepEqual(findPlay(tile,[]),[]);
});

test('near a boundary the measured pad fits fully inside or is left out',()=>{
  const tile=surveyBed(),v=tile.vectors;
  v.grounds=[item('schoolyard',-40,-40,40,4.5)];
  const a=findPlay(tile,[]);
  assert.equal(a.length,1);
  assert.ok(a[0].shape.outer.every(([x,z])=>z<4.5));
  assert.deepEqual(findPlay({...tile,bounds:[0,-256,256,0]},[]).map(q=>q.shape),a.map(q=>q.shape));
  v.grounds=[item('schoolyard',-40,-40,40,1)];
  assert.deepEqual(findPlay(tile,[]),[]);
});

test('measured landing uses the original pad axis and one ground level on a slope',()=>{
  const frame=makeFrame(2,3,.6,.8,7,6),shape={outer:frame.rect(-7,-6,7,6),holes:[]};
  const plan=planPlayground({id:'two',measured:true,shape,frame,finish:'woodchips',home:[2,3]});
  const {instances,colliders}=assemble([plan],{bounds:[-48,-48,48,48],height:(x,z)=>.2*x+.1*z});
  assert.equal(instances.length,1);
  const [x,y,z,yaw]=instances[0].data;
  assert.ok(x===2 && z===3 && Math.abs(y-.7)<1e-6);
  assert.ok(Math.abs(Math.cos(yaw)-.6)<1e-6 && Math.abs(-Math.sin(yaw)-.8)<1e-6);
  assert.ok(Math.abs(colliders[0].y1-(y+1.25))<1e-6);
});
