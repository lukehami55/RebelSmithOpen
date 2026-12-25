import test from 'node:test';
import assert from 'node:assert/strict';
import {makeGrid} from './raster.js';
import {atWoodEdge} from './wood-edge.js';
import {planPlanting} from './plan-planting.js';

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

// Open ground that shows no green at all, with one house in its corner.
const bare=(region)=>{
  const grid=makeGrid([0,0,256,256],1),n=grid.size,zero=()=>new Float32Array(n),house={id:'h',box:[8,8,20,20],outer:[[8,8],[20,8],[20,20],[8,20]],holes:[],area:144,minHeight:0};
  const vectors={buildings:[],nearBuildings:[house],zones:[],land:[],roads:[],pitches:[],water:[],streams:[]};
  const site={cutAt:()=>false,lawnAt:()=>false,cropAt:()=>false,bankAt:()=>false,kindAt:()=>0,roofAt:()=>99,free:()=>true};
  const canopy={grid,wood:new Uint8Array(n),depth:zero(),seg:{mask:new Uint8Array(n),vegMean:zero(),rough:zero(),floor:.1},layers:{valid:new Uint8Array(n).fill(1),luma:zero(),veg:zero(),rgb:new Uint8Array(n*3)}};
  return planPlanting({bounds:[0,0,256,256],origin:{},region,vectors,surfaceAt:()=>'ground'},{site,canopy,crowns:[]});
};

test('dry open slopes carry brush even where none shows green, and the kept ground round the house does not',()=>{
  const dry=bare({arid:true,biome:'mountain'}),brush=dry.filter(p=>/sagebrush|bunchgrass/.test(p.piece));
  assert.ok(brush.length>150);
  assert.ok(!brush.some(p=>p.x<30 && p.z<30));
  assert.equal(bare({arid:false,biome:'midwest'}).length,0);
});
