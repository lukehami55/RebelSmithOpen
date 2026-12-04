// Measures the plant kit on dumped tiles (vegetation-dump.mjs), in Node.
//   node bench/vegetation-measure.mjs [match]        detection against LiDAR, heights, placement faults
import {dumped,loadTile,canopyHeight} from './vegetation-tile.mjs';
import {readVegetation} from '../src/gen/vegetation/read.js';
import {generateVegetation} from '../src/gen/vegetation/index.js';

const q=(list,f)=>list.length?list.toSorted((a,b)=>a-b)[Math.min(list.length-1,Math.floor(list.length*f))]:NaN;
const groups=new Map();
const DIR=process.env.DUMP ?? 'work/plants/dump';
for (const stem of dumped(process.argv[2] ?? '',DIR)) {
  const name=stem.replace(/_-?\d+_-?\d+$/,'');
  if (!groups.has(name)) groups.set(name,[]);
  groups.get(name).push(stem);
}
const row=(...c)=>console.log(c.map((v,i)=>String(v).padEnd(i?9:10)).join(''));
row('site','lidarN','photoN','recall','prec','maskIoU','cover%','photo%','made','hL50','hL90','hP50','hP90','hMade50','hMade90','hMax','found','false','spread','bad','ms');
for (const [name,stems] of groups) {
  let hit=0,truth=0,match=0,seen=0,both=0,either=0,covered=0,photoCovered=0,cells=0,made=0,bad=0,ms=0;
  const hl=[],hp=[],hm=[],why={};let inMask=0,found=0,inDisc=0,wrong=0,discArea=0,maskArea=0;
  for (const stem of stems) {
    const tile=loadTile(stem,DIR),lidar=tile.lidar?.canopies ?? [];
    const photo=readVegetation({...tile,lidar:null});
    const inside=c=>c.x>=tile.bounds[0] && c.x<tile.bounds[2] && c.z>=tile.bounds[1] && c.z<tile.bounds[3];
    const list=photo.crowns.filter(inside);
    // Crowns the photo can resolve: at least 1.5 m radius.
    for (const c of lidar) if (c.radius>1.5 && c.height>3) {truth++;hit+=Number(list.some(p=>Math.hypot(p.x-c.x,p.z-c.z)<Math.max(2,.8*Math.max(p.radius,c.radius))));}
    if (lidar.length) for (const p of list) if (p.radius>1.45) {seen++;match+=Number(lidar.some(c=>Math.hypot(p.x-c.x,p.z-c.z)<Math.max(2,.8*Math.max(p.radius,c.radius))));}
    const high=canopyHeight(tile);
    if (high && photo.canopy) for (let z=tile.bounds[1]+1;z<tile.bounds[3];z+=2) for (let x=tile.bounds[0]+1;x<tile.bounds[2];x+=2) {
      const k=photo.canopy.grid.index(x,z),a=high(x,z)>2.2,b=photo.canopy.seg.mask[k]===1;
      both+=Number(a&&b);either+=Number(a||b);covered+=Number(a);photoCovered+=Number(b);cells++;
    }
    hl.push(...lidar.map(c=>c.height));
    const noLidar=generateVegetation({...tile,lidar:null});
    hp.push(...noLidar.meta.list.map(t=>t.h));
    const t=performance.now(),out=generateVegetation(tile);
    ms+=performance.now()-t;
    made+=out.meta.list.length;
    if (photo.canopy) {
      // The photo's crowns against the crowns that will be drawn, as discs of their real radius.
      const {grid,seg}=photo.canopy,disc=new Uint8Array(grid.size);
      for (const t of out.meta.list) for (let z=t.z-t.r;z<=t.z+t.r;z+=.5) for (let x=t.x-t.r;x<=t.x+t.r;x+=.5) if ((x-t.x)**2+(z-t.z)**2<t.r*t.r) {const k=grid.index(x,z);if (k>=0) disc[k]=1;}
      for (let z=tile.bounds[1]+1;z<tile.bounds[3];z++) for (let x=tile.bounds[0]+1;x<tile.bounds[2];x++) {
        const k=grid.index(x,z),m=seg.mask[k],d=disc[k];
        inMask+=m;found+=m&&d?1:0;inDisc+=d;
        if (d && !m) {let near=false;for (const [a,b] of [[2,0],[-2,0],[0,2],[0,-2]]) if (seg.mask[grid.index(x+a,z+b)]) near=true;if (!near) wrong++;}
      }
    }
    hm.push(...out.meta.list.map(t=>t.h));
    for (const t of out.meta.list) {
      const s=tile.surfaceAt(t.x,t.z);
      if (s!=='ground') {bad++;why[s]=(why[s] ?? 0)+1;}
    }
  }
  const f=(v,d=2)=>Number.isFinite(v)?v.toFixed(d):'-';
  row(name,truth,seen,f(hit/truth),f(match/seen),f(both/either),f(covered/cells*100,0),f(photoCovered/cells*100,0),made,f(q(hl,.5),1),f(q(hl,.9),1),f(q(hp,.5),1),f(q(hp,.9),1),f(q(hm,.5),1),f(q(hm,.9),1),f(q(hm,1),1),f(found/inMask),f(wrong/inDisc),f(inDisc/inMask),bad+(bad?JSON.stringify(why):''),f(ms/stems.length,0));
}
