import test from 'node:test';
import assert from 'node:assert/strict';
import {makeGrid} from './raster.js';
import {splitCrowns} from './canopy.js';
import {readVegetation} from './read.js';
import {planTrees} from './plan-trees.js';
import {assembleVegetation} from './index.js';
import {hashPoint} from '../../core/rng.js';

function oval(w) {
  const grid=makeGrid([w,0,w+48,48],.5),mask=new Uint8Array(grid.size),layer=new Float32Array(grid.size).fill(100);
  for (let y=0;y<grid.height;y++) for (let x=0;x<grid.width;x++) {
    const a=grid.x(x)-24,b=grid.z(y)-24;
    mask[y*grid.width+x]=((a+b)/5)**2+((a-b)/3.5)**2<=2;
  }
  return splitCrowns({grid,nir:layer,luma:layer,veg:layer,rgb:new Uint8Array(grid.size*3)},mask).crowns;
}

test('an oval crown keeps its measured direction and area in the instance, independently of grid origin',()=>{
  const [c]=oval(0);
  assert.ok(c.aspect>1.1 && c.aspect<=1.23);
  assert.ok(Math.abs(c.yaw+Math.PI/4)<.01);
  assert.deepEqual(oval(-8),[c]);
  const tile={bounds:[0,0,48,48],vectors:{},region:{biome:'midwest'}};
  const site={settle:(x,z)=>[x,z],roofAt:()=>16,openness:()=>1};
  const crowns=[{...c,species:'oak',source:'photo'}];
  const [tree]=planTrees(tile,{site,crowns});
  const {data}=assembleVegetation({trees:[tree],planting:[]},()=>0).instances[0];
  assert.ok(Math.abs(Math.sin(data[3]-c.yaw))<1e-6);
  assert.ok(Math.abs(data[4]*data[6]-tree.scaleXZ**2)<1e-6);
  assert.ok(data[4]>data[6]*1.2);
  const [tight]=planTrees(tile,{site:{...site,roofAt:()=>2},crowns});
  assert.equal(tight.aspect,undefined);
});

test('a shared crown keeps its leaf type and finish between a dark stand and a light one',()=>{
  function value(x,z) {
    const shared=Math.hypot(x-64,z-32)<4;
    if (!shared && (Math.abs(x-64)<24 || Math.hypot(x%12-6,z%12-6)>4)) return [125,145,96,190];
    const f=(.72+.56*hashPoint(x,z,21)/4294967296)*(shared?1:x<64?.72:1.21);
    return [57*f,80*f,57*f,160*f];
  }
  const imagery={color(x,z,out){const c=value(x,z);for(let i=0;i<3;i++) out[i]=c[i];return out;},
    nir:(x,z)=>value(x,z)[3],ndvi(x,z){const [r,,,ir]=value(x,z);return (ir-r)/(ir+r+1);}};
  const read=w=>readVegetation({bounds:[w,0,w+64,64],vectors:{},imagery}).crowns.find(c=>Math.hypot(c.x-64,c.z-32)<2);
  const a=read(0),b=read(64);
  assert.ok(a && b);
  assert.equal(a.conifer,b.conifer);
  assert.equal(a.finish,b.finish);
  assert.equal(a.aspect,b.aspect);
});
