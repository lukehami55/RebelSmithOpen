import test from 'node:test';
import assert from 'node:assert/strict';
import {blockSampler,blockWeight,cutWindow,DEM_BLOCK,DEM_PAD,DEM_STEP,packHeights,unpackHeights} from './elevation-blocks.js';

const side=(DEM_BLOCK+2*DEM_PAD)/DEM_STEP+1;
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
