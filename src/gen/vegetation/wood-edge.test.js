import test from 'node:test';
import assert from 'node:assert/strict';
import {makeGrid} from './raster.js';
import {atWoodEdge} from './wood-edge.js';

const canopy=mask=>{
  const grid=makeGrid([0,0,60,60],.5),wood=new Uint8Array(grid.size),depth=new Float32Array(grid.size);
  for (let j=0,k=0;j<grid.height;j++) for (let i=0;i<grid.width;i++,k++) {const d=mask(grid.x(i),grid.z(j));wood[k]=d>0?1:0;depth[k]=Math.max(0,d);}
  return {grid,wood,depth,seg:{mask:wood}};
};

test('only the first row of a wood carries brush: not the meadow before it nor the trees behind',()=>{
  const c=canopy((x)=>x-20);
  assert.ok(atWoodEdge(c,21,30));
  assert.ok(!atWoodEdge(c,15,30));
  assert.ok(!atWoodEdge(c,45,30));
  assert.ok(!atWoodEdge({...c,wood:null},21,30));
});
