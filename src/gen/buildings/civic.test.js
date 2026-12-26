import test from 'node:test';
import assert from 'node:assert/strict';
import {WALL} from './style.js';
import {site,rectangle,road} from '../../catalogue/existing/sample-site.js';
import {planBuildings,generateBuildings} from './index.js';

function branch(kind,name,width,year,facadeMaterial) {
  const t=site(),b={...rectangle(width,14),kind,height:4.5,levels:1,minHeight:0,year_built:year,facadeMaterial,name};
  t.vectors.buildings=t.vectors.nearBuildings=[b];
  t.vectors.roads=[road([[-90,-20],[90,-20]])];
  t.vectors.places=[{id:'meeting',name:'Chess Club',category:'community_center',confidence:.96,x:0,z:0}];
  t.buildingPlan=planBuildings(t);
  return t;
}

test('a public branch keeps its mapped name when another group meets inside',()=>{
  for (const [kind,name] of [['library','Public Library'],['post_office','City Post Office']]) {
    const t=branch(kind,name,25,1974),out=generateBuildings(t);
    assert.deepEqual(out.meta.errors,[]);
    assert.deepEqual(out.meta.signs.map(q=>q.text),[name]);
  }
});

test('mapped school has groups of classroom lights and keeps its school name',()=>{
  const t=branch('school','West High School',38,1972),out=generateBuildings(t);
  assert.deepEqual(out.meta.errors,[]);
  assert.deepEqual(out.meta.signs.map(q=>q.text),['West High School']);
  assert.ok(out.meshes.some(m=>m.material==='bldgOpening' && m.position.length>12*12));
});

test('a school warning needs a mapped zone, an exposed verge and an approach',()=>{
  for (const [marked,clear] of [[false,true],[true,false],[true,true]]) {
    const t=branch('school','West High School',38,1972);
    t.network={edges:[{streetTags:marked?{school_zone:'yes'}:{},points:[[-80,-22],[80,-22]],half:4,length:160}]};
    t.surfaceAt=(x,z)=>!clear && z<-15?'water':'ground';
    const out=generateBuildings(t);
    assert.deepEqual(out.meta.errors,[]);
    assert.equal(out.colliders.some(c=>c.kind==='pole' && c.z<-15),marked && clear);
  }
});

test('a paved school entrance fits paired doors without overlaying a mapped rack',()=>{
  const t=branch('school','Hill Elementary School',36,1972);
  t.surfaceAt=()=>'hard';
  const emit=()=>{t.space=null;t.buildingPlan=planBuildings(t);return generateBuildings(t);};
  const a=emit();
  t.vectors.landmarks=[{kind:'bicycle_parking',point:[7,-9]}];
  const b=emit();
  for (const out of [a,b]) assert.deepEqual(out.meta.errors,[]);
  const faces=out=>out.meshes.reduce((n,m)=>n+m.index.length,0);
  assert.ok(faces(a)>faces(b));
});

test('mapped walls take priority over regional school and church palettes',()=>{
  for (const kind of ['school','church']) for (const mat of ['stone','brick','stucco','block']) {
    const t=branch(kind,kind==='church'?'Union Church':'Union High School',30,1910,mat);
    const p=planBuildings(t).buildings[0];
    assert.equal((kind==='church'?p.finish.church:p.finish).code,WALL[mat]);
  }
});

test('the shelter of a low classroom block still carries the entrance name',()=>{
  const t=branch('school','Valley Primary School',30,1975);
  const b={...t.vectors.buildings[0],height:3.6,roofShape:'flat'};
  const u=site();
  u.vectors.buildings=u.vectors.nearBuildings=[b];
  u.vectors.roads=t.vectors.roads;
  u.buildingPlan=planBuildings(u);
  const out=generateBuildings(u);
  assert.deepEqual(out.meta.errors,[]);
  assert.deepEqual(out.meta.signs.map(q=>q.text),[b.name]);
});

import {schoolHall,schoolRows,classroomBay} from './classrooms.js';

test('the two-storey classroom street wall is distinct from a gym and a low connector',()=>{
  const p={kind:'school',b:{kind:'school',area:6900}},wing={y1:9.3,area:2900,span:50};
  assert.equal(schoolHall(p,wing,4.1,'side',38),false);
  assert.equal(schoolHall(p,{...wing,area:960},4.1,'front',24),false);
  assert.equal(schoolHall(p,{...wing,area:960},4.1,'rear',24),true);
  assert.deepEqual([4.1,6.9,9.3,12.4].map(schoolRows),[1,2,2,3]);
});

test('a two-storey brick school accents the centre bay only on the perimeter',()=>{
  const p={f:{area:3300},finish:{code:WALL.brick},reg:{box:[-39,-21,39,21],frame:{c:1,s:0,local:(x,z)=>[x,z]}}};
  const bay=(x,z,len,rows=2,year=2000)=>classroomBay(p,{nx:0,nz:1,at:()=>[x,z]},0,len,rows,year);
  assert.equal(bay(0,18,12),'centre');
  assert.equal(bay(-22,21,28),'wing');
  assert.equal(bay(0,0,10),'');
  assert.equal(bay(0,18,12,1),'');
  assert.equal(bay(0,18,12,2,1964),'');
});
