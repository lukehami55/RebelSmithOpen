import test from 'node:test';
import assert from 'node:assert/strict';
import {areaOf,rectRegion,union} from './clip.js';
import {chooseDrives,paleFrom} from './finish.js';
import {createGrid,distanceTo} from './raster.js';
import {dryPlots} from './mineral.js';
import {CLASS,shoulders,weightMaps} from './cover.js';
import {FEATURES} from './hard-read.js';
import {paveScore} from './hard-model.js';

test('even dusty ground stops paving beyond an access, preserving concrete, shadows and working yards',()=>{
  const run=w=>{
    const grid=createGrid([w,0,w+96,64],1,Uint8Array),blank=()=>new Uint8Array(grid.data.length);
    const seeds=blank(),px={known:blank().fill(1),v:new Float32Array(seeds.length),r:blank(),g:blank(),b:blank()};
    const at=(x,z)=>z*96+x-w;
    for (let i=0;i<seeds.length;i++) {
      const x=w+i%96,z=Math.floor(i/96);
      if (z<4) seeds[i]=1;
      const c=x<0?[188,186,182]:x<20?[55,50,40]:[143,139,126];
      [px.r[i],px.g[i],px.b[i]]=c;
    }
    const zones=[{kind:'industrial',outer:[[25,38],[55,38],[55,62],[25,62]]}];
    const mask=dryPlots(grid,px,seeds,{zones});
    for (const [x,z] of [[-8,25],[12,25],[33,2],[33,8],[33,48]]) assert.equal(mask[at(x,z)],0);
    assert.equal(mask[at(33,25)],1);
    return mask.slice(at(0,24),at(44,24));
  };
  assert.deepEqual(run(-32),run(-16));
});

test('a vacant commercial parcel is distinct from a dusty industrial apron and pale concrete',()=>{
  const parcel={arid:1,work:1,near:.4,warm:.18,warmWide:.19,chroma:.18,light:.12,lightWide:.12,
    rough:.03,roughWide:.06,fresh:-.06,freshWide:-.06,veg:.08,vegWide:.07};
  const score=extra=>paveScore(Float32Array.from(FEATURES,k=>extra[k] ?? parcel[k] ?? 0));
  assert.ok(score({})<.2);
  assert.ok(score({yard:1})>.7);
  assert.ok(score({warm:.025,warmWide:.03,chroma:.04,light:.32,lightWide:.32,hall:.6})>.7);
});

test('an unclassified access across bare land keeps its footprint and respects a surfaced centre or tag',()=>{
  const box=[0,0,36,4],region=rectRegion(box),edge={box,points:[[0,2],[36,2]],cls:'unknown',half:2,length:36};
  const run=(paved,surface='')=>{
    const imagery={ndvi:()=>.01,color(x,z,c){const rgb=paved && Math.abs(z-2)<2?[98,97,95]:[169,153,136];return Object.assign(c,rgb);}};
    const f=chooseDrives(region,imagery,{biome:'desert',arid:true},{padded:[-64,-64,128,128]},[{...edge,surface}]);
    assert.equal(areaOf(f.gravel)+areaOf(f.concrete)+areaOf(f.asphalt),144);
    return areaOf(f.gravel);
  };
  assert.equal(run(false),144);
  assert.equal(run(true),0);
  assert.equal(run(false,'asphalt'),0);
});

test('a drive the picture does not show goes with its block, and pale streets lower the bar for concrete',()=>{
  const drive=k=>{const box=[k*12,0,k*12+4,12];return {x:k*12+2,z:12,points:[[k*12+2,0],[k*12+2,12]],region:rectRegion(box)};};
  const run=grey=>{
    const drives=[0,1,2,3].map(drive),region=union(...drives.map(d=>d.region));
    // The third drive lies under a tree; ordinary grey all round.
    const imagery={ndvi:(x,z)=>x>22 && x<30?.6:-.1,color(x,z,c){const on=x%12<4 && z>=0 && z<=12;return Object.assign(c,x>22 && x<30?[50,90,45]:on?[grey+50,grey+50,grey+48]:[grey,grey,grey-1]);}};
    chooseDrives(region,imagery,{biome:'midwest'},{drivePlan:{drives},padded:[-64,-64,128,128]});
    return drives.map(d=>d.finish);
  };
  assert.deepEqual(run(110),['concrete','concrete','concrete','concrete']);
  assert.ok(paleFrom(false,190)<1 && paleFrom(false,120)>1.1 && paleFrom(true,190)===paleFrom(true,120));
});

test('stone grades into a swale off the road, clear of kerbs, walks, planting and crops',()=>{
  const size=24,bounds=[0,0,size,size],grid=createGrid(bounds,1,Uint8Array);
  const at=(x,z)=>z*size+x,road=createGrid(bounds,1,Uint8Array),kerb=createGrid(bounds,1,Uint8Array);
  grid.data.fill(CLASS.lawn);
  for (let x=0;x<size;x++) {grid.data[at(x,4)]=0;road.data[at(x,4)]=1;}
  grid.data[at(9,5)]=CLASS.crop;
  const verge=new Uint8Array(size*size);
  verge[at(11,5)]=kerb.data[at(20,5)]=1;
  const read={grid,verge,condition:new Uint8Array(size*size)},maps=weightMaps(read,bounds,size);
  const before=grid.data.slice(),tile={region:{arid:false},rawHeight:(x,z)=>x<6 && z===7.5?-.35:0};
  shoulders(maps,bounds,tile,read,distanceTo(road,1),distanceTo(kerb,1),(x,z)=>x===13.5?0:Math.abs(z-4.5));
  assert.deepEqual(grid.data,before);
  const stone=(x,z)=>maps.b[4*at(x,z)+1],rough=x=>maps.a[4*at(x,7)+2];
  assert.ok(stone(4,5)>210 && stone(4,6)<stone(4,5) && stone(4,9)===0);
  assert.ok(rough(4)>rough(8));
  for (const [x,z] of [[4,4],[9,5],[11,5],[13,6],[20,5]]) assert.equal(stone(x,z),0);
});
