// Finds unmapped lots: paved-looking ground that can be reached from a mapped service road or
// aisle without leaving pavement, and everything rows of stalls are seen to stand on. Support is
// under the 64 m halo and thresholds belong to imagery blocks, so adjoining tiles find one outline.
import {cellAt,createGrid,distanceTo} from './raster.js';
import {readEvidence} from './evidence.js';
import {contour,regionOfMask} from './contour.js';
import {contrastRaster,readRows} from './lots/texture.js';
import {halves,joinRows,layStalls,settleFacing} from './lots/rows.js';
import {StallSet} from './lots/stalls.js';
import {planService} from './lots/service.js';
import * as clip from './clip.js';

const REACH=46,ZONE=7;

/**
 * blocked: Uint8 grid (1 m) of streets, buildings and water; seeds: Uint8 grid of service pavement.
 * Returns a region (rings) or []. Leaves tile.lotRead = {stalls, solid(x,z)} for the lot planner.
 */
export function detectPavement(tile,blocked,seeds) {
  tile.lotRead={stalls:[],raw:()=>1};
  const evidence=readEvidence(tile),service=planService(tile);
  const sure=clip.union(...service.lanes.map(l=>clip.corridor(l.points,l.half+.2,{cap:'round'})),clip.polygonRegion(service.forecourts));
  if (!evidence) return sure;
  const {imagery}=tile,{cols,rows,step,bounds:[w,n]}=blocked,size=cols*rows;
  const paved=new Uint8Array(size),raw=new Uint8Array(size);
  for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    const i=r*cols+k,x=w+(k+.5)*step,z=n+(r+.5)*step,v=evidence.veg(x,z);
    const tone=v==null?null:evidence.tone(x,z);
    if (!tone) continue;
    const {chroma,warm}=tone;
    const grey=v<.17 && chroma<.2 && warm<.17;
    // Painted stalls and cars are bright or coloured; let them through when infrared is low.
    const car=v<.06 && warm<.12;
    if (grey || car) {raw[i]=1;if (!blocked.data[i]) paved[i]=1;}
  }
  const grid={...blocked,data:paved},grow=(source,value)=>distanceTo({...grid,data:source},v=>v===value).data;
  // Close car-sized holes, then remove thin strips.
  let d=grow(paved,1);
  const closed=Uint8Array.from(d,(v,i)=>v<=1.5 && !blocked.data[i]?1:0);
  d=grow(closed,0);
  const core=Uint8Array.from(d,v=>v>2.4?1:0),wide=Uint8Array.from(d,v=>v>4.6?1:0);

  // Rows of stalls wherever a lot could be: along what is reached, and on any broad pavement.
  let reached=flood(core,seeds.data,cols,rows,REACH/step);
  const near=grow(Uint8Array.from(reached,(v,i)=>v || seeds.data[i]?1:0),1),broad=grow(wide,1);
  const zone=createGrid(blocked.bounds,step,Uint8Array);
  for (let i=0;i<size;i++) zone.data[i]=(near[i]<=ZONE || broad[i]<=ZONE+4) && !blocked.data[i]?1:0;
  const raster=contrastRaster(imagery,zone),rawAt=cellAt({...blocked,data:raw}),blockedAt=cellAt(blocked);
  const solid=distanceTo(blocked,v=>v===1),wall=cellAt(solid);
  const nodes=joinRows(halves(readRows(raster),raster));
  settleFacing(nodes,(x,z)=>blockedAt(x,z)?0:rawAt(x,z));
  const set=new StallSet();
  layStalls(nodes,raster,stall=>{
    let hit=0,hard=0,total=0;
    for (const f of [-.42,-.15,.15,.42]) for (const r of [-.35,0,.35]) {
      const x=stall.x+stall.fx*stall.depth*f+stall.ux*stall.pitch*r,z=stall.z+stall.fz*stall.depth*f+stall.uz*stall.pitch*r;
      total++;
      hit+=rawAt(x,z);
      // Roofs lean in the picture, so a stall may brush a footprint but not stand in it.
      if (blockedAt(x,z) && Math.abs(f)<.2) hard++;
      else if (blockedAt(x,z)) hard+=.4;
    }
    if (hit>=total*.5 && hard<2.2 && near_(evidence,stall)<.42) set.offer(stall);
  });
  const stalls=set.settle(4);
  tile.lotRead={stalls,raw:rawAt,wall,raster,nodes};
  // Their ground, and the aisle each is entered from, is pavement too.
  const extra=new Uint8Array(size);
  for (const p of stalls) {
    for (let f=-p.depth/2-5.2;f<=p.depth/2+.3;f+=.45) for (let r=-p.pitch/2-.3;r<=p.pitch/2+.3;r+=.45) {
      const x=p.x+p.fx*f+p.ux*r,z=p.z+p.fz*f+p.uz*r,k=Math.floor((x-w)/step),j=Math.floor((z-n)/step);
      if (k<0 || j<0 || k>=cols || j>=rows) continue;
      const i=j*cols+k;
      if (!blocked.data[i] && (f>=-p.depth/2-.3 || evidence.veg(x,z)<.5)) extra[i]=1;
    }
  }
  // Where rows stand on pavement no service road reaches, the flood starts from them.
  const starts=Uint8Array.from(seeds.data,(v,i)=>v || extra[i]?1:0),open=Uint8Array.from(core,(v,i)=>v || extra[i]?1:0);
  reached=flood(open,starts,cols,rows,REACH/step);
  for (let i=0;i<size;i++) reached[i]=(reached[i] || extra[i]) && !seeds.data[i]?1:0;
  d=grow(reached,1);
  const mask=Float32Array.from(d,(v,i)=>v<=2.6 && closed[i] || extra[i]?1:0);
  // Nothing to gain from tiny leftovers.
  return clip.union(clip.dropSmall(regionOfMask(contour(mask,cols,rows,w,n,step)),110),sure);
}
function near_(evidence,stall) {
  let sum=0,count=0;
  for (const f of [-.3,0,.3]) {const v=evidence.veg(stall.x+stall.fx*stall.depth*f,stall.z+stall.fz*stall.depth*f);if (v!=null) {sum+=v;count++;}}
  return count?sum/count:0;
}

/** Geodesic flood through open cells from the starts. */
function flood(open,starts,cols,rows,steps) {
  const dist=new Float32Array(cols*rows).fill(Infinity);
  let front=[];
  for (let i=0;i<dist.length;i++) if (starts[i]) {dist[i]=0;front.push(i);}
  for (let s=1;s<=steps && front.length;s++) {
    const next=[];
    for (const i of front) {
      const x=i%cols;
      for (const j of [x>0?i-1:-1,x<cols-1?i+1:-1,i-cols,i+cols]) {
        if (j<0 || j>=dist.length || dist[j]!==Infinity || !(open[j] || starts[j])) continue;
        dist[j]=s;
        next.push(j);
      }
    }
    front=next;
  }
  return Uint8Array.from(dist,(v,i)=>v<Infinity && open[i]?1:0);
}
