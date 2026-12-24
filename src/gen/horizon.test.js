import test from 'node:test';
import assert from 'node:assert/strict';
import {byCell,canopyPoints,terrain} from './horizon.js';
import {computeWorldOrigin} from '../data/geography.js';
import {evergreenShare} from '../data/crop-tags.js';
import {regionAt} from '../core/region.js';
import {STRIDE} from '../core/packets.js';
import {farTrees} from './vegetation/far-trees.js';
import {rng} from '../core/rng.js';
import {CONIFERS,SPECIES,TREES,chooseSpecies,evergreenLeaf,paletteFor} from './vegetation/species.js';

test('far crowns are read from a patch that has its picture (it threw for every one)',()=>{
  // A green, rough picture: grass with darker crowns on a 6 m checker.
  const imagery={color:(x,z,out=[0,0,0])=>{const dark=(Math.floor(x/6)+Math.floor(z/6))%2;out[0]=dark?40:90;out[1]=dark?80:140;out[2]=dark?35:70;return out;},ndvi:()=>.45,nir:()=>null};
  const tile={imagery,origin:computeWorldOrigin(40.43,-80)},no=()=>0;
  const crowns=canopyPoints(tile,[0,0,256,256],no,no,()=>200,()=>true,no);
  assert.ok(crowns.length>100,`${crowns.length}`);
  for (const c of crowns) assert.ok(c.x>=0 && c.x<256 && c.z>=0 && c.z<256 && c.y===200 && c.wooded);
  assert.deepEqual(canopyPoints({imagery:null,origin:tile.origin},[0,0,256,256],no,no,()=>0,no,no),[],'without a picture, none');
});

test('a far wood is as evergreen as the map or the land cover says, else as its region is',()=>{
  const imagery={color:(x,z,out=[0,0,0])=>{const dark=(Math.floor(x/6)+Math.floor(z/6))%2;out[0]=dark?40:90;out[1]=dark?80:140;out[2]=dark?35:70;return out;},ndvi:()=>.45,nir:()=>null};
  const origin=computeWorldOrigin(40.0,-105.4),region=regionAt(40.0,-105.4,2200),no=()=>0;
  const share=(evergreen,wood=1,homes=no)=>{
    const [packet]=farTrees(canopyPoints({imagery,origin,evergreen},[0,0,1024,1024],no,no,()=>2200,()=>wood,homes),region,origin);
    let n=0;
    for (let i=0;i<packet.count;i++) {const form=TREES[packet.data[i*STRIDE+7]];n+=Number(CONIFERS.has(form) || form==='ornamental');} // a pinyon is drawn round
    return n/packet.count;
  };
  assert.ok(share(()=>evergreenShare(142))>.88);
  const mixed=share(()=>evergreenShare(143));
  assert.ok(mixed>.42 && mixed<.58,`${mixed}`);
  assert.ok(share(()=>evergreenShare(141))<.12);
  assert.ok(share(()=>.07,3)>.98 && share(()=>.93,2)<.02,'a leaf type on the map comes first');
  const usual=paletteFor(region).natural; // the map of species (vegetation/woods.js): four in five of these mountains' trees
  assert.ok(usual>.7 && usual<.95);
  assert.ok(Math.abs(share(()=>null)-usual)<.1 && Math.abs(share(undefined)-usual)<.1);
});

test('evergreen woods of live-oak country keep broad leaves, others are conifers',()=>{
  const of=(lat,lon,stand)=>{
    const palette=paletteFor(regionAt(lat,lon,200)),random=rng(7);
    let conifer=0,leafy=0;
    for (let i=0;i<3000;i++) {const s=chooseSpecies(palette,{stand,wooded:true,radius:4,random});conifer+=CONIFERS.has(SPECIES[s][0]);leafy+=evergreenLeaf(s);}
    return [conifer/3000,leafy/3000];
  };
  const [pines,oaks]=of(38.4,-122.55,.93);
  assert.ok(pines<.55 && oaks>.45,`${pines} ${oaks}`);
  assert.ok(of(38.4,-122.55,1)[0]>.99,'needleleaved on the map');
  assert.ok(of(33.57,-82.26,.93)[0]>.9,'pine country');
  assert.ok(of(45.9,-123.9,.93)[0]>.9,'fir country');
  // The dry ranges of the Southwest grow no spruce or fir on their lower slopes (ecoregions 79 and 23).
  for (const at of [[31.6,-110.7],[34.55,-112.45]]) {
    const palette=paletteFor(regionAt(...at,1650)),random=rng(7),seen={};
    for (let i=0;i<3000;i++) {const s=chooseSpecies(palette,{stand:.93,wooded:true,radius:4,random});seen[s]=(seen[s] ?? 0)+1;}
    assert.ok(!seen.spruce && !seen.bluespruce && (seen.douglas ?? 0)<300 && seen.juniperus>400,JSON.stringify(seen));
  }
});

test('each cell of far ground closes itself downwards on all four sides, and is hidden with its skirt',()=>{
  const flat=terrain(0,[0,0,1024,1024],(x,z)=>x*.3,()=>0,(x,z,y)=>y),{position:P,index:I,normal:N,cells,mixed}=byCell(flat,256);
  assert.equal(mixed,0,'nothing spans two cells');
  assert.equal(cells.length,16*4);
  assert.equal(N.length/4,P.length/3);
  // The slope is shorter at the foot of a wall and nowhere else: the page reads the depth below the edge from it.
  for (let v=0;v<N.length/4;v++) {const foot=P[v*3+1]<P[v*3]*.3-200,l=Math.hypot(N[v*4],N[v*4+1],N[v*4+2])/127;assert.ok(foot?Math.abs(l-.2)<.01:Math.abs(l-1)<.012,`${foot} ${l}`);}
  // The cell (1,2): walls that face away from its middle, along all of each side.
  const k=Array.from({length:16},(_,i)=>i*4).find(i=>cells[i]===1 && cells[i+1]===2),along={};
  for (let t=cells[k+2];t<cells[k+2]+cells[k+3];t+=3) {
    const [a,b,c]=[0,1,2].map(q=>[...P.subarray(I[t+q]*3,I[t+q]*3+3)]),u=b.map((v,q)=>v-a[q]),v=c.map((w,q)=>w-a[q]),nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0];
    if (Math.abs(ny)>1e-3) {assert.ok(ny>0);continue;}
    const side=Math.abs(nx)>Math.abs(nz)?nx>0?'east':'west':nz>0?'south':'north';
    along[side]=(along[side] ?? 0)+Math.hypot(nx,nz)/2/300;
    const at={east:a[0]-512,west:256-a[0],south:a[2]-768,north:512-a[2]}[side];
    assert.ok(at<0 && at>-.1,`${side} ${at}`);
  }
  for (const side of ['north','south','east','west']) assert.ok(Math.abs(along[side]-256)<.5,`${side} ${along[side]}`);
});
