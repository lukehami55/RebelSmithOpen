import test from 'node:test';
import assert from 'node:assert/strict';
import {clearTrunk,keptOf} from './kept.js';
import {beside} from './fuse.js';
import {Near} from './near.js';
import {planPlanting} from './plan-planting.js';
import {FORM_SIZE} from './species.js';
import {makeGrid} from './raster.js';

const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
const site=(over={})=>({woodAt:()=>false,cropAt:()=>false,lawnAt:()=>false,roofAt:()=>40,...over});

test('a tree over mown grass has a clear trunk that grows with it; the survey may raise it, a bough lower it, a thing beneath it not',()=>{
  const at=(height,more={})=>clearTrunk({form:'maple',height,seed:.5,...more});
  assert.ok(at(4)>=1.2 && at(4)<1.6 && at(9)>2 && at(9)<2.4 && at(15)>2.9 && at(15)<=3.5,[at(4),at(9),at(15)].join());
  assert.ok(clearTrunk({form:'elm',height:20,seed:.5})>at(20) && clearTrunk({form:'ornamental',height:6,seed:.5})<at(6));
  assert.ok(at(15,{base:4,hang:3})>at(15) && at(15,{base:9,hang:8})<at(15)+1.3);
  // Low boughs hang there in earnest; or a single beam met a bench.
  assert.ok(at(15,{base:1.6,hang:1.2})<2 && at(15,{base:3,hang:.6})===at(15));
  for (const h of [2,3,6,12,30]) assert.ok(at(h)<=h*.38+1e-9);
});

test('school ground, a cemetery and a mown park are kept beneath their trees; a mapped wood and the wild part of a park are not',()=>{
  const bounds=[0,0,256,256],vehicles={bounds:[0,0,256,256],cols:256,rows:256,...Object.fromEntries(['bare','brush','low','high','top','mass'].map(k=>[k,new Uint8Array(65536)]))};
  // The laser met brush in the eastern half.
  for (let j=0;j<256;j++) for (let i=0;i<256;i++) {vehicles.bare[j*256+i]=4;if (i>128) vehicles.brush[j*256+i]=5;}
  const tile={bounds,lidar:{year:2020,vehicles},vectors:{zones:[{subtype:'education',outer:rect(0,0,100,100)}],land:[{kind:'cemetery',outer:rect(150,0,250,100)}],grounds:[{kind:'park',outer:rect(0,150,256,250)}],buildings:[],nearBuildings:[],roads:[]}};
  const lawns=keptOf(tile,{site:site({woodAt:(x,z)=>x>220 && z<30}),canopy:null});
  assert.ok(lawns.grounds(50,50) && lawns.grounds(200,50) && !lawns.grounds(235,15) && !lawns.at(120,120));
  assert.equal(keptOf(tile,{site:site(),canopy:null}).grounds(235,15),true,'another site is read anew');
  // A grove the map calls a wood: mown where the laser met nothing beneath it, wild where it met brush; and a wood in no park stays one.
  const groves=keptOf(tile,{site:site({woodAt:()=>true}),canopy:null});
  assert.ok(groves.grounds(60,200) && !groves.grounds(200,200) && !groves.at(120,120));
  const small={source:'photo',x:50,z:50,radius:1};
  assert.ok(lawns.young(small) && !lawns.young({...small,x:120,z:120}) && !lawns.young({...small,source:'lidar'}) && !lawns.young({...small,radius:4}));
});

test('beside a surveyed crown the ground is asked by itself, so its shadow is no second tree',()=>{
  const n=60,cells={bounds:[0,0,n,n],cols:n,rows:n,bare:new Uint8Array(n*n),brush:new Uint8Array(n*n),high:new Uint8Array(n*n)};
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) {const under=Math.hypot(i+.5-20,j+.5-30)<4;cells.high[j*n+i]=under?6:0;cells.bare[j*n+i]=under?1:4;}
  const crowns=new Near();
  crowns.add({x:20,z:30,radius:4,source:'lidar'});
  const shade=beside(cells,crowns,25,30,3.5);
  assert.ok(shade.n>20 && shade.high===0);
  assert.ok(beside(cells,new Near(),20,30,3).high>.7,'a crown the survey did not cut out is still met');
  assert.equal(beside(cells,crowns,20,30,2),null);
  assert.equal(beside(null,crowns,20,30,2),null);
});

test('before a window a shrub is clipped to the sill, and what grows far over it is not planted',()=>{
  const grid=makeGrid([0,0,64,64],1),n=grid.size,zero=()=>new Float32Array(n),vectors={buildings:[],nearBuildings:[],zones:[],land:[],roads:[],pitches:[],water:[],streams:[]};
  const window=(x)=>x<30?.9:Infinity,canopy={grid,wood:new Uint8Array(n),depth:zero(),seg:{mask:new Uint8Array(n),vegMean:zero(),rough:zero(),floor:.1},layers:{valid:new Uint8Array(n),luma:zero(),veg:zero(),rgb:new Uint8Array(n*3)}};
  const [H]=FORM_SIZE.yew,[A]=FORM_SIZE.arborvitae,yards=[['yew',10,10,{sy:1.5/H}],['yew',40,10,{sy:1.5/H}],['yew',20,10,{sy:.7/H}],['arborvitae',12,30,{sy:4/A}],['arborvitae',42,30,{sy:4/A}]];
  const out=planPlanting({bounds:[0,0,64,64],origin:{},region:{biome:'midwest',lat:39.3,lon:-94.2,elevation:250},vectors,surfaceAt:()=>'ground'},{site:{...site(),cutAt:()=>false,bankAt:()=>false,kindAt:()=>0,free:()=>false,sill:window},canopy,crowns:[]},[],[],yards);
  const tall=x=>{const p=out.find(p=>p.x===x);return p && FORM_SIZE[p.piece][0]*p.sy;};
  assert.deepEqual([10,40,20,12,42].map(x=>tall(x)===undefined?null:+tall(x).toFixed(2)),[.9,1.5,.7,null,4]);
});
