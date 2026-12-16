import test from 'node:test';
import assert from 'node:assert/strict';
import {canopyPoints,forestRelief} from './horizon.js';
import {computeWorldOrigin,geoBounds,toGeo} from '../data/geography.js';
import {createGrid} from './ground/raster.js';
import {cityMasses,heightOf} from './buildings/city-masses.js';
import {CLASS} from './ground/cover.js';

test('forest relief agrees across shared sides and corners, including a water cut',()=>{
  const box=(a,b)=>({outer:[[a,a],[b,a],[b,b],[a,b]],box:[a,a,b,b],holes:[]});
  const v={woods:[box(-5000,5000)],water:[box(-50,50)]};
  for (const x of [-4096,0]) for (const z of [-4096,0]) {
    const grid=createGrid([x,z,x+4096,z+4096],16,Uint8Array),taken={data:grid.data.slice()};
    grid.data.fill(CLASS.forest);
    const relief=forestRelief(grid,taken,v);
    assert.equal(relief(0,0),0);
    assert.equal(relief(x+64,0),9);
    assert.equal(relief(0,z+64),9);
    assert.equal(relief(x+4096,z+4096),x===-4096 && z===-4096?0:9);
  }
});

test('outer city reads grouped footprints once, honours height then levels then land use',async()=>{
  assert.equal(heightOf({render_height:78,levels:2},'retail'),78);
  assert.equal(heightOf({'building:levels':6},'residential'),21);
  assert.equal(heightOf({},'industrial'),10);
  const o=computeWorldOrigin(44.976,-93.271),bounds=[0,0,256,256];
  const rect=x=>({outer:[[x,5],[x+20,5],[x+20,35],[x,35]].map(p=>toGeo(...p,o)),holes:[]});
  const get=async(theme,z,x,y)=>({address:[z,x,y],building:[
    {type:3,tags:{render_height:60},geom:[rect(15),rect(80),rect(260)]},
    {type:3,tags:{render_height:90,hide_3d:true},geom:[rect(130)]}
  ]});
  const sites=await cityMasses({tile:get},geoBounds(bounds,o),bounds,o,{});
  assert.equal(sites.length,2);
  assert.ok(sites.every(b=>b.height===60));
});

test('far crowns are read from a patch that has its picture (it threw for every one)',()=>{
  // A green, rough picture: grass with darker crowns on a 6 m checker.
  const imagery={color:(x,z,out=[0,0,0])=>{const dark=(Math.floor(x/6)+Math.floor(z/6))%2;out[0]=dark?40:90;out[1]=dark?80:140;out[2]=dark?35:70;return out;},ndvi:()=>.45,nir:()=>null};
  const tile={imagery,origin:computeWorldOrigin(40.43,-80)},no=()=>0;
  const crowns=canopyPoints(tile,[0,0,256,256],no,no,()=>200,()=>true,no);
  assert.ok(crowns.length>100,`${crowns.length}`);
  for (const c of crowns) assert.ok(c.x>=0 && c.x<256 && c.z>=0 && c.z<256 && c.y===200 && c.wooded);
  assert.deepEqual(canopyPoints({imagery:null,origin:tile.origin},[0,0,256,256],no,no,()=>0,no,no),[],'without a picture, none');
});
