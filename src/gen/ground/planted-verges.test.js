import test from 'node:test';
import assert from 'node:assert/strict';
import {plantedVerges} from './planted-verges.js';
import {readCover,weightMaps} from './cover.js';

// A green strip beside a road and another well back from it, both on dry soil.
// Break the first with a driveway. A 2 m shrub stands alone farther east.
const road=(x,z)=>z<0 || Math.abs(x)<3 && z<7;
function sample(w,{color=[74,92,52],ndvi=.34,arid=true}={}) {
  const green=(x,z)=>z>=0 && z<5 && x<12 || z>=13 && z<18 || x>=17 && x<19 && z>=2 && z<4;
  const imagery={
    color(x,z,out) {
      const c=green(x,z)?color:[172,151,120];
      for (let i=0;i<3;i++) out[i]=c[i];
      return out;
    },
    ndvi:(x,z)=>green(x,z)?ndvi:.02,
    nir:(x,z)=>green(x,z)?175:125,
  };
  const vectors={woods:[],farmland:[],wetland:[],sand:[],zones:[]};
  const tile={vectors,imagery,region:{arid},evidence:{tone:(x,z,out)=>{out.turf=-.08;}}};
  return readCover(tile,[w,-24,w+96,72],1,{taken:road,isRoad:road});
}

test('a watered verge survives a dry regional reading without changing placement or crossing the driveway',()=>{
  const view=w=>{
    const read=sample(w),at=(x,z)=>(z+24)*96+x-w;
    assert.ok(read.verge[at(-8,2)]>200);
    for (const [x,z] of [[0,2],[-8,-1],[-8,15],[18,2],[-8,6]]) assert.equal(read.verge[at(x,z)],0);
    const before=read.grid.data.slice(),dry=read.condition.slice();
    const maps=weightMaps(read,[-12,-4,12,20],24);
    assert.deepEqual(read.grid.data,before);
    assert.deepEqual(read.condition,dry);
    assert.ok(maps.a[4*(6*24+4)]>220 && maps.condition[6*24+4]>195);
    return maps;
  };
  assert.deepEqual(view(-32),view(-56));
});

test('shadows, straw, missing infrared, and a single green band are insufficient evidence',()=>{
  for (const options of [{color:[21,34,18]},{color:[160,145,98]},{ndvi:NaN},{ndvi:.06},{arid:false}]) {
    const {verge}=sample(-32,options);
    assert.ok(!verge || !verge.some(Boolean));
  }
});

test('a green yard cannot turn a dry or unobserved strip across a walk into lawn',()=>{
  const cols=64,rows=64,n=cols*rows,blank=()=>new Uint8Array(n),values=x=>new Float32Array(n).fill(x);
  const grid={cols,rows,bounds:[0,0,64,64],data:blank().fill(6),step:1};
  const q={woods:{data:blank()},fields:{data:blank()},marsh:{data:blank()},beach:{data:blank()},
    veg:values(0),span:values(.4),paved:values(0),fresh:values(.1),lum:values(120),bright:values(120),
    surfaceAt:x=>x<21?'road':'sidewalk'};
  for (let i=0;i<n;i++) {
    const x=i%cols;
    if (x<21 || x===27) grid.data[i]=0;
    if (x>27 && x<37) q.veg[i]=1;
  }
  const at=()=>plantedVerges(grid,{forest:4},q)?.[32*cols+23];
  for (const v of [0,.2,NaN]) {
    q.veg[32*cols+23]=v;
    assert.ok(!at());
  }
  q.veg[32*cols+23]=.6;
  assert.ok(at()>150);
  assert.equal(plantedVerges(grid,{forest:4},{...q,surfaceAt:()=> 'road'})[32*cols+23],0);
  q.veg.fill(.1);
  assert.ok(!at());
});

test('a shaded lawn across the walk can support a strip but cannot extend into the parcel',()=>{
  const cols=64,rows=64,n=cols*rows,blank=()=>new Uint8Array(n),values=x=>new Float32Array(n).fill(x);
  const grid={cols,rows,bounds:[0,0,64,64],data:blank().fill(6),step:1};
  const q={woods:{data:blank()},fields:{data:blank()},marsh:{data:blank()},beach:{data:blank()},
    veg:values(0),span:values(.4),paved:values(0),fresh:values(0),lum:values(40),bright:values(120),
    surfaceAt:x=>x<21?'road':'sidewalk'};
  for (let i=0;i<n;i++) {
    const x=i%cols;
    if (x<21 || x===27) grid.data[i]=0;
    if (x>27 && x<37 || x===23) q.veg[i]=.8;
  }
  const at=()=>plantedVerges(grid,{forest:4},q);
  const v=at();
  assert.ok(v[32*cols+23]>150);
  assert.equal(v[32*cols+29],0);
  assert.equal(v[32*cols+22],0);
  q.veg.fill(.3,20*cols);
  assert.ok(!at()?.[32*cols+23]);
});

test('a displaced photo kerb needs a continuous road signature and a planted strip of the same width',()=>{
  const cols=64,rows=64,n=cols*rows,blank=()=>new Uint8Array(n),values=x=>new Float32Array(n).fill(x);
  const grid={cols,rows,bounds:[0,0,64,64],data:blank().fill(6),step:1};
  const q={woods:{data:blank()},fields:{data:blank()},marsh:{data:blank()},beach:{data:blank()},
    veg:values(0),span:values(.4),paved:values(-.06),fresh:values(0),lum:values(160),bright:values(130),
    surfaceAt:x=>x<21?'road':'sidewalk'};
  for (let i=0;i<n;i++) {
    const x=i%cols;
    if (x<21 || x===27 || x===28) grid.data[i]=0;
    if (x>=29) {q.veg[i]=1;q.fresh[i]=.1;}
  }
  const i=32*cols+23,at=()=>plantedVerges(grid,{forest:4},q)[i];
  assert.equal(at(),173);
  q.veg[i+1]=.22;
  assert.equal(at(),0);
  q.veg[i+1]=0;
  q.veg[i+6]=q.veg[i+7]=0;
  assert.equal(at(),0);
});

test('a narrow shaded strip uses its own length for evidence and stops at a driveway',()=>{
  const cols=64,rows=64,n=cols*rows,blank=()=>new Uint8Array(n),values=x=>new Float32Array(n).fill(x);
  const grid={cols,rows,bounds:[0,0,64,64],data:blank(),step:1};
  const q={woods:{data:blank()},fields:{data:blank()},marsh:{data:blank()},beach:{data:blank()},
    veg:values(-.2),span:values(.4),paved:values(0),fresh:values(.16),lum:values(52),bright:values(120),
    surfaceAt:x=>x<24?'road':x>25?'sidewalk':'driveway'};
  const at=j=>j*cols+24;
  for (let j=18;j<46;j++) {
    grid.data[at(j)]=6;
    if (j>=26 && j<35) q.veg[at(j)]=.7;
  }
  const run=()=>plantedVerges(grid,{forest:4},q);
  const v=run();
  assert.equal(v[at(29)],204);
  assert.equal(v[at(24)],204);
  assert.equal(v[at(19)],0);
  grid.data[at(25)]=0;
  q.fresh[at(36)]=0;
  assert.equal(run()[at(24)],0);
  assert.equal(run()[at(36)],0);
  q.veg.fill(0);
  assert.equal(run()[at(29)],0);
});
