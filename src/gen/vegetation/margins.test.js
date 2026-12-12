import test from 'node:test';
import assert from 'node:assert/strict';
import {makeGrid} from './raster.js';
import {buildSite} from './site.js';
import {readMargins} from './margins.js';
import {scrubRows} from './scrub.js';
import {planBuilding} from './plan-beds.js';
import {markTurf} from './turf.js';
import {planTrees} from './plan-trees.js';

function fixture() {
  const bounds=[0,0,96,96],grid=makeGrid(bounds,.5);
  const layer=v=>new Float32Array(grid.size).fill(v);
  const layers={luma:layer(115),valid:layer(1),nir:layer(154),veg:layer(0),rgb:new Uint8Array(grid.size*3).fill(128)};
  const seg={mask:layer(0),lawn:125,bright:180,floor:.15,vegMean:layer(.28),rough:layer(.09)};
  const tile={bounds,region:{biome:'midwest'},vectors:{roads:[{cls:'motorway',points:[[12,0],[12,96]]}]}};
  return {tile,site:buildSite(tile),canopy:{layers,grid,seg,wood:layer(1)}};
}

test('a continuous lit verge stays low while a shadowed holdout and a surveyed stem remain',()=>{
  const {tile,site,canopy}=fixture();
  const crowns=[{x:36,z:28,radius:5,source:'photo'},{x:40,z:60,radius:4,source:'photo'},
    {x:51,z:40,radius:3,height:14,crownBase:5,species:'oak',source:'lidar'}];
  for (let x=35;x<46;x++) for (let z=55;z<66;z++) canopy.layers.luma[canopy.grid.index(x,z)]=43;
  readMargins(tile,site,canopy,crowns);
  assert.ok(crowns[0].low && !crowns[1].low);
  assert.equal(canopy.wood[canopy.grid.index(36,28)],0);
  const trees=planTrees(tile,{site,canopy,crowns,measured:true});
  assert.equal(trees.length,2);
  assert.equal(trees.find(t=>t.height===14).limb,5);
});

test('a surveyed freeway clearing suppresses photo crowns but retains tall measured trees',()=>{
  const {tile,site,canopy}=fixture();
  const verge=[32,40,48].map(z=>({x:12,z,s:z,dx:0,dz:-1,width:16}));
  tile.network={edges:[{half:8,box:[12,20,12,50],verge}]};
  const crowns=[{x:25,z:38,radius:3,source:'photo'},{x:31,z:44,radius:3,source:'lidar',height:12}];
  readMargins(tile,site,canopy,crowns);
  assert.ok(site.cutAt(26,41) && !site.cutAt(46,41));
  assert.deepEqual(crowns.map(c=>c.source),['lidar']);
});

test('small green dots must repeat in a row on desert soil',()=>{
  const {canopy}=fixture(),{grid,layers}=canopy;
  layers.luma.fill(156);
  for (const [x,z] of [[18,26],[21,26],[24,26],[27,26],[45,47]]) {
    const k=grid.index(x,z);
    layers.veg[k]=.18;layers.luma[k]=105;
  }
  assert.deepEqual(scrubRows(canopy).map(p=>p.x),[21.25,24.25]);
});

test('beds and individual plants break around a recessed door, landing and garage',()=>{
  const b={id:1,outer:[[0,0],[28,0],[28,12],[0,12]],area:336,box:[0,0,28,12]};
  const door={x:7,z:0,dirX:0,dirZ:-1,walk:{x:8,z:-2,width:1.4},stoop:{reach:2}};
  const garage={x:19,z:0,width:6,dirX:0,dirZ:-1};
  const tile={vectors:{},region:{arid:true},buildingPlan:{frontage:[{id:1,door,garage}]}};
  const beds=[],plants=[];
  planBuilding(tile,{free:()=>true},null,b,(p,x,z)=>plants.push({x,z}),beds);
  const front=beds.filter(p=>p.az<0 && p.bz<0);
  assert.ok(front.length>=2);
  for (const {ax,bx,r} of front) {
    assert.ok(bx+r<6.3 || ax-r>8.7);
    assert.ok(bx+r<16 || ax-r>22);
  }
  for (const {x,z} of plants) if (z<0) assert.ok((x<5.5 || x>9.5) && (x<15.2 || x>22.8));
});

test('wear and rough banks transfer lawn weights without changing hard ground or shade into soil',()=>{
  const {canopy}=fixture();
  const size=4,plane=size*size*4,data=new Uint8Array(plane*4);
  for (let o=0;o<plane;o+=4) {data[o]=255;data[2*plane+o]=190;data[2*plane+o+2]=160;}
  data[2*plane+2]=100;
  canopy.seg.vegMean.fill(.03);
  const k=canopy.grid.index(2.5,.5);
  canopy.layers.luma[k]=38;data[3*plane+10]=35;
  canopy.seg.vegMean[canopy.grid.index(3.5,.5)]=.26;
  markTurf({bounds:[0,0,4,4],size,data},{bankAt:x=>x>3},canopy);
  assert.equal(data[0],255);assert.ok(data[5]>100);
  assert.equal(data[8],255);assert.ok(data[2*plane+8]>190);assert.ok(data[14]>100);
  for (let i=0;i<plane;i+=4) assert.equal(data[i]+data[i+1]+data[i+2]+data[i+3],255);
});
