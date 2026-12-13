import {buildGarden} from './gardens.js';
import {Sink} from '../buildings/mesh.js';
import {inside} from '../buildings/poly.js';
import {exposedTables} from './flush.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {frame} from '../buildings/poly.js';
import {solid} from '../buildings/roof.js';
import {readRoofObjects,period} from './read.js';
import {largestRectangle,onRoof} from './beds.js';
import {readBands} from './read-rows.js';
import {fits,rectangle,bounds} from './geometry.js';
import {roofPieces} from './plan-roof.js';
import {planSites} from './sites.js';
import {readCanopy,canopyPieces} from './canopies.js';
import {skylightGrid} from './skylights.js';
import {Instancer} from '../../render/instancer.js';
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
test('mapped greenhouses produce glass bays, end doors and colliders on the ground as it lies',()=>{
  const t=tile(),p=building(30,12);p.kind='greenhouse';p.b.kind='greenhouse';t.buildingPlan.buildings=[p];
  planRooftop(t);const result=generateRooftop(t);
  assert.equal(result.meta.counts.gable,2);assert.equal(result.meta.counts.endDoor,2);
  assert.equal(result.colliders.filter(c=>c.kind==='roof.gable').length,2);assert.ok(!t.kitPads?.length);
  assert.ok(result.colliders.filter(q=>q.kind==='roof.gable').every(q=>q.y0<=0 && q.y1>2));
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
test('mapped rooftop footprints keep their own angle and extent across missing photo blocks',()=>{
  for (const im of [null,survey(()=>null)]) {
    const p=building(50,38),t=tile(im),angle=.54,outer=rectangle(5,0,10,4,angle);
    p.kind='warehouse';p.finish={};p.massing={height:9,storeys:1};
    t.buildingPlan.buildings=[p];t.vectors.nearBuildings=[p.b];
    t.vectors.sites=[{kind:'solar',type:'area',cls:'generator',outer,holes:[],box:bounds(outer)}];
    planRooftop(t);
    const [q]=p.roofObjects;
    assert.equal(q.type,'solar');
    assert.ok(Math.abs(Math.sin(q.angle-angle))<1e-8);
    assert.ok(Math.abs(q.w*q.d-40)<1e-6);
    const pieces=roofPieces(t,p,[{outer:p.reg.ring,holes:[],y:8,slope:0}]);
    assert.ok(pieces.some(a=>a.table));
  }
});
test('a school solar bank follows its mapped gable, leaving the ridge clear with no imagery',()=>{
  const t=tile(),p=building(26,16),outer=rectangle(0,4,10,5);
  Object.assign(p,{kind:'school',front:1,finish:{},massing:{height:10,storeys:2}});
  Object.assign(p.b,{roofShape:'gabled',roofHeight:2,height:10,levels:2});
  t.buildingPlan.buildings=[p];t.vectors.nearBuildings=[p.b];
  t.vectors.sites=[{kind:'solar',type:'area',cls:'generator',outer,holes:[],box:bounds(outer)}];
  planRooftop(t);
  const pieces=roofPieces(t,p);
  assert.ok(pieces.length);
  for (const part of pieces) {
    assert.ok(part.table && part.z-part.d/2>0 && part.z+part.d/2<8);
    assert.ok(Math.abs(part.y-(.12+10-.25*part.z+.09))<.01);
  }
});
test('only explicitly rooftop point features can stand on a deck without a photo',()=>{
  for (const location of ['roof','ground',undefined]) {
    const p=building(),t=tile();p.kind='warehouse';p.finish={};p.massing={height:9,storeys:1};
    t.buildingPlan.buildings=[p];
    t.vectors.sites=[{id:'pad',kind:'air',type:'point',cls:'helipad',point:[0,0],box:[0,0,0,0],raw:{location}}];
    planRooftop(t);
    assert.equal(p.roofObjects?.[0].type,location==='roof'?'helipad':undefined);
  }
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
    const instances=[...e.preview({}).instances,...e.options.filter(o=>o.key==='curb').flatMap(o=>e.preview({curb:o.max}).instances),...e.options.filter(o=>o.type==='choice').flatMap(o=>o.choices.flatMap(c=>e.preview({[o.key]:c.value}).instances))];assert.ok(instances.length,e.id);
    for (const p of instances) {assert.ok(kinds[p.kind]>0 && kinds[p.kind]<=700,p.kind);cover.add(p.kind);assert.ok([p.x,p.y,p.z,p.yaw,...p.scale].every(Number.isFinite));}
  }
  assert.deepEqual([...cover].sort(),Object.keys(kinds).sort());assert.equal(new Set(rooftop.map(p=>p.id)).size,rooftop.length);
});

test('mapped carports replace their whole cover, including the sections on the neighbouring tile',()=>{
  const p=building(46,11);p.kind='canopy';p.id='cover';
  const t=tile(survey((x,z)=>Math.abs(z)<5.5?[52,65,87]:[169,167,161]));
  const rows=readCanopy(t,p,[]);assert.ok(rows.length>5);
  assert.ok(rows.reduce((a,q)=>a+q.w*q.d,0)>46*11*.90);
  for (const q of canopyPieces(t,rows,6.2).filter(p=>p.table)) assert.ok(Math.abs(q.y+q.h/2-6.2)<1e-6);
  const parts=canopyPieces(t,rows,6.2).map(q=>({...q,owner:'b:cover'}));
  const owner={...t,bounds:[-64,-64,0,64]};
  const other={...t,bounds:[0,-64,64,64],buildingPlan:{buildings:[{...p,owned:false}],frontage:[]}};
  planRooftop(other);assert.deepEqual(generateRooftop(other).instances,[]);
  {
    const out=assembleRooftop(owner,parts);
    assert.equal(out.colliders.length,parts.length);
    assert.ok(out.instances.some(packet=>Array.from({length:packet.count},(_,i)=>packet.data[12*i]).some(x=>x>0)));
    assert.ok(out.instances.length);assert.ok(out.colliders.every(c=>c.id==='b:cover'));
    const inst={tiles:new Map([['tile',out.instances]]),dirty:new Set(),fresh:new Set()};
    for(const c of out.colliders) Instancer.prototype.hideWithin.call(inst,'tile',c);
    for(const p of out.instances) for(let i=0;i<p.count;i++) assert.equal(p.data[i*12+5],0);
  }
  assert.deepEqual(readCanopy(tile(survey(()=>[119,118,116])),p,[]),[]);
});

test('a sedum outline retains a bare service path through its middle',()=>{
  const p=building(54,36),garden=(x,z)=>Math.abs(x)<21 && Math.abs(z)<12 && Math.abs(x)>1.2;
  const t=tile(survey((x,z)=>garden(x,z)?[152,154,119]:[189,184,180],(x,z)=>garden(x,z)?.14:.02));
  const beds=readRoofObjects(t,p).filter(q=>q.type==='green');
  assert.equal(beds.length,2);assert.ok(beds.every(b=>Math.abs(b.x)>8));
});
test('a two-dimensional skylight grid admits weak peaks and rejects a smooth membrane',()=>{
  const p=building(112,86);p.kind='warehouse';
  const t=tile(survey((x,z)=>{const light=Math.abs(x/10-Math.round(x/10))<.08 && Math.abs(z/11-Math.round(z/11))<.12?157:141;return [light,light,light];}));
  assert.ok(skylightGrid(t,p,[]).length>45);
  assert.deepEqual(skylightGrid(tile(survey(()=>[157,157,157])),p,[]),[]);
});

test('flush arrays yield to a higher detail roof inside the planned plane',()=>{
  const p={flush:true,x:0,z:0,w:2,d:2,h:1,y:4.09,angle:0};
  const buf={p:[-2,5,-2, 2,5,-2, 2,3,2, -2,3,2, .25,5,.25, .35,5,.25, .35,5,.35],
    i:[0,1,2,0,2,3,4,5,6],indices:6};
  assert.deepEqual(exposedTables([p],buf,0),[p]);
  buf.indices=9;
  assert.deepEqual(exposedTables([p],buf,0),[]);
  const row={...p,w:3,cols:3,kind:'roof.table1x3Mono'};
  const cells=exposedTables([row],buf,0);
  assert.equal(cells.length,2);
  assert.ok(cells.every(q=>q.kind==='roof.table1x1Mono' && Math.abs(q.x)===1));
});

test('a repeated skylight field crosses the owner boundary and stops at missing photography',()=>{
  const p=building(112,86);p.kind='warehouse';
  const im=survey((x,z)=>{
    if (x>32) return null;
    const bright=Math.abs(x/10-Math.round(x/10))<.085 && Math.abs(z/11-Math.round(z/11))<.12;
    return bright?[167,169,168]:[143,144,142];
  });
  const marks=skylightGrid({...tile(im),bounds:[-64,-64,0,64]},p,[]);
  assert.ok(marks.some(q=>q.x>25));
  assert.ok(marks.every(q=>q.x<32));
});

test('an elevated glazed penthouse excludes planting from both its cap and the deck under it',()=>{
  const p=building(46,40),box=rectangle(0,0,9,9),base=p.reg.ring;
  p.parts={solids:[{ring:base,box:bounds(base),area:1840,y1:8},{ring:box,box:bounds(box),area:81,y1:12,roofMat:'glass'}]};
  p.exposedDecks=[{outer:base,holes:[],y:7.3},{outer:box,holes:[],y:11.3}];
  p.roofObjects=[{type:'green',shape:{outer:base,holes:[]},finish:1}];
  const sink=new Sink();buildGarden(sink,p,tile());
  const buf=sink.buf('bldgRoof');assert.ok(buf.indices>0);
  for (let i=0;i<buf.indices;i+=3) {
    const triangle=Array.from(buf.i.slice(i,i+3),k=>[buf.p[k*3],buf.p[k*3+2]]);
    assert.ok(!inside(0,0,triangle) && !inside(2,1,triangle));
    assert.ok(buf.p[buf.i[i]*3+1]<8);
  }
});

test('a bed is straight, broad and alive; crowns and lawns leaning over the edge, shade and red gravel are none',()=>{
  const p=building(54,36),beds=(at,nd)=>readRoofObjects(tile(survey(at,nd)),p).filter(q=>q.type==='green');
  const bed=(x,z)=>Math.abs(x)<14 && z>2 && z<11,leaf=(x,z)=>z>12+2*Math.sin(x*.8);
  const one=beds((x,z)=>bed(x,z)?[150,155,92]:[189,184,180],(x,z)=>bed(x,z)?.14:.02);
  assert.equal(one.length,1);assert.equal(one[0].shape.outer.length,4);assert.notEqual(one[0].finish,2);
  assert.ok(Math.abs(one[0].x)<2 && Math.abs(one[0].z-6.5)<2);
  assert.deepEqual(beds((x,z)=>leaf(x,z)?[92,118,70]:[189,184,180],(x,z)=>leaf(x,z)?.34:.02),[]);
  assert.deepEqual(beds((x,z)=>bed(x,z)?[40,62,120]:[189,184,180],(x,z)=>bed(x,z)?.4:.02),[]);
  assert.deepEqual(beds((x,z)=>bed(x,z)?[150,112,88]:[189,184,180],(x,z)=>bed(x,z)?.2:.02),[]);
});

test('a bed the laser survey puts under crowns, on the ground or across a step is let go',()=>{
  const bed={shape:{outer:rectangle(0,0,20,8)},x:0,z:0},p={b:{id:'b'}},grid=y=>({x0:-20,z0:-20,step:2,cols:20,rows:20,y:Float32Array.from({length:400},(_,i)=>y(i%20))});
  const at=(y,canopies=[])=>onRoof(bed,{rawHeight:()=>0,lidar:{canopies,roofs:{b:{cells:grid(y)}}}},p);
  assert.ok(at(()=>9));assert.ok(!at(()=>.4));assert.ok(!at(x=>x<10?4:9));
  assert.ok(!at(()=>9,[{x:2,z:1,radius:4,area:50}]));assert.ok(onRoof(bed,{rawHeight:()=>0},p));
});

test('the largest rectangle of a mask',()=>{
  const set=Uint8Array.from('001111000001111000001111000011111100'.slice(0,36),Number),r=largestRectangle(set,9,[0,0,8,3],2);
  assert.ok(r && r.n>=9);
  for (let z=r.z0;z<=r.z1;z++) for (let x=r.x0;x<=r.x1;x++) assert.equal(set[z*9+x],1);
  assert.equal(largestRectangle(new Uint8Array(36),9,[0,0,8,3],2),null);
});
