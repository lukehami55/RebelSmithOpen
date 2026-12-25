import test from 'node:test';
import assert from 'node:assert/strict';
import {STRIDE} from '../../core/packets.js';
import {regionAt} from '../../core/region.js';
import {hashPoint,rng} from '../../core/rng.js';
import {coniferLikelihood,crownStats,sampleImagery,segmentCanopy,splitCrowns} from './canopy.js';
import {assembleVegetation,farTrees,generateVegetation,limbOver,planVegetation} from './index.js';
import {FINISHES,finishOf,toneOf} from './finishes.js';
import {readVegetation} from './read.js';
import {buildSite,PAVED,ROOF,WATER} from './site.js';
import {chooseSpecies,FORM_SIZE,paletteFor,PALMS,sizeOf,SPECIES,TREES} from './species.js';
import {distanceInside,makeGrid,otsu} from './raster.js';
import {buildForm} from './forms.js';

// A synthetic aerial photo: smooth bright lawn, with rough dark crowns and their shadows.
function photo(crowns,{soil=false}={}) {
  const noise=(x,z)=>hashPoint(Math.floor(x*2)/2,Math.floor(z*2)/2,3)/4294967296,cells=new Map();
  for (const c of crowns) for (let i=Math.floor((c.x-c.r)/8);i<=Math.floor((c.x+c.r*1.8)/8);i++) for (let j=Math.floor((c.z-c.r)/8);j<=Math.floor((c.z+c.r*1.8)/8);j++) {
    const k=i*4099+j;
    cells.set(k,[...(cells.get(k) ?? []),c]);
  }
  const at=(x,z)=>{
    for (const c of cells.get(Math.floor(x/8)*4099+Math.floor(z/8)) ?? []) {
      const d=Math.hypot(x-c.x,z-c.z);
      if (d<c.r) {
        const dome=1-.35*(d/c.r)**2,n=(.55+.9*noise(x,z))*dome;
        return c.conifer?{rgb:[40*n,56*n,44*n],nir:110*n,red:40*n}:{rgb:[58*n,90*n,52*n],nir:190*n,red:58*n};
      }
      if (Math.hypot(x-c.x-c.r*.7,z-c.z-c.r*.7)<c.r) return {rgb:[36,42,44],nir:52,red:36};
    }
    const n=.985+.03*noise(x,z);
    return soil?{rgb:[180*n,160*n,130*n],nir:170*n,red:180*n}:{rgb:[120*n,142*n,84*n],nir:196*n,red:110*n};
  };
  return {
    color(x,z,out=[0,0,0]) {const c=at(x,z).rgb;for (let k=0;k<3;k++) out[k]=c[k];return out;},
    ndvi(x,z) {const c=at(x,z);return (c.nir-c.red)/(c.nir+c.red+1);},
    nir:(x,z)=>at(x,z).nir,
  };
}

const empty=()=>({roads:[],paths:[],rails:[],water:[],streams:[],woods:[],land:[],zones:[],parking:[],pitches:[],pools:[],playgrounds:[],farmland:[],
  wetland:[],sand:[],golf:[],crossings:[],stops:[],signals:[],treeRows:[],buildings:[],nearBuildings:[],landmarks:[],trees:[]});
const box=([w,n,e,s])=>({outer:[[w,n],[e,n],[e,s],[w,s]],holes:[],box:[w,n,e,s]});
const tile=(extra={})=>({key:'0,0',tx:0,tz:0,bounds:[0,0,256,256],padded:[-64,-64,320,320],seed:1,region:regionAt(45,-93.4),imagery:null,
  rawHeight:()=>10,vectors:empty(),...extra});
const trunks=out=>out.meta.list;

test('lone crowns on lawn are found once, in place, at the right size',()=>{
  const crowns=[{x:40,z:40,r:4},{x:80,z:60,r:3},{x:120,z:100,r:5},{x:60,z:130,r:2.4}];
  const layers=sampleImagery(photo(crowns),[0,0,160,160]),seg=segmentCanopy(layers),{crowns:found}=splitCrowns(layers,seg.mask,{bright:seg.bright});
  for (const c of crowns) {
    const near=found.filter(f=>Math.hypot(f.x-c.x,f.z-c.z)<c.r*.75 && f.radius>1.4);
    assert.ok(near.length>=1 && near.length<=2,`crown at ${c.x},${c.z}: ${near.length}`);
    const area=near.reduce((s,f)=>s+f.area,0);
    assert.ok(Math.abs(Math.sqrt(area/Math.PI)-c.r)<Math.max(1.05,c.r*.3),`radius ${Math.sqrt(area/Math.PI).toFixed(1)} for ${c.r}`);
  }
  assert.ok(found.filter(f=>f.radius>1.45).length<=crowns.length+2);
});

test('open lawn and bare soil hold no crowns',()=>{
  for (const soil of [false,true]) {
    const layers=sampleImagery(photo([],{soil}),[0,0,120,120]),seg=segmentCanopy(layers);
    assert.equal(seg.mask.reduce((a,b)=>a+b,0),0);
    const {crowns,label,depth}=splitCrowns(layers,seg.mask);
    assert.equal(crowns.length,0);
    assert.equal(label.length,layers.grid.size);
    assert.equal(depth.length,layers.grid.size);
    assert.ok(label.every(v=>v===-1) && depth.every(v=>v===0));
  }
});

test('touching crowns are split and slivers absorbed',()=>{
  const crowns=[];
  for (let i=0;i<5;i++) for (let j=0;j<4;j++) crowns.push({x:40+i*7,z:40+j*7,r:4});
  const layers=sampleImagery(photo(crowns),[0,0,120,120]),seg=segmentCanopy(layers),{crowns:found}=splitCrowns(layers,seg.mask,{bright:seg.bright});
  const big=found.filter(f=>f.radius>1.5);
  assert.ok(big.length>=9 && big.length<=32,`${big.length} crowns for 20 trees`);
});

test('conifers read darker in infrared than broadleaves',()=>{
  const crowns=[{x:30,z:30,r:4},{x:60,z:30,r:4},{x:90,z:30,r:4},{x:30,z:70,r:3,conifer:true},{x:60,z:70,r:3,conifer:true}];
  const layers=sampleImagery(photo(crowns),[0,0,120,120]),seg=segmentCanopy(layers),{crowns:found}=splitCrowns(layers,seg.mask),stats=crownStats(found);
  const at=c=>found.filter(f=>Math.hypot(f.x-c.x,f.z-c.z)<2.5).map(f=>coniferLikelihood(f,stats));
  const broad=crowns.filter(c=>!c.conifer).flatMap(at),needle=crowns.filter(c=>c.conifer).flatMap(at),mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
  assert.ok(mean(needle)>mean(broad)+.15,`${mean(needle)} vs ${mean(broad)}`);
});

test('no trunk stands on a road, roof, water, pitch or parking',()=>{
  const v=empty(),crowns=[];
  v.roads=[{id:'r',cls:'residential',points:[[0,60],[256,60]],box:[0,60,256,60],width:8}];
  v.buildings=[{id:'b',area:200,...box([100,100,120,110])}];
  v.water=[box([30,150,80,200])];
  v.pitches=[box([150,150,200,200])];
  v.parking=[box([180,20,240,50])];
  for (let x=10;x<250;x+=13) for (let z=10;z<250;z+=13) crowns.push({x,z,r:3.2});
  const t=tile({vectors:v,imagery:photo(crowns)}),site=buildSite(t),out=generateVegetation(t);
  assert.ok(out.meta.trees>120);
  for (const p of trunks(out)) assert.equal(site.kindAt(p.x,p.z),0,`trunk at ${p.x},${p.z} on ${site.kindAt(p.x,p.z)}`);
  assert.ok([PAVED,ROOF,WATER].every(k=>k>0));
});

test('the ground stage surface is obeyed',()=>{
  const crowns=[];
  for (let x=10;x<250;x+=12) for (let z=10;z<250;z+=12) crowns.push({x,z,r:3});
  const surfaceAt=x=>x>100 && x<130?'driveway':'ground',clearance=x=>x>=130?Math.min(12,x-130):x<=100?Math.min(12,100-x):-1;
  const out=generateVegetation(tile({imagery:photo(crowns),surfaceAt,clearance}));
  assert.ok(out.meta.trees>100);
  for (const p of trunks(out)) assert.ok(clearance(p.x)>=.4,`trunk at x=${p.x}`);
  for (const p of out.instances) for (let i=0;i<p.count;i++) assert.ok(clearance(p.data[i*STRIDE])>=.3);
});

test('crowns over walks are pruned up, never past half the tree',()=>{
  const walk=x=>x>3?'sidewalk':'ground';
  assert.equal(limbOver({x:0,z:0,radius:2,height:10},walk),0);
  assert.equal(limbOver({x:0,z:0,radius:5,height:10},walk),2.5);
  assert.equal(limbOver({x:0,z:0,radius:5,height:5},walk),5*.42);
  assert.equal(limbOver({x:0,z:0,radius:5,height:12},()=>'road'),4.2);
});

test('every vertex knows what it folds back into',()=>{
  for (const name of ['maple','spruce','featherpalm','rock']) for (const tier of Object.values(buildForm(name))) {
    if (!tier?.position) continue;
    const n=tier.position.length/3;
    assert.equal(tier.root.length,n*4);
    for (let i=0;i<n;i++) {
      const hold=tier.root[i*4+3];
      assert.ok(hold===0 || hold===.75 || hold>=1);
    }
  }
});

test('LiDAR crowns win over the photo and keep measured height',()=>{
  const canopies=[{x:50,z:50,ground:10,height:17,radius:4},{x:90,z:80,ground:10,height:9,radius:2.5}];
  const out=generateVegetation(tile({imagery:photo([{x:200,z:200,r:4},{x:50,z:50,r:4},{x:90,z:80,r:2.5}]),lidar:{canopies,roofs:{}}}));
  // The two measured ones, and the crown only the photo shows, kept small: the survey saw nothing there.
  assert.equal(out.meta.trees,3);
  assert.ok(out.meta.list.filter(t=>t.source==='photo').every(t=>t.h<=17));
  assert.equal(out.meta.evidence,'lidar');
  assert.ok(trunks(out).some(t=>Math.abs(t.h-17)<.01));
});

test('mapped trees are used and not doubled by the photo',()=>{
  const v=empty();
  v.trees=[[60,60,{leafType:'needleleaved',height:12,radius:2}]];
  const out=generateVegetation(tile({vectors:v,imagery:photo([{x:60.5,z:60,r:3}])}));
  const near=trunks(out).filter(t=>Math.hypot(t.x-60,t.z-60)<4);
  assert.equal(near.length,1);
  assert.equal(near[0].source,'mapped');
});

test('a crop mask respects surveyed stems, a crossing windbreak and woodland',()=>{
  const vectors=empty();
  vectors.farmland=[box([0,0,256,256])];
  vectors.woods=[box([170,30,210,140])];
  vectors.treeRows=[[[-90,160],[350,160]]];
  vectors.trees=[[60,50,{taxon:'Acer rubrum',height:9,radius:3}]];
  const lidar={canopies:[{x:30,z:80,radius:3,height:2.5},{x:100,z:40,radius:4,height:13}]};
  const t=tile({vectors,lidar}),site=buildSite(t);
  assert.equal(site.cropAt(60,150),true);
  assert.equal(site.cropAt(60,160),false);
  assert.equal(site.cropAt(190,100),false);
  const list=trunks(generateVegetation(t));
  assert.ok(list.some(o=>o.source==='mapped' && o.species==='redmaple' && o.h===9));
  assert.ok(list.some(o=>o.source==='lidar' && o.h===13));
  assert.ok(!list.some(o=>o.x===30 && o.z===80));
  assert.ok(list.filter(o=>o.source==='row').length>25);
  const im=photo([{x:40,z:120,r:4},{x:185,z:80,r:4},{x:120,z:160,r:3}]);
  const read=readVegetation(tile({vectors,imagery:im}));
  const seen=(x,z)=>read.crowns.some(c=>Math.hypot(c.x-x,c.z-z)<2);
  assert.ok(!seen(40,120) && seen(185,80) && seen(120,160));
});

test('a wide low return keeps its height and wet ground favours local riparian trees',()=>{
  const p=paletteFor(regionAt(45,-93.4)),random=rng(71);
  const count=wet=>Array.from({length:500},()=>chooseSpecies(p,{wet,radius:3,wooded:true,random}))
    .filter(s=>['cottonwood','ash','elm','birch'].includes(s)).length;
  assert.ok(count(true)>count(false)+120);
  const c=sizeOf('spruce',4,4,random);
  assert.equal(c.height,4);
  assert.ok(c.scaleXZ<=c.scaleY*1.5+1e-9);
});

test('same tile, same result; neighbours share no trees',()=>{
  const crowns=[];
  for (let x=-20;x<530;x+=9) for (let z=10;z<250;z+=11) crowns.push({x,z,r:3});
  const imagery=photo(crowns),a=tile({imagery}),b=tile({imagery,key:'1,0',tx:1,bounds:[256,0,512,256],padded:[192,-64,576,320]});
  assert.deepEqual(trunks(generateVegetation(a)),trunks(generateVegetation(a)));
  const left=trunks(generateVegetation(a)),right=trunks(generateVegetation(b));
  for (const p of left) assert.ok(p.x<256);
  for (const p of right) assert.ok(p.x>=256);
  // Along the seam a tree may be dropped or moved, but not planted twice.
  for (const p of left.filter(p=>p.x>250)) for (const q of right.filter(q=>q.x<262)) assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>1.2);
});

test('packets are well formed',()=>{
  const out=generateVegetation(tile({imagery:photo([{x:50,z:50,r:4},{x:90,z:90,r:3}])}));
  for (const p of out.instances) {
    assert.ok(p.kind.startsWith('veg:') && FORM_SIZE[p.kind.slice(4)],p.kind);
    assert.equal(p.data.length,p.count*STRIDE);
    assert.ok(p.data.every(Number.isFinite));
  }
  assert.equal(out.colliders.filter(c=>c.kind==='tree').length,out.meta.trees);
  assert.equal(out.meta.cover.data.length,256*256);
});

test('imagery picks finishes, never colours',()=>{
  const crowns=[];
  for (let i=0;i<30;i++) crowns.push({rgb:[70,100,60],luma:90+(i%5)});
  const tone=toneOf(crowns);
  assert.equal(finishOf({rgb:[70,100,60],luma:92},tone),'mid');
  assert.equal(finishOf({rgb:[110,84,80],luma:92},tone),'purple');
  assert.equal(finishOf({rgb:[70,100,60],luma:40},tone),'dark');
  // A warmer photo of the same wood gives the same recipe: only relative tone is read.
  const warm=toneOf(crowns.map(c=>({rgb:[90,100,60],luma:c.luma})));
  assert.equal(finishOf({rgb:[90,100,60],luma:92},warm),'mid');
  const observed=readVegetation(tile({imagery:photo([{x:50,z:50,r:4},{x:90,z:90,r:3}])}));
  for (const c of observed.crowns) {assert.ok(FINISHES[c.finish]);assert.ok(!('rgb' in c));}
});

test('recipes are plain data and house planting is bounded',()=>{
  const v=empty();
  v.roads=[{id:'r',cls:'residential',points:[[0,60],[256,60]],box:[0,60,256,60],width:8}];
  for (let i=0;i<8;i++) v.buildings.push({id:'b'+i,area:180,...box([10+i*30,80,28+i*30,90])});
  const t=tile({vectors:v}),recipe=planVegetation(t,readVegetation(t));
  for (const p of [...recipe.trees,...recipe.planting]) for (const value of Object.values(p)) assert.ok(['string','number','boolean'].includes(typeof value));
  assert.ok(recipe.planting.length>20);
  for (const b of v.buildings) {
    const near=recipe.planting.filter(p=>p.x>b.box[0]-4 && p.x<b.box[2]+4 && p.z>b.box[1]-4 && p.z<b.box[3]+4);
    assert.ok(near.length<=60);
  }
  for (const p of recipe.planting) assert.ok(FORM_SIZE[p.piece],p.piece);
  assert.ok(assembleVegetation(recipe,()=>0).instances.length>0);
});

test('far trees: one packet, known forms, same tint rules',()=>{
  const points=Array.from({length:500},(_,i)=>({x:i*7,z:i*3,y:5,conifer:i%3?0:1})),[packet]=farTrees(points,regionAt(45,-93.4));
  assert.equal(packet.count,500);
  assert.equal(packet.data.length,500*STRIDE);
  for (let i=0;i<500;i++) {
    const f=packet.data[i*STRIDE+7];
    assert.ok(Number.isInteger(f) && f>=0 && f<TREES.length);
    for (let c=8;c<11;c++) assert.ok(packet.data[i*STRIDE+c]>.2 && packet.data[i*STRIDE+c]<2);
  }
  assert.deepEqual(farTrees([],regionAt(45,-93.4)),[]);
});

test('species follow region and size',()=>{
  const random=rng(3),count=(region,options)=>{
    const n={};
    for (let i=0;i<600;i++) {const s=chooseSpecies(paletteFor(region),{...options,random});n[SPECIES[s][0]]=(n[SPECIES[s][0]] ?? 0)+1;}
    return n;
  };
  const miami=count(regionAt(25.7,-80.2),{radius:2,conifer:null}),plymouth=count(regionAt(45,-93.4),{radius:3,conifer:.2}),portland=count(regionAt(45.5,-122.7),{radius:3,conifer:.8});
  assert.ok((miami.fanpalm ?? 0)+(miami.featherpalm ?? 0)>150);
  assert.ok(!plymouth.fanpalm && !plymouth.featherpalm && !plymouth.saguaro && plymouth.maple>60);
  assert.ok(portland.fir>200);
  const asheville=count(regionAt(35.6,-82.55),{radius:5,conifer:0});
  assert.ok(!asheville.liveoak);
  for (const s of Object.keys(SPECIES)) {
    const size=sizeOf(s,3,null,rng(1)),[,,,lo,hi]=SPECIES[s];
    assert.ok(size.height>0 && size.scaleY>0 && size.scaleXZ>0);
    if (!PALMS.has(size.form)) assert.ok(size.height>=lo*.6 && size.height<=hi*1.05,s);
  }
});

test('form budgets hold and detail thins in order',()=>{
  for (const name of Object.keys(FORM_SIZE)) {
    const f=buildForm(name),tiers=[f.near,f.far].filter(Boolean);
    if (f.far) assert.ok(f.far.triangles<f.near.triangles,name);
    assert.ok(f.near.triangles<=6600,`${name} near ${f.near.triangles}`);
    for (const t of tiers) assert.ok(t.position.every(Number.isFinite));
    const {ranks}=f.near;
    if (!ranks) continue;
    for (let i=1;i<ranks.length;i++) assert.ok(ranks[i]>=ranks[i-1],name);
    // What is still drawn at the least share kept (prototypes.js LEAST, 1.28 over).
    if (!f.far && FORM_SIZE[name][0]>2.5) {
      const kept=ranks.filter(r=>r<.064).length;
      assert.ok(kept<=1400,`${name} far ${kept}`);
    }
  }
});

test('raster helpers',()=>{
  const g=makeGrid([0,0,10,10],.5);
  assert.equal(g.index(0.1,0.1),0);
  assert.equal(g.index(-1,0),-1);
  const mask=new Uint8Array(400).fill(1);
  for (let i=0;i<20;i++) mask[i]=mask[380+i]=mask[i*20]=mask[i*20+19]=0;
  const d=distanceInside(mask,20,20,.5);
  assert.ok(d[10*20+10]>3.5 && d[0]===0);
  const values=[...Array(200).fill(.1),...Array(200).fill(.4)];
  assert.ok(Math.abs(otsu(values,0,.5).threshold-.25)<.16);
});

test('dry pine foothills favour ponderosa without overriding broadleaf or alpine evidence',()=>{
  const mountain={biome:'mountain',band:'lowland',epa:9};
  const p=paletteFor(mountain);
  assert.ok(p.conifers>paletteFor({...mountain,epa:17}).conifers);
  assert.equal(chooseSpecies(p,{random:()=>.3}), 'ponderosa');
  assert.notEqual(chooseSpecies(p,{random:()=>.3,leafType:'broadleaved'}),'ponderosa');
  assert.notEqual(paletteFor({...mountain,band:'subalpine'}).wild[0][0],'ponderosa');
});
