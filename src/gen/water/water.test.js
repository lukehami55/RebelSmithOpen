import test from 'node:test';
import assert from 'node:assert/strict';
import {generateGround} from '../ground/index.js';
import {latticeSampler,TILE,HALO,DEM_STEP} from '../../data/tile-source.js';
import {createWaterQuery} from '../../world/water-query.js';
import {buildSurfaceIndex,sampleSurface} from '../../world/surface-index.js';
import {boundsOf} from '../recreation/geometry.js';
import {kindOf,CODE} from './kinds.js';
import {waterLevels} from './levels.js';
import {channelRuns} from './lines.js';
import {planWater} from './plan.js';
import {fallsOf} from './falls.js';
import {shoreClass} from './shore.js';
import {classifyWater} from './tone.js';
import {seeDock} from './docks.js';
import {generateWater} from './generate.js';
import {poolShell} from './pools.js';
import {planShore} from '../rural/plan-shore.js';
import {minorGround} from '../rural/grade.js';

const empty=['streams','woods','land','zones','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees','rails','places','addresses'];
function tile(tx,tz,height,{water=[],roads=[],buildings=[],streams=[],imagery=null}={}) {
  const bounds=[tx*TILE,tz*TILE,(tx+1)*TILE,(tz+1)*TILE],padded=[bounds[0]-HALO,bounds[1]-HALO,bounds[2]+HALO,bounds[3]+HALO],side=(TILE+2*HALO)/DEM_STEP+1,heights=new Float32Array(side*side);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) heights[j*side+i]=height(padded[0]+i*DEM_STEP,padded[1]+j*DEM_STEP);
  const dem={bounds:padded,side,step:DEM_STEP,heights};
  return {key:`${tx},${tz}`,tx,tz,bounds,padded,seed:1,region:{biome:'midwest',arid:false,lon:-93,lat:45},dem,rawHeight:latticeSampler(dem),imagery,
    vectors:{roads,paths:[],parking:[],water,buildings,nearBuildings:buildings,built:buildings.map(b=>({box:b.box,area:b.area})),...Object.fromEntries(empty.map(k=>[k,[]])),streams}};
}
const body=(kind,outer,holes=[])=>({kind,outer,holes,box:boundsOf(outer)});
const circle=(x,z,r,n=40)=>Array.from({length:n},(_,i)=>[x+Math.cos(i/n*6.2832)*r,z+Math.sin(i/n*6.2832)*r]);
// A round lake, flattened by the survey, in gently sloping land.
const LEVEL=100,lakeGround=(x,z)=>{const d=Math.hypot(x-256,z-128)-90;return d<0?LEVEL:LEVEL+.2+Math.min(6,d*.09)+Math.sin(x/40)*.1;};
const lake=body('lake',circle(256,128,90));
function worldOf(tiles) {
  const list=tiles.map(t=>{const out=generateGround(t),extra=generateWater(t),meshes=[...out.meshes,...extra.meshes].filter(Boolean);return {...t,packets:meshes,index:buildSurfaceIndex(meshes,t.bounds),meta:{...out.meta,water:extra.meta},colliders:[...out.colliders,...extra.colliders],instances:extra.instances};});
  const world={tileAt:(x,z)=>list.find(t=>x>=t.bounds[0] && x<t.bounds[2] && z>=t.bounds[1] && z<t.bounds[3]) ?? null,groundAt(x,z,y) {const t=world.tileAt(x,z);return t?sampleSurface(t,x,z,y):null;},list};
  return world;
}

test('map classes become kinds by what they are and how large',()=>{
  assert.equal(kindOf(body('lake',circle(0,0,20))),'pond');
  assert.equal(kindOf(body('water',circle(0,0,200))),'lake');
  assert.equal(kindOf(body('ocean',circle(0,0,20))),'ocean');
});

test('a lake is level, has a bed beneath all of it, and agrees across a seam',()=>{
  const world=worldOf([tile(0,0,lakeGround,{water:[lake]}),tile(1,0,lakeGround,{water:[lake]})]),query=createWaterQuery(world);
  for (let a=0;a<6.28;a+=.4) for (const r of [10,45,70,86]) {
    const x=256+Math.cos(a)*r,z=128+Math.sin(a)*r,w=query.waterAt(x,z);
    assert.ok(w,`water at ${x},${z}`);
    assert.ok(Math.abs(w.y-LEVEL)<.02,`level ${w.y}`);
    assert.ok(world.groundAt(x,z,LEVEL-.02).y<LEVEL);
    assert.equal(w.kind,'lake');
  }
  assert.ok(query.waterAt(256,128).depth>3.5);
  assert.equal(query.waterAt(256,128+97),null);
  for (let z=50;z<206;z+=7) {
    const a=query.waterAt(255.9,z),b=query.waterAt(256.1,z);
    assert.ok(Math.abs(a.y-b.y)<.01 && Math.abs(a.depth-b.depth)<.05,`seam ${z}`);
  }
});

test('banks meet the waterline: no step, and the ground rises away from it',()=>{
  const world=worldOf([tile(1,0,lakeGround,{water:[lake]})]);
  for (let a=-1.2;a<1.2;a+=.2) {
    const at=r=>world.groundAt(256+Math.cos(a)*r,128+Math.sin(a)*r).y;
    let last=at(80);
    for (let r=80.5;r<100;r+=.5) {const y=at(r);assert.ok(y-last<.45 && y-last>-.12,`step ${(y-last).toFixed(2)} at ${r}`);last=y;}
    assert.ok(at(86)<LEVEL && at(94)>LEVEL+.1);
  }
});

test('a street on the ground crosses on a bank; the water gives way to it',()=>{
  const points=[[100,128],[256,128],[420,128]],road={id:'r',points,cls:'residential',service:'',link:false,oneway:0,bridge:false,level:0,surface:'',name:'',box:boundsOf(points)};
  const t=tile(0,0,(x,z)=>Math.abs(z-128)<8?102:lakeGround(x,z),{water:[lake],roads:[road]});
  generateGround(t);
  for (let x=180;x<250;x+=6) {assert.equal(t.surfaceAt(x,128),'road');assert.ok(t.height(x,128)>LEVEL+1.2);}
});

test('the low bank eases into a floodplain and the graded launch reaches an unobstructed channel',()=>{
  const water=body('lake',[[-200,128],[500,128],[500,500],[-200,500]]);
  const t=tile(0,0,(x,z)=>LEVEL+(x<170?Math.max(0,128-z)*.11:0),{water:[water]});
  const recipe=planShore({kind:'ramp',id:'launch',x:90,z:128,yaw:0,length:26,width:7,slope:.13});
  t.ruralPlan=[recipe];minorGround(t,recipe);
  const world=worldOf([t]),query=createWaterQuery(world);
  const bank=d=>t.water.carve(200,128-d,LEVEL,10);
  assert.ok(Math.abs(bank(9.99)-bank(10.01))<.001,JSON.stringify([9.99,10.01].map(d=>[bank(d),t.water.distance(200,128-d)])));
  assert.ok(world.list[0].colliders.some(c=>c.id==='dock:launch-launch'));
  for (const x of [88,90,92]) {
    for (let d=-12;d<=8;d+=.5) assert.ok(Math.abs(t.height(x,128+d)-(LEVEL-d*.11))<.055);
    assert.ok(query.waterAt(x,136).depth>.7);
    assert.equal(query.waterAt(x,126),null);
  }
});

test('flattened dams keep their step; noise from a bank does not tilt a river',()=>{
  const side=193,step=2,heights=new Float32Array(side*side),mask=new Uint8Array(side*side),core=new Uint8Array(side*side);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
    const o=j*side+i,x=i*2,z=j*2,wet=Math.abs(x-190)<40;
    heights[o]=z<200?12:8;
    if (wet) {mask[o]=CODE.river;core[o]=Math.abs(x-190)<36?1:0;} else heights[o]+=5;
    if (wet && !core[o]) heights[o]+=2.5; // the mapped edge overlaps the bank
  }
  const levels=waterLevels({bounds:[0,0],side,step,heights},mask,core,{});
  for (const x of [152,170,190,228]) {assert.ok(Math.abs(levels.sample(x,60)-12)<.05);assert.ok(Math.abs(levels.sample(x,330)-8)<.05);}
});

test('a stream is built only where the survey shows its channel',()=>{
  const line=[[0,0],[120,0]],dug=(x,z)=>50-Math.max(0,1-Math.abs(z-3)/3)*.9,flat=()=>50;
  const runs=channelRuns(line,2.4,dug);
  assert.equal(runs.length,1);
  assert.ok(runs[0].every(([,z])=>Math.abs(z-3)<1.2));
  assert.equal(channelRuns(line,2.4,flat).length,0);
});

test('a brook beside a lake keeps to its own bed, and falls where that does, the same in both tiles',()=>{
  // The lake stands at 100; the brook passes 20 m from it at 92 and drops to 84 at x=250, six metres short of the next tile.
  const bed=x=>x<250?92:84,hill=(x,z)=>{const d=Math.hypot(x-200,z-60)-40;return d<0?100:Math.max(100.5-Math.max(0,z-108)*.9,bed(x))+(Math.abs(z-130)>2?Math.min(1.5,(Math.abs(z-130)-2)*.8):0);};
  const parts={water:[body('lake',circle(200,60,40))],streams:[{kind:'stream',points:[[20,130],[500,130]],box:[20,130,500,130]}]},[a,b]=[0,1].map(tx=>tile(tx,0,hill,parts)),[p,q]=[a,b].map(t=>planWater(t,{}));
  assert.ok(Math.abs(p.level(200,60)-100)<.1);
  for (let x=100;x<244;x+=8) assert.ok(Math.abs(p.level(x,130)-92)<.15,`${x}: ${p.level(x,130)}`);
  const falls=fallsOf(a,p).filter(f=>f.wild);
  assert.ok(falls.length===1 && Math.abs(falls[0].high-falls[0].low-8)<.3 && Math.abs(falls[0].x-250)<2.5);
  for (const x of [244,256,262]) assert.ok(Math.abs(p.level(x,130)-q.level(x,130))<1e-6);
});

test('shores read their evidence',()=>{
  const base={kind:'lake',strip:{v:.3,l:90,warm:.1,bright:0},sand:false,marsh:false,wall:false,houses:0,steep:false,h:.9};
  assert.equal(shoreClass({...base,sand:true}),'beach');
  assert.equal(shoreClass({...base,marsh:true}),'marsh');
  assert.equal(shoreClass({...base,wall:true}),'wall');
  assert.equal(shoreClass({...base,strip:{v:.02,l:170,warm:.15,bright:.5}}),'beach');
  assert.equal(shoreClass({...base,houses:2,h:.1}),'lawn');
  assert.equal(shoreClass({...base,kind:'ocean',strip:{v:.05,l:140,warm:.1,bright:0}}),'beach');
});

test('water colour falls into kit steps; glare reads as nothing',()=>{
  const many=c=>Array.from({length:30},()=>c);
  assert.equal(classifyWater(many([190,195,200])),null);
  assert.ok(classifyWater(many([38,60,84]))[0]<.4);
  assert.ok(classifyWater(many([66,125,105]))[0]>=.75);
  assert.ok(classifyWater(many([92,86,60]))[0]>1.2);
});


test('a dock shows as a thin bright line off the shore',()=>{
  const image=f=>({color(x,z,out) {const l=f(x,z);out[0]=out[1]=out[2]=l;return true;},ndvi:()=>0});
  const p={x:0,z:0,nx:0,nz:1};
  const seen=seeDock(image((x,z)=>z>0 && z<14 && Math.abs(x-4)<1?170:60),p);
  assert.ok(seen && Math.abs(Math.abs(seen.o)-4)<=1 && seen.length>10 && seen.length<17);
  assert.equal(seeDock(image(()=>60),p),null);
  assert.equal(seeDock(image((x,z)=>z<20?170:60),p),null);
});

test('houses on a lake get docks you can walk on, joined to the bank, with boats afloat',()=>{
  const houses=[];
  for (let k=0;k<9;k++) {const a=-1.1+k*.27,x=256+Math.cos(a)*118,z=128+Math.sin(a)*118;if (x<500) houses.push({id:`h${k}`,outer:[[x,z],[x+11,z],[x+11,z+9],[x,z+9]],holes:[],box:[x,z,x+11,z+9],area:100,height:5,minHeight:0});}
  const world=worldOf([tile(1,0,lakeGround,{water:[lake],buildings:houses})]),[t]=world.list,spots=t.meta.water.spots.filter(s=>s.type==='dock'),query=createWaterQuery(world);
  assert.ok(t.meta.water.docks>=2,`docks ${t.meta.water.docks}`);
  assert.ok(spots.length>=2);
  for (const s of spots) {
    let last=null;
    for (let u=0;u<30;u+=.7) {
      const x=s.x-Math.sin(s.yaw)*u,z=s.z-Math.cos(s.yaw)*u,g=world.groundAt(x,z,(last ?? s.y)+.6);
      if (last!==null) assert.ok(Math.abs(g.y-last)<.6,`step ${(g.y-last).toFixed(2)} on the way ashore`);
      last=g.y;
      if (g.surface==='ground') break;
    }
    assert.ok(last>LEVEL,'the dock reaches land');
    assert.ok(query.waterAt(s.x,s.z).depth>.4,'the bed is found under the deck');
  }
  for (const p of t.instances.filter(q=>q.kind.startsWith('boat.'))) for (let k=0;k<p.count;k++) if (p.data[k*12+11]) assert.ok(query.waterAt(p.data[k*12],p.data[k*12+2]),p.kind);
});

test('a pool has a floor and walls, and is known as water',()=>{
  const t={bounds:[0,0,256,256],waterMeta:{pools:[]}},ring=[[100,100],[110,100],[110,105],[100,105]],{mesh,colliders}=poolShell({ring,depth:1.5},t,50),index=buildSurfaceIndex([mesh],t.bounds);
  const holder={bounds:t.bounds,packets:[mesh],index,meta:{waterBodies:t.waterMeta}},world={tileAt:()=>holder,groundAt:(x,z,y)=>sampleSurface(holder,x,z,y)};
  for (const [x,z] of [[100.3,100.3],[105,102.5],[109.7,104.7]]) {
    const g=world.groundAt(x,z,50);
    assert.ok(g && g.y<49 && g.y>48,`floor ${g?.y}`);
    assert.equal(createWaterQuery(world).waterAt(x,z).kind,'pool');
  }
  assert.equal(colliders.length,4);
  assert.equal(createWaterQuery(world).waterAt(99,99),null);
});
