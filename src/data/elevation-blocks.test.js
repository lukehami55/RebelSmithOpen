import test from 'node:test';
import assert from 'node:assert/strict';
import {blockSampler,blockWeight,cutBlock,cutWindow,DEM_BLOCK,DEM_PAD,DEM_STEP,ElevationBlocks,packHeights,sharedGround,SHEET,unpackHeights} from './elevation-blocks.js';
import {computeWorldOrigin,toGeo,wrapLongitude} from './geography.js';

const side=(DEM_BLOCK+2*DEM_PAD)/DEM_STEP+1;

test('separable terrain sampling preserves every coordinate far from the pin',async()=>{
  const origin=computeWorldOrigin(41.7508,-88.1535),w=804864-DEM_PAD,n=-462848-DEM_PAD;
  const wide=(SHEET+2*DEM_PAD)/DEM_STEP+1;
  let sampled;
  const source=new ElevationBlocks({seamless(coords) {sampled=coords;return new Float32Array(wide*wide);}}, {stored:false});
  await source.read([w,n,w+SHEET+2*DEM_PAD,n+SHEET+2*DEM_PAD],origin,new AbortController().signal);
  assert.equal(sampled.length,wide*wide*2);
  for (let i=0;i<wide*wide;i++) {
    const [lat,lon]=toGeo(w+i%wide*DEM_STEP,n+Math.floor(i/wide)*DEM_STEP,origin);
    assert.equal(sampled[2*i],wrapLongitude(lon));
    assert.equal(sampled[2*i+1],lat);
  }
});
function block(bx,bz,height) {
  const bounds=[bx*DEM_BLOCK-DEM_PAD,bz*DEM_BLOCK-DEM_PAD,(bx+1)*DEM_BLOCK+DEM_PAD,(bz+1)*DEM_BLOCK+DEM_PAD],heights=new Float32Array(side*side);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) heights[j*side+i]=height(bounds[0]+i*DEM_STEP,bounds[1]+j*DEM_STEP);
  return {bounds,heights};
}
// Neighbouring blocks from different surveys: the second stands 1.4 m higher.
const blocks=[block(0,0,(x,z)=>100+x*.02+z*.01),block(1,0,(x,z)=>101.4+x*.02+z*.01)];

test('block weights of neighbours sum to one',()=>{
  for (let x=-DEM_PAD;x<=DEM_PAD;x+=3) assert.ok(Math.abs(blockWeight(x)+blockWeight(x+DEM_BLOCK)-1)<1e-9);
});

test('windows cut on either side of a tile edge hold the same heights on it',()=>{
  const n=193,a=cutWindow(blocks,[192,64],n),b=cutWindow(blocks,[448,64],n);
  for (let j=0;j<n;j++) for (let k=0;k<=64;k++) assert.equal(a[j*n+128+k],b[j*n+k]);
});

test('a change of survey is a ramp, never a step',()=>{
  const n=193,a=cutWindow(blocks,[320,64],n);
  for (let i=1;i<n;i++) assert.ok(Math.abs(a[i]-a[i-1])<.16,`${a[i]-a[i-1]}`);
});

test('the sampler agrees with a window and is silent outside its blocks',()=>{
  const n=193,a=cutWindow(blocks,[192,64],n),at=blockSampler(blocks);
  for (const [i,j] of [[10,10],[150,40],[160,100]]) assert.ok(Math.abs(at(192+i*2,64+j*2)-a[j*n+i])<1e-3);
  assert.equal(at(300,900),null);
});

test('stored heights come back as they were first used',()=>{
  const heights=Float32Array.from({length:1001},(_,i)=>1600+Math.sin(i)*90),once=unpackHeights(packHeights(heights),1001),twice=unpackHeights(packHeights(once),1001);
  for (let i=0;i<1001;i++) {assert.ok(Math.abs(once[i]-heights[i])<.01);assert.ok(Math.abs(once[i]-twice[i])<.008);}
});

test('the four blocks of a sheet lie on its own lattice',()=>{
  const wide=(SHEET+2*DEM_PAD)/DEM_STEP+1,at=(x,z)=>x*.5+z*.25,heights=new Float32Array(wide*wide),bounds=[SHEET-DEM_PAD,-SHEET-DEM_PAD];
  for (let j=0;j<wide;j++) for (let i=0;i<wide;i++) heights[j*wide+i]=at(bounds[0]+i*DEM_STEP,bounds[1]+j*DEM_STEP);
  for (const [i,j] of [[0,0],[1,0],[0,1],[1,1]]) {
    const b=cutBlock({heights,source:'',missing:0,errors:[]},i,j,2+i,-2+j);
    for (const [p,q] of [[0,0],[288,0],[0,288],[288,288],[33,150]]) assert.equal(b.heights[q*side+p],at(b.bounds[0]+p*DEM_STEP,b.bounds[1]+q*DEM_STEP));
  }
});

test('ground under far places comes block by block, and one that cannot be read holds nothing up',async()=>{
  const source=new ElevationBlocks({},{stored:false}),asked=[];
  source.block=async(x,z)=>{asked.push(`${x},${z}`);if (x===3) throw new Error('no answer');return {x,z};};
  const ground=source.under([[100,100],[140,100],[510,100],[1700,100]],null,null),{all}=ground;
  await ground.done;
  assert.equal(ground.lost,true,'and the tile can say so');
  assert.deepEqual(asked.sort(),['0,0','1,0','3,0']);assert.deepEqual(all.map(b=>b.x).sort(),[0,1]);
});

test('the shared ground of a street is held by every tile that draws it, for its own window alone',()=>{
  let some=0,none=0,seed=5;
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647,held=(a,b)=>[Math.floor((a-DEM_PAD)/DEM_BLOCK),Math.floor((b+DEM_PAD)/DEM_BLOCK)];
  for (let k=0;k<400;k++) {
    const w=rnd()*3000-1500,n=rnd()*3000-1500,box=[w,n,w+rnd()*rnd()*1500,n+rnd()*400],g=sharedGround(box);
    if (!g) {none++;continue;}
    some++;
    for (let i=-12;i<=16;i++) for (let j=-12;j<=16;j++) {
      const t=[i*256-64,j*256-64,i*256+320,j*256+320];
      if (!(box[0]<t[2]+40 && box[2]>t[0]-40 && box[1]<t[3]+40 && box[3]>t[1]-40)) continue;
      // Every node there blends blocks this tile covers.
      for (const q of [0,1]) {const [b0,b1]=held(t[q],t[q+2]);assert.ok(Math.floor((g[q]-DEM_PAD)/DEM_BLOCK)>=b0 && Math.floor((g[q+2]+DEM_PAD)/DEM_BLOCK)<=b1,`${box} tile ${i},${j}`);}
    }
  }
  assert.ok(some>200,`${some} ${none}`);
  assert.equal(sharedGround([0,0,2000,50]),null);
  const short=sharedGround([500,500,540,540]);
  assert.ok(short[0]<470 && short[2]>570,'a short street on the border of two blocks is read whole');
});
