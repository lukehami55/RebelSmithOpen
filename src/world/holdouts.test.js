import test from 'node:test';
import assert from 'node:assert/strict';
import {tileBounds,HALO,TILE,DEM_STEP,latticeSampler} from '../data/tile-source.js';
import {extent} from '../data/geography.js';
import {regionAt} from '../core/region.js';
import {generateGround} from '../gen/ground/index.js';
import {planBuildings} from '../gen/buildings/plan.js';
import {buildSurfaceIndex,sampleSurface} from './surface-index.js';
import {createEvidence} from './feature-evidence.js';
import {provenanceOf} from './provenance.js';
import {concrete} from '../gen/ground/lots/finish.js';
import {readFields} from '../gen/rural/read-field.js';

// A synthetic site away from the replay coordinates. Each invocation has a
// separate DEM, vectors and plans, including a building owned only on the west.
function site(tx) {
  const bounds=tileBounds(tx,0),padded=bounds.map((v,i)=>v+(i<2?-HALO:HALO));
  const side=(TILE+2*HALO)/DEM_STEP+1,heights=new Float32Array(side*side);
  const far=(x,z)=>102+.004*x-.02*Math.max(0,z-130)-Math.max(0,7-Math.abs(x)*.3)*Math.max(0,1-Math.abs(z-30)/20);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) heights[j*side+i]=far(padded[0]+i*DEM_STEP,padded[1]+j*DEM_STEP);
  const dem={bounds:padded,side,step:DEM_STEP,heights};
  const line=(id,points,extra)=>({id,points,box:extent(points),link:false,cls:'secondary',level:0,bridge:false,oneway:0,service:'',name:'',...extra});
  const polygon=(id,kind,w,n,e,s)=>({id,kind,box:[w,n,e,s],outer:[[w,n],[e,n],[e,s],[w,s]],holes:[],area:(e-w)*(s-n)});
  const b={...polygon('annex','office',-17,100,12,119),height:12,levels:3,minHeight:0,part:false};
  const empty='streams woods land zones pitches pools playgrounds grounds farmland wetland sand golf crossings stops signals treeRows landmarks trees places addresses'.split(' ');
  const vectors={...Object.fromEntries(empty.map(k=>[k,[]])),nearBuildings:[b],buildings:tx<0?[b]:[],built:[b],
    roads:[line('west',[[-200,25],[-51,29]]),line('ramp',[[-51,29],[49,31]],{bridge:true,level:1,link:true}),
      line('east',[[49,31],[200,35]]),line('aisle',[[-46,151],[46,151]],{cls:'service',service:'parking_aisle'})],
    rails:[line('freight',[[-200,57],[40,64],[180,65]],{kind:'standard_gauge'})],
    paths:[line('greenway',[[-180,79],[160,83]],{cls:'path',surface:'gravel',width:3})],
    parking:[polygon('market','parking',-52,134,52,169)],water:[polygon('inlet','lake',-48,202,48,246)]};
  return {key:tx+',0',tx,tz:0,bounds,padded,dem,rawHeight:latticeSampler(dem),far,vectors,seed:13,imagery:null,
    origin:{centerLat:45,centerLon:-93,mPerDegLat:111000,mPerDegLon:78800},region:regionAt(45,-93)};
}

function build(tx) {
  const t=site(tx);
  // No visit key, so the global lot-plan cache cannot supply the other
  // tile's answer. fixedOf uses this site's common local coordinates.
  delete t.origin;
  t.buildingPlan=planBuildings(t);
  const out=generateGround(t),packets=out.meshes.filter(Boolean);
  const ground={bounds:t.bounds,index:buildSurfaceIndex(packets,t.bounds),packets};
  const sample=z=>sampleSurface(ground,tx<0?-.01:.01,z);
  const roof=t.buildingPlan.byId.get('annex');
  const rail=t.railPlan.tracks[0].list.filter(p=>Math.abs(p.x)<12).map(p=>[p.x,p.z,p.y]);
  const stalls=[];
  const a=out.meta.lotStalls;
  for (let i=0;i<a.length;i+=10) if (Math.abs(a[i])<12) stalls.push([a[i],a[i+1],a[i+6]]);
  const parked=out.instances.find(p=>p.kind==='car.parked')?.data;
  return {owned:roof.owned,roof:[roof.reg.ring,roof.massing,t.buildingPlan.frontage[0].door],parked,
    rail,stalls,plan:out.meta.decisions['lot|m:market'],samples:[30,63,81,151,195,199,201,203,208,220].map(sample)};
}

test('independent tiles in either order agree on shared structures and grades',()=>{
  const west=build(-1),east=build(0);
  assert.deepEqual(build(0),east);
  assert.deepEqual(build(-1),west);
  assert.ok(west.owned && !east.owned);
  assert.ok(west.roof[2] && Number.isFinite(west.roof[2].x));
  assert.ok(west.parked?.length && east.parked?.length);
  assert.deepEqual(west.roof,east.roof);
  assert.ok(west.rail.length>4);
  assert.deepEqual(west.rail,east.rail);
  assert.ok(west.plan && west.stalls.length && east.stalls.length);
  assert.equal(west.plan,east.plan);
  const row=[...west.stalls,...east.stalls].filter(p=>Math.abs(p[1]-west.stalls[0][1])<.1).sort((a,b)=>a[0]-b[0]);
  const edge=row.findIndex(p=>p[0]>=0);
  assert.ok(edge>0 && Math.abs(row[edge][0]-row[edge-1][0]-row[edge][2])<.01);
  assert.deepEqual(west.samples.slice(0,4).map(p=>p.surface),['deck','ballast','trail','lot']);
  assert.ok(west.samples.some(p=>p.surface.startsWith('bed')));
  west.samples.forEach((a,i)=>{
    const b=east.samples[i];
    assert.equal(a.surface,b.surface);
    assert.ok(Math.abs(a.y-b.y)<.025,`${a.surface} ${a.y} vs ${b.y}`);
  });
});

test('removing photos, crop labels and height observations independently changes only the supported inference',()=>{
  function visit(missing) {
    const tile=site(-1);
    const lot=tile.vectors.parking[0];
    tile.vectors.farmland=[{...lot,id:'crop',kind:'farmland',outer:[[-230,90],[-80,90],[-80,180],[-230,180]],box:[-230,90,-80,180]}];
    if (missing!=='imagery') tile.imagery={color:(x,z,out=[0,0,0])=>out.fill(230),ndvi:()=>0};
    if (missing!=='labels') tile.cdl={of:()=>({crop:'corn',share:.94})};
    if (missing!=='height') tile.lidar={year:2018,roofs:{annex:{points:250,confidence:.92,flat:true,ground:102,eave:6,ridge:6,planes:[]}}};
    tile.evidence=createEvidence({imagery:tile.imagery,coarse:new Map(),shapes:new Map(),height:tile.far});
    tile.buildingPlan=planBuildings(tile);
    tile.ruralFieldDecisions=readFields(tile).out;
    const pale=concrete(lot,tile.evidence,tile);
    const records=provenanceOf(tile);
    return {pale,lot:records['lot|market'],roof:records['roof|annex'],field:records['field|crop|-230,90,-80,180']};
  }
  const all=visit(),blind=visit('imagery'),unlabelled=visit('labels'),flat=visit('height');
  assert.ok(all.pale && !blind.pale);
  assert.equal(all.lot.source,'imagery');
  assert.equal(all.field.source,'crop labels');
  assert.equal(unlabelled.field,undefined);
  assert.equal(blind.field.source,all.field.source);
  assert.equal(blind.field.appearance.source,'fallback');
  assert.deepEqual(unlabelled.roof,all.roof);
  assert.deepEqual(flat.lot,all.lot);
  assert.equal(all.roof.surveyYear,2018);
  assert.ok(all.roof.conflict && all.roof.confidence==='low');
  assert.equal(flat.roof.source,'map');
  assert.equal(flat.roof.surveyYear,null);
});
