import test from 'node:test';
import assert from 'node:assert/strict';
import {regionAt,localRegion,treeline,groundMix} from './region.js';
import {desertPlant,planPlanting} from '../gen/vegetation/plan-planting.js';
import {planTrees} from '../gen/vegetation/plan-trees.js';
import {farTrees} from '../gen/vegetation/far-trees.js';
import {paletteFor,speciesOfTaxon} from '../gen/vegetation/species.js';
import {readCover,CLASS,weightMaps} from '../gen/ground/cover.js';

const tile=(lat,lon,h)=>({
  origin:{centerLat:lat,centerLon:lon,mPerDegLat:111000,mPerDegLon:89000},
  region:regionAt(lat,lon,h),rawHeight:()=>h,bounds:[0,0,256,256],
  vectors:{woods:[],farmland:[],sand:[],wetland:[],buildings:[],zones:[]},
});
const site={free:()=>true,kindAt:()=>0,settle:(x,z)=>[x,z],openness:()=>1,roofAt:()=>100};
const options={taken:()=>false,isRoad:()=>false};

test('EPA Level III covers warm deserts, Blue Ridge, Rockies, valley, Gulf, coast and plains',()=>{
  for (const [lat,lon,code] of [[32.22,-110.97,81],[33.31,-111.84,81],[34.0123,-116.1665,14],
    [39.66362,-105.87947,21],[35.6113,-82.4883,66],[36.6395,-119.5895,7],[30.2143,-92.4346,34],
    [29.9946,-91.7412,73],[45.518,-122.7444,3],[39.05,-97.05,27],[31.76,-106.48,24]]) {
    assert.equal(regionAt(lat,lon).epa,code,String(lat));
  }
});

test('arid floor has a restricted cactus or a Joshua tree only within the matching region and height',()=>{
  for (const [lat,lon,h,expected] of [[32.22,-110.97,730,'saguaro'],[34.0123,-116.1665,1080,'joshua'],
    [36.15,-115.15,510,null],[31.76,-106.48,1100,null],[38.57,-109.55,1200,null],[32.22,-110.97,1500,null]]) {
    const t=tile(lat,lon,h);
    assert.equal(desertPlant(t.region),expected);
    const plants=planPlanting(t,{site,crowns:[]}).filter(p=>/^(saguaro|joshua)$/.test(p.piece));
    assert.deepEqual([...new Set(plants.map(p=>p.piece))],expected?[expected]:[]);
  }
});

test('palm limits apply to named taxa as well as inferred crowns',()=>{
  for (const r of [regionAt(39,-105),regionAt(34,-116.2,1400),regionAt(31.76,-106.48,1100)]) {
    const p=paletteFor(r);
    assert.equal(p.palm,0);assert.equal(speciesOfTaxon('Washingtonia',p),null);
  }
  assert.ok(paletteFor(regionAt(25.77,-80.19,2)).palm>0);
});

test('EPA dither is mixed and stable across both sides of a Great Plains tile seam',()=>{
  const a=tile(39.05,-95.953,300),b={...a,region:regionAt(39.05,-95.951,300),bounds:[-256,0,0,256]};
  const chosen=new Set();
  for (let z=0;z<256;z+=2) {
    const left=localRegion(a,0,z),right=localRegion(b,0,z);
    assert.deepEqual(left,right);
    chosen.add(left.biome);
  }
  assert.deepEqual(chosen,new Set(['plains','midwest']));
  const mix=groundMix(a.region);
  assert.ok(mix.plains>.45 && mix.plains<.55 && Math.abs(mix.plains+mix.midwest-1)<1e-8);
});

test('measured and mapped alpine crowns override the treeline but inferred trees do not',()=>{
  const t=tile(39.66362,-105.87947,3657);
  assert.equal(t.region.band,'alpine');
  assert.ok(treeline(48,-108)<treeline(40,-108));
  assert.equal(regionAt(39.66,-105.88,3170).band,'subalpine');
  assert.equal(regionAt(39.66,-105.88,2600).band,'montane');
  t.vectors.trees=[[55,55,{taxon:'Pinus ponderosa',height:12}]];
  const crowns=[{x:112,z:112,height:9,radius:3,source:'lidar'}];
  const kept=planTrees(t,{site,crowns,measured:true});
  assert.deepEqual(kept.map(p=>p.height),[9,12]);
  assert.ok(kept.every(p=>['engelmann','subalpineFir','limber'].includes(p.species)));
  assert.equal(farTrees([{x:1,z:2,y:3657,height:9,source:'lidar'}],t.region,t.origin)[0].count,1);
  t.vectors.trees=[];
  const short={...crowns[0],height:2.5};
  const [stunted]=planTrees(t,{site,crowns:[short],measured:true});
  assert.equal(stunted.species,'krummholz');
  assert.ok(stunted.radius>1.8 && stunted.height===2.5);
  const photo={...short,source:'photo',height:null};
  assert.deepEqual(planTrees(t,{site,crowns:[photo],measured:true}),[]);
  const [willow]=planPlanting(t,{site,crowns:[photo]});
  assert.equal(willow.species,'willow');assert.ok(willow.sy<.7);
  assert.deepEqual(farTrees([{x:1,z:2,y:3657}],t.region,t.origin),[]);
  const [far]=farTrees([{x:1,z:2,y:3657},{x:5,z:4,y:2800}],t.region,t.origin);
  assert.equal(far.count,1);assert.equal(far.data[0],5);
  assert.ok(planPlanting(t,{site,crowns}).every(p=>p.piece==='rock'));
});

test('alpine weights separate bare soil, straw, green sedge and exposed slopes across a seam',()=>{
  const t=tile(39.66,-105.88,3657);
  t.rawHeight=x=>3657+.59*Math.max(0,x-48);
  t.imagery={color:(x,z,c=[])=>{c[0]=c[1]=c[2]=95;return c;},nir:()=>140,
    ndvi:x=>x<16 || x>48?-.18:x<32?.115:.45};
  const map=bounds=>weightMaps(readCover(t,bounds,1,options),[0,0,64,64],64);
  const m=map([-8,-8,72,72]);
  assert.deepEqual(m,map([-13,-9,75,78]));
  assert.ok(m.b[8*4]>170 && m.a[24*4+1]>230 && m.a[40*4+2]>230 && m.b[56*4+1]>180);
});

test('alpine sedge gives way to scree on steep slopes or bright rock with low measured NDVI',()=>{
  const t=tile(39.66,-105.88,2800);
  const classes=()=>new Set(readCover(t,[0,0,32,32],1,options).grid.data);
  assert.deepEqual(classes(),new Set([CLASS.lawn]));
  t.rawHeight=(x,z)=>2800+.8*x+.8*z;
  assert.deepEqual(classes(),new Set([CLASS.scree]));
  t.rawHeight=()=>3657;
  assert.deepEqual(classes(),new Set([CLASS.tundra]));
  t.imagery={color:(x,z,c=[])=>{c[0]=c[1]=c[2]=x<8?95:183;return c;},nir:()=>190,ndvi:(x,z)=>x>=16?.42:.04};
  const {grid}=readCover(t,[0,0,32,32],1,options);
  assert.deepEqual([grid.data[4],grid.data[12],grid.data[20]],[CLASS.tundra,CLASS.scree,CLASS.tundra]);
  t.imagery.nir=()=>null;
  assert.deepEqual(classes(),new Set([CLASS.tundra]));
  t.imagery.nir=()=>190;
  t.imagery.blocks=new Map([['0,0',{source:'naip without infrared'}]]);
  assert.deepEqual(classes(),new Set([CLASS.tundra]));
});

test('red clay lies in the Piedmont, not in Illinois or on the Delta',()=>{
  const name=(lat,lon)=>Object.entries(groundMix(regionAt(lat,lon,150))).sort((a,b)=>b[1]-a[1])[0][0];
  assert.equal(name(35.2,-81.2),'southeast');
  assert.equal(name(39.9,-90.6),'south');
  assert.equal(name(33.6,-90.8),'silt');
});
