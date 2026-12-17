import test from 'node:test';
import {districtStyle} from './style.js';

import assert from 'node:assert/strict';
import {Sink} from './mesh.js';
import {ringEdges} from './flat.js';
import {daylight} from './ground-storeys.js';
import {massesOf} from './parts-horizon.js';
import {seats} from './parts-stadium.js';
import {compactStoop} from './residential.js';
import {classify,massing} from './classify.js';
import {keepUpperFloors,settleFaces} from './blockface.js';
import {towerFinish} from './finishes.js';
import {towerBalconies,piers} from './highrise.js';
import {kindWall} from './parts-kinds.js';
import {WALL} from './style.js';

const colour=[.35,.32,.31],e=ringEdges([[0,-12],[36,-12],[36,0],[0,0]])[2];
const depths=m=>new Set([...m.position].filter((v,i)=>i%3===2).map(t=>Math.round(t*100)));

test('street trees and a ground-floor business do not flatten a mapped shop row',()=>{
  const side={street:{d:10,score:1,weight:1},green:.9,len:6,width:6,party:0,lot:false,nx:1,nz:0};
  const face={sides:[side],run:3,trade:1,chain:[]};
  const f={area:190,levels:4,near:{touching:2},zone:{commercial:true},height:22.3,
    lot:{parking:0},seen:{good:true,ridge:21},region:{}};
  const r={f,b:{kind:'commercial'},kind:'pad',face};
  keepUpperFloors(r);
  assert.equal(r.kind,'mainstreet');
  assert.equal(r.front,0);
  const shape=massing(r.kind,f,()=>0);
  assert.equal(shape.storeys,4);
  assert.equal(shape.height,22.3);
  for (const mod of [{f:{...f,levels:1}},{parts:[{}]},{face:{...face,run:1}},
    {face:{...face,sides:[{...side,street:null}]}},{biz:{fuel:true}}]) {
    const other={...r,kind:'pad',...mod};
    keepUpperFloors(other);
    assert.equal(other.kind,'pad');
  }
});

test('a measured commercial roof wins over a typical one-floor height',()=>{
  const f={region:{},levels:1,height:8.7,seen:{good:true,flat:true}};
  assert.equal(massing('retail',f,()=>0).height,8.7);
  assert.equal(massing('retail',{...f,seen:null},()=>0).height,5.4);
});

test('a missing row height follows similar connected homes with mapped floors only',()=>{
  const records=[0,3,3,4].map((levels,i)=>({
    b:{},kind:'rowhouse',front:0,
    f:{region:{},zone:{residential:true},area:i===3?350:105,x:i*7,z:0,kind:'terrace',levels,height:0,rowStoreys:2},
    face:{run:4,trade:0,sides:[{width:7,len:7,party:0,nx:1,nz:0,green:.2,street:{weight:1,score:1,d:8}}]}
  }));
  for (const r of records) r.face.chain=records;
  settleFaces(records);
  assert.equal(massing('rowhouse',records[0].f,()=>0).storeys,3);
  assert.equal(records[1].f.adjacentLevels,undefined);
  assert.equal(records[3].f.adjacentLevels,undefined);
});

test('level-only podium and two substantial roof steps still read at the horizon',()=>{
  const b={area:4000,box:[0,0,80,50],levels:12},parts=[{...b},...[160,100,50].map(area=>({area,box:[8,8,18,18],minLevel:12,levels:14}))];
  const model=massesOf({...b,parts});
  assert.deepEqual(model.map(m=>m.area),[4000,160,100]);
  assert.deepEqual(model.map(m=>m.height),[42.8,49.8,49.8]);
  assert.equal(parts[0].height,undefined);
  assert.equal(massesOf({...b,height:51})[0].height,51);
});

test('daylight shares grade samples, keeps level walls merged and steps on a slope',()=>{
  let reads=0;
  assert.equal(daylight(0,36,1,4,()=>{reads++;return 0;}).length,1);
  assert.equal(reads,9);
  const runs=daylight(0,36,3,4,t=>t*.07);
  assert.deepEqual(runs.map(r=>r.s0),[0,9,18,27]);
  assert.ok(runs.every(q=>q.k===0));
  const reverse=daylight(0,33,3,4,t=>-t*.08,9,11);
  assert.ok(reverse.length>1 && reverse.every(q=>q.s0%3===0));
});

test('a compact raised landing meets its stair colliders and stops before the curb',()=>{
  const build=yard=>{
    const sink=new Sink();
    compactStoop(sink,e,5,.75,()=>0,yard,colour,{surfaceAt:()=> 'path'});
    return sink.colliders;
  };
  const [landing,...steps]=build(1.75);
  assert.equal(landing.kind,'porch');
  assert.equal(landing.y1,.71);
  assert.equal(steps.length,3);
  assert.equal(landing.ring[2][1],steps[0].ring[0][1]);
  assert.ok(steps.every(s=>s.kind==='stairs' && s.ring.every(q=>q[1]<1.75)));
  assert.equal(build(1).length,0);
});

test('one residential wall varies stack depth without adding geometry or material packets',()=>{
  const sink=new Sink();
  towerBalconies(sink,e,4,3,4,{bay:3},()=>0);
  const meshes=sink.output().meshes;
  assert.equal(meshes.length,2);
  const reach=depths(meshes.find(m=>m.castShadow));
  assert.ok(reach.has(38) && reach.has(140));
  assert.ok(sink.counts().all<=4*4*38);
  const office=new Sink();
  piers(office,e,4,27,{bay:3,colour});
  assert.deepEqual(depths(office.output().meshes[0]),new Set([0,14,46]));
});

test('mapped cladding survives a regional palette including the adobe default',()=>{
  for (let id=0;id<24;id++) {
    const p={b:{id,facadeMaterial:'brick'},district:{adobe:true,group:'desert'},f:{},massing:{height:19}};
    const f=towerFinish(p);
    assert.equal(f.clad,1);
    assert.notEqual(f.style,3);
  }
});

test('stadium concourse lines up with the tier break and the concrete piers',()=>{
  const sink=new Sink(),s={y1:30,seating:{d0:3,d1:49,low:2}};
  seats.wall(sink,{s,e,s0:0,s1:e.len,y0:1,y1:29,ground:true,wall:{colour},seed:11,floor:1});
  const m=sink.output().meshes.find(m=>m.material==='bldgFacade');
  const [,h,width,packed]=m.extra.aFacade.array;
  assert.equal(packed,(48+10)*256+11);
  assert.equal(width,9);
  assert.ok(Math.abs(h-(2+(30-2-3.2)*.4+3.2))<.001);
  assert.equal(m.index.length,6);
});

test('a large boathouse and measured shed use the dry service side, leaving the water clear',()=>{
  assert.equal(classify({kind:'boathouse',area:500,len:36,wid:14,zone:{},road:{}}),'warehouse');
  const build=surface=>{
    const sink=new Sink(),tile={bounds:[-100,-100,100,100],height:()=>0,surfaceAt:()=>surface};
    kindWall(sink,{e,s0:0,s1:36,y0:0,y1:8,seed:4,floor:0,ground:true,grade:()=>0},
      {tile,p:{id:'shed',random:()=>.5,finish:{}},skin:{code:WALL.metal,colour},role:'rear',sub:e,use:'shed'});
    return sink.output();
  };
  assert.ok(build('hard').instances.some(m=>m.kind==='bldgDockGear'));
  assert.ok(!build('water').meshes.some(m=>m.material==='bldgOpening'));
});

test('dry basins retain pitched houses outside the plateau adobe belt',()=>{
  const district=(epa,biome='highdesert')=>districtStyle(0,0,{biome,epa},'new');
  for (const code of [10,12,13,18,20,24,80]) {
    assert.equal(district(code).flat,0);
    assert.equal(district(code).adobe,false);
  }
  assert.equal(district(22).adobe,true);
  assert.equal(district(22).flat,.5);
  assert.equal(district(81,'desert').flat,.1);
});
