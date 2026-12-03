import test from 'node:test';
import assert from 'node:assert/strict';
import {frame} from '../buildings/poly.js';
import {solid} from '../buildings/roof.js';
import {readRoofObjects,period} from './read.js';
import {readBands} from './read-rows.js';
import {fits,rectangle,bounds} from './geometry.js';
import {roofPieces} from './plan-roof.js';
import {planSites} from './sites.js';
import {parkingArrays} from './parking.js';
import {planRooftop,generateRooftop} from './index.js';
import {assembleRooftop,groundPieces} from './assemble.js';
import {hospitalMark} from './read-helipad.js';
import {createRooftopPrototypes} from './pieces.js';
import {rooftop} from '../../catalogue/rooftop.js';

const flat=()=>0;
const tile=(im=null)=>({imagery:im,bounds:[-64,-64,64,64],rawHeight:flat,height:flat,region:{biome:'desert'},surfaceAt:()=> 'ground',clearance:()=>12,
  vectors:{sites:[],nearBuildings:[],pitches:[],parking:[],farmland:[]},buildingPlan:{buildings:[],frontage:[]}});
function building(w=40,d=28) {
  const f=frame(0,0,0),ring=rectangle(0,0,w,d);
  return {reg:{...f,frame:f,local:ring,box:bounds(ring),ring,orthogonal:true},b:{outer:ring,holes:[],box:bounds(ring),area:w*d},f:{area:w*d,zone:{}},seed:1};
}
const survey=(fn,ndvi=()=>.01)=>({color:fn,ndvi});
test('a compact blue table needs a brighter roof collar, low NDVI and straight edges',()=>{
  const p={...building(),design:{}},im=survey((x,z)=>Math.abs(x)<4 && Math.abs(z)<2?[40,53,75]:[169,159,148]);
  const shapes=readRoofObjects(tile(im),p);assert.equal(shapes.length,1);assert.equal(shapes[0].type,'solar');
  assert.ok(Math.abs(shapes[0].x)<.65 && Math.abs(shapes[0].w-8)<1);
  for (const neg of [survey(()=>[47,49,52]),survey(()=>[62,66,81]),survey(()=>[52,143,173]),survey(()=>[50,108,82]),
    survey(im.color,()=>.51),survey((x,z)=>x<1?[46,57,82]:[165,160,145])]) assert.deepEqual(readRoofObjects(tile(neg),p),[]);
});
test('repeated black mono tables on a flat roof retain their module colour',()=>{
  const p=building(52,40);
  const im=survey((x,z)=>Math.abs(x)<7.5 && [-6,0,6].some(v=>Math.abs(v-z)<1.6)?[51,52,52]:[165,161,157]);
  const solar=readRoofObjects(tile(im),p).filter(q=>q.type==='solar');assert.equal(solar.length,3);assert.ok(solar.every(q=>!q.blue));
});
test('flat-roof fixtures use repeated observations and a measured raised plane',()=>{
  const p=building(52,44),im=survey((x,z)=>{
    if ([-12,0,12].some(u=>Math.abs(u-x)<1.05) && Math.abs(z+8)<.96) return [234,236,233];
    if (Math.abs(x-4)<1.8 && Math.abs(z-7)<1.2) return [105,107,109];
    return [166,165,163];
  });
  p.obs={eave:7,planes:[{a:0,b:0,c:8.2,area:9,pitch:0,poly:rectangle(4,7,3.8,2.6)}]};
  const q=readRoofObjects(tile(im),p);
  assert.equal(q.filter(p=>p.type==='skylight').length,3);
  assert.ok(q.some(p=>p.type==='hvac' && Math.abs(p.bump-1.2)<.01));
  assert.ok(!q.some(p=>p.type==='solar'));
});
test('periodic field bands need repeated gaps, colour and agreement across the row',()=>{
  assert.equal(period(Array.from({length:54},(_,i)=>i%6<3?1:0)),6);
  const v=readBands(survey((x,z)=>Math.abs((z+1000)%7)<3?[45,60,81]:[155,140,105]),0,0,[0,Math.PI/2]);
  assert.ok(v?.confidence>.8);assert.equal(v.angle,0);assert.equal(v.pitch,7);
  for (const fn of [()=>[45,60,81],(x,z)=>z>0?[45,60,81]:[151,143,108],()=>[43,152,175],()=>[60,68,62]]) assert.equal(readBands(survey(fn),0,0,[0,Math.PI/2]),null);
});
test('a flush array follows the generated plane and leaves the ridge and eave clear',()=>{
  const p=building(18,14);p.kind='house';p.design={solids:[solid({rect:[-9,-7,9,7],type:'gable',axis:'u',slope:.5,eave:3})]};
  p.roofObjects=[{type:'solar',x:0,z:3.9,w:7.4,d:2.8,angle:0,blue:true}];
  const out=roofPieces(tile(),p);assert.ok(out.length);assert.ok(out.every(p=>p.table));
  for (const q of out) {
    assert.ok(q.z-q.d/2>0 && q.z+q.d/2<7);assert.ok(Math.abs(q.h/q.d-.5)<.0001);
    assert.ok(Math.abs(q.y-(.14+3+.5*(7-q.z)+.09))<.01);
  }
});
test('four-corner containment catches courtyard holes and concave bites',()=>{
  assert.equal(fits(0,0,10,6,0,rectangle(0,0,18,14),[rectangle(1,.5,1,1)]),false);
  assert.equal(fits(0,0,6,6,0,[[-6,-6],[6,-6],[6,6],[1,6],[1,0],[-1,0],[-1,6],[-6,6]]),false);
});
test('mapped farm has long tables, an inverter and perimeter spans, with half-open piece ownership',()=>{
  const t=tile(),outer=rectangle(0,0,112,70);t.vectors.sites=[{id:'farm',kind:'solar',type:'area',cls:'plant',outer,holes:[],box:bounds(outer)}];
  const run=b=>{const a={...t,bounds:b};const plan=planSites(a),parts=groundPieces(a,plan);return assembleRooftop(a,parts);};
  const l=run([-64,-64,0,64]),r=run([0,-64,64,64]),all=run(t.bounds);
  assert.ok(all.instances.some(p=>p.kind.startsWith('roof.table2x24')));assert.ok(all.meta.counts.inverter);assert.ok(all.meta.counts.fence);
  const inst=p=>p.instances.reduce((n,q)=>n+q.count,0);
  assert.equal(inst(l)+inst(r),inst(all));assert.equal(new Set([...l.colliders,...r.colliders].map(p=>p.id)).size,all.colliders.length);
  t.surfaceAt=()=> 'road';assert.deepEqual(groundPieces(t,planSites(t)),[]);
});
test('three consecutive stalls support a high canopy on their boundaries',()=>{
  const t=tile(survey((x,z)=>Math.abs(z)<2.5?[48,60,82]:[143,140,133]));t.surfaceAt=()=> 'parking';
  t.parking={stalls:[-2.7,0,2.7].map(x=>({x,z:0,ux:1,uz:0,fx:0,fz:1,depth:5.1,pitch:2.7})),lamps:[]};
  const output=parkingArrays(t,[]);assert.equal(output.filter(q=>q.table).length,1);
  assert.equal(output.filter(q=>q.post).length,2);assert.ok(output[0].y-output[0].h/2>2.7);
  t.imagery=survey(()=>[47,49,53]);assert.deepEqual(parkingArrays(t,[]),[]);
});
test('mapped greenhouses produce glass bays, end doors and colliders on the graded pad',()=>{
  const t=tile(),p=building(30,12);p.kind='greenhouse';p.b.kind='greenhouse';t.buildingPlan.buildings=[p];
  planRooftop(t);const result=generateRooftop(t);
  assert.equal(result.meta.counts.gable,2);assert.equal(result.meta.counts.endDoor,2);
  assert.equal(result.colliders.filter(c=>c.kind==='roof.gable').length,2);assert.ok(t.kitPads.length);
  assert.ok(result.colliders.every(q=>q.y0<=0 && q.y1>2));
});
test('a chlorophyll-positive bed, turquoise pool and adjacent apartment paving produce distinct observations',()=>{
  const p=building(50,40);p.kind='apartment';p.b.kind='apartments';p.finish={residential:true};
  const im=survey((x,z)=>Math.abs(x-10)<4 && Math.abs(z)<3?[61,142,162]:Math.abs(x+9)<5 && Math.abs(z)<4?[65,108,58]:[159,148,129],
    (x,z)=>Math.abs(x+9)<5 && Math.abs(z)<4?.48:.01);
  const t=tile(im);t.buildingPlan.buildings=[p];planRooftop(t);
  for (const type of ['pool','green','terrace']) assert.ok(p.roofObjects.some(q=>q.type===type),type);
  const other={...p,owned:false};delete other.roofObjects;
  const t2=tile(im);t2.buildingPlan.buildings=[other];planRooftop(t2);
  assert.equal(other.roofObjects,undefined);
});
test('a mapped ground helipad does not produce rooftop equipment',()=>{
  const t=tile();t.vectors.sites=[{id:'pad',kind:'air',type:'point',cls:'helipad',point:[5,5],box:[5,5,5,5]}];planRooftop(t);
  assert.deepEqual(generateRooftop(t).instances,[]);
});
test('hospital marking needs a contrasting H surrounded by a painted circle',()=>{
  const p=building(42,42);p.b.kind='hospital';
  const im=survey((x,z)=>{
    const h=Math.abs(Math.abs(x)-2)<.65 && Math.abs(z)<3.2 || Math.abs(z)<.65 && Math.abs(x)<2.2;
    return h || Math.abs(Math.hypot(x,z)-8.45)<.65?[238,237,233]:[93,93,90];
  });
  assert.ok(hospitalMark(tile(im),p));
  assert.equal(hospitalMark(tile(survey(()=>[235,235,235])),p),null);
  p.b.kind='office';assert.equal(hospitalMark(tile(im),p),null);
});
test('overlapping survey fragments for one solar site emit each table only once',()=>{
  const t=tile(),shape=(x,w)=>{const outer=rectangle(x,0,w,52);return {kind:'solar',type:'area',id:'shared',cls:'generator',outer,holes:[],box:bounds(outer)};};
  t.vectors.sites=[shape(0,104)];const whole=planSites(t).panels;
  t.vectors.sites=[shape(-20,64),shape(20,64)];const fragments=planSites(t).panels;
  assert.deepEqual(fragments.map(q=>[q.x,q.z]),whole.map(q=>[q.x,q.z]));
});
test('all catalogue entries preview registered, budgeted geometry without Three in the worker recipe',()=>{
  const kinds=createRooftopPrototypes({make:g=>g.index.count/3}),cover=new Set();
  for (const e of rooftop) {
    const {instances}=e.preview({});assert.ok(instances.length,e.id);
    for (const p of instances) {assert.ok(kinds[p.kind]>0 && kinds[p.kind]<=700,p.kind);cover.add(p.kind);assert.ok([p.x,p.y,p.z,p.yaw,...p.scale].every(Number.isFinite));}
  }
  assert.deepEqual([...cover].sort(),Object.keys(kinds).sort());assert.equal(new Set(rooftop.map(p=>p.id)).size,rooftop.length);
});
