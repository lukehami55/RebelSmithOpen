import test from 'node:test';
import assert from 'node:assert/strict';
import {regionAt,localRegion,treeline,groundMix} from './region.js';
import {desertPlant,planPlanting} from '../gen/vegetation/plan-planting.js';
import {planTrees} from '../gen/vegetation/plan-trees.js';
import {farTrees} from '../gen/vegetation/far-trees.js';
import {paletteFor,speciesOfTaxon} from '../gen/vegetation/species.js';
import {readCover,CLASS} from '../gen/ground/cover.js';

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

test('treeline thins near and distant crowns, including measured and mapped trees',()=>{
  const t=tile(39.66362,-105.87947,3657);
  assert.equal(t.region.band,'alpine');
  assert.ok(treeline(48,-108)<treeline(40,-108));
  assert.equal(regionAt(39.66,-105.88,3170).band,'subalpine');
  assert.equal(regionAt(39.66,-105.88,2600).band,'montane');
  t.vectors.trees=[[55,55,{taxon:'Pinus ponderosa',height:12}]];
  const crowns=[{x:112,z:112,height:9,radius:3,source:'lidar'}];
  assert.equal(planTrees(t,{site,crowns,measured:true}).length,0);
  assert.deepEqual(farTrees([{x:1,z:2,y:3657}],t.region,t.origin),[]);
  const [far]=farTrees([{x:1,z:2,y:3657},{x:5,z:4,y:2800}],t.region,t.origin);
  assert.equal(far.count,1);assert.equal(far.data[0],5);
  assert.ok(planPlanting(t,{site,crowns}).every(p=>p.piece==='rock'));
});

test('open ground switches from grass to scree on steep slopes and above treeline, even without imagery',()=>{
  const t=tile(39.66,-105.88,2800);
  const classes=()=>new Set(readCover(t,[0,0,32,32],1,options).grid.data);
  assert.deepEqual(classes(),new Set([CLASS.lawn]));
  t.rawHeight=(x,z)=>2800+.8*x+.8*z;
  assert.deepEqual(classes(),new Set([CLASS.gravel]));
  t.rawHeight=()=>3657;
  assert.deepEqual(classes(),new Set([CLASS.gravel]));
});
