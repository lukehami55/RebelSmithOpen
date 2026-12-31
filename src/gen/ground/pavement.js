// Finds unmapped lots: paved-looking ground that can be reached from a mapped service road or
// aisle without leaving pavement, and everything rows of stalls are seen to stand on. Support is
// under the 64 m halo and thresholds belong to imagery blocks, so adjoining tiles find one outline.
import {extent,insidePolygon,overlaps} from '../../data/geography.js';
import {cellAt,createGrid,distanceTo,fillPolygon} from './raster.js';
import {readEvidence,toneOf} from './evidence.js';
import {boxSum,saylessAt} from './hard-read.js';
import {metres} from './pixels.js';
import {hillsides} from './hillside.js';
import {dryPlots} from './mineral.js';
import {contour,regionOfMask} from './contour.js';
import {combAt,contrastRaster,readRows} from './lots/texture.js';
import {halves,joinRows,layStalls,settleFacing} from './lots/rows.js';
import {StallSet} from './lots/stalls.js';
import {planService} from './lots/service.js';
import {lotField} from './lots/field.js';
import {layRows} from './lots/lay.js';
import {readAisles} from './lots/aisles.js';
import {squareRing,streetPads} from './lots/pads.js';
import {carReach} from './lots/reach.js';
import * as clip from './clip.js';

const REACH=46,ZONE=7;

// Low infrared alone also admits bare earth. Require a neighbourhood of bright,
// warm mineral ground so individual vehicles and coloured lines cannot cut holes.
export function excludeSoil(paved,soil,seeds,cols,rows) {
  if (!soil.includes(1)) return;
  const votes=boxSum(soil,cols,rows,4);
  for (let i=0;i<paved.length;i++) if (!seeds[i] && votes[i]>=36) paved[i]=0;
}

/**
 * blocked: Uint8 grid (1 m) of streets, buildings and water; seeds: Uint8 grid of service pavement.
 * Returns a region (rings) or []. Leaves tile.lotRead = {stalls, solid(x,z)} for the lot planner.
 */
export function detectPavement(tile,blocked,seeds,streets=null) {
  const steps=pavementSteps(tile,blocked,seeds,streets);
  for (;;) {const {done,value}=steps.next();if (done) return value;}
}
/** The same in pieces (the ground stage yields between them: world/turns.js). */
export function* pavementSteps(tile,blocked,seeds,streets=null) {
  tile.lotRead={stalls:[],raw:()=>1};
  const evidence=readEvidence(tile),service=planService(tile);
  const sure=clip.union(...service.lanes.map(l=>clip.corridor(l.points,l.half+.2,{cap:'round'})),clip.polygonRegion(service.forecourts));
  if (!evidence) return sure;
  const {imagery}=tile,{cols,rows,step,bounds:[w,n]}=blocked,size=cols*rows;
  const paved=new Uint8Array(size),raw=new Uint8Array(size),soil=new Uint8Array(size);
  // The grey of a cliff beside a lot is no more of the lot.
  const px=metres(imagery,blocked.bounds),bars=blocked.data,hill=hillsides(tile.rawHeight,blocked.bounds);
  for (let r=0,i=0;r<rows;r++) for (let k=0;k<cols;k++,i++) {
    const index=px.v[i];
    if (!px.known[i] || index!==index || hill && !seeds.data[i] && hill(w+(k+.5)*step,n+(r+.5)*step)) continue;
    const s=evidence.stats(w+(k+.5)*step,n+(r+.5)*step),v=(index-s.paved)/(s.green-s.paved);
    if (v>=.17) continue;
    const {chroma,warm,l}=toneOf(px.r[i],px.g[i],px.b[i],s.cast);
    if (!bars[i] && warm>.05 && l>105 && px.r[i]-px.g[i]>7 && px.r[i]-px.b[i]>25) soil[i]=1;
    // Painted stalls and cars are bright or coloured; let them through when infrared is low.
    if (chroma<.2 && warm<.17 || v<.06 && warm<.12) {raw[i]=1;if (!bars[i]) paved[i]=1;}
  }
  const grid={...blocked,data:paved},grow=(source,value)=>distanceTo({...grid,data:source},value).data,where=test=>{const out=new Uint8Array(size);for (let i=0;i<size;i++) if (test(i)) out[i]=1;return out;};
  // The flood and pad finder respect soil. Independent rows can still reclaim
  // their ground through raw and ownGround, as can an explicit mapped lot.
  excludeSoil(paved,soil,seeds.data,cols,rows);
  const plots=tile.region?.arid?dryPlots(blocked,px,seeds.data,tile.vectors):null;
  if (plots) for (let i=0;i<size;i++) if (plots[i] && !seeds.data[i]) paved[i]=0;
  // Close car-sized holes, then remove thin strips.
  let d=grow(paved,1);
  const closed=new Uint8Array(size),core=new Uint8Array(size),wide=new Uint8Array(size);
  for (let i=0;i<size;i++) if (d[i]<=1.5 && !bars[i]) closed[i]=1;
  d=grow(closed,0);
  for (let i=0;i<size;i++) if (d[i]>2.4) {core[i]=1;if (d[i]>4.6) wide[i]=1;}

  const pads=streets?streetPads(tile,blocked,core,d.slice(),streets.data):null;
  if (pads) {const own=seeds.data;seeds={...seeds,data:where(i=>own[i] || pads[i])};}
  // Rows of stalls wherever a lot could be: along what is reached, and on any broad pavement.
  let reached=flood(core,seeds.data,cols,rows,REACH/step);
  const near=grow(where(i=>reached[i] || seeds.data[i]),1),broad=grow(wide,1);
  const zone=createGrid(blocked.bounds,step,Uint8Array);
  // Inside a mapped lot the map gives the outline and the lot planner reads its rows itself (lots/grid.js): stall rows are
  // read here only on paving the map does not outline, where what they stand on is paving too.
  const outlined=createGrid(blocked.bounds,step,Uint8Array);
  for (const p of tile.vectors.parking) if (overlaps(p.box,blocked.bounds)) fillPolygon(outlined,[p.outer,...(p.holes ?? [])],1);
  const depth=grow(outlined.data,0),deepIn=i=>depth[i]>3;
  for (let i=0;i<size;i++) if ((near[i]<=ZONE || broad[i]<=ZONE+4) && !bars[i] && !deepIn(i)) zone.data[i]=1;
  yield;
  const raster=contrastRaster(imagery,zone),rawAt=cellAt({...blocked,data:raw}),blockedAt=cellAt(blocked);
  const solid=distanceTo(blocked,1),wall=cellAt(solid);
  // Rows read whole along mapped aisles outside mapped lots (aisles.js): evidence of what is paving. The lot planner reads rows itself.
  const field=lotField(tile),[pw,pn,pe,ps]=tile.padded,inside=(x,z)=>x>pw+2 && x<pe-2 && z>pn+2 && z<ps-2;
  // A lane is a lot's aisle when the map says so, or when it runs inside a mapped lot.
  const inLot=r=>{const a=r.points[(r.points.length-1)>>1],b=r.points[r.points.length>>1],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;return tile.vectors.parking.some(q=>overlaps(q.box,[x,z,x,z]) && insidePolygon(x,z,q));};
  yield;
  const along=readAisles(field,tile.vectors.roads.filter(r=>r.cls==='service' && /^(parking_aisle|)$/.test(r.service) && !r.bridge && !r.tunnel && overlaps(r.box,tile.bounds,40) && !inLot(r)).map(r=>({...r,lot:r.service==='parking_aisle'})),inside);
  yield;
  const whole=along,solved=layRows(whole,field),held=new Uint8Array(size);
  for (const p of solved) for (let f=-3.4;f<=3.4;f+=.8) for (const r of [-1,0,1]) {
    const k=Math.floor((p.x+p.fx*f+p.ux*r-w)/step),j=Math.floor((p.z+p.fz*f+p.uz*r-n)/step);
    if (k>=0 && j>=0 && k<cols && j<rows && !blocked.data[j*cols+k]) held[j*cols+k]=1;
  }
  let left=0;
  for (let r=0;r<raster.rows;r++) for (let k=0;k<raster.cols;k++) {const i=r*raster.cols+k;if (held[(r>>1)*cols+(k>>1)]) raster.on[i]=0;else left+=raster.on[i];}
  // What whole rows leave (small lots off a street, curves, scraps) is read piece by piece, if enough is left to hold a row.
  yield;
  const nodes=left>1600?joinRows(halves(readRows(raster),raster)):[];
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
  const loose_=set.settle(4);
  // Does the picture show a line or a car where a row would run on?
  const shows=(p,r)=>combAt(raster,p.x,p.z,Math.atan2(r.uz,r.ux),r.pitch).a>.2;
  let rising=solved.filter(p=>{
    let hit=0,hard=0,total=0;
    for (const f of [-.42,-.15,.15,.42]) for (const q of [-.35,0,.35]) {const x=p.x+p.fx*p.depth*f+p.ux*p.pitch*q,z=p.z+p.fz*p.depth*f+p.uz*p.pitch*q;total++;hit+=rawAt(x,z);hard+=blockedAt(x,z)?1:0;}
    // A row read along a mapped aisle runs on between the stalls the comb hears: cars and shade are not pavement.
    const along=p.row?.aisle!=null && within(p.row,p.k);
    return (hit>=total*.4 || along && hit>=total*.15) && hard<2 && near_(evidence,p)<(along?.5:.34);
  });
  // A row stands on ground that is reached, or on a lot the map knows: ponds and roofs show combs too.
  const tally=new Map(),lotted=createGrid(blocked.bounds,step,Uint8Array);
  for (const p of tile.vectors.parking) if (overlaps(p.box,blocked.bounds)) fillPolygon(lotted,[p.outer],1);
  for (const p of rising) {
    const k=Math.floor((p.x-w)/step),j=Math.floor((p.z-n)/step),t=tally.get(p.row) ?? [0,0,0];
    if (k>=0 && j>=0 && k<cols && j<rows) {t[0]++;if (near[j*cols+k]<9 || lotted.data[j*cols+k]) t[1]++;if (lotted.data[j*cols+k]) t[2]++;}
    tally.set(p.row,t);
  }
  const onLot=cellAt(lotted);
  // A row of a mapped lot ends with the lot.
  rising=rising.filter(p=>{const t=tally.get(p.row);return !t[0] || t[1]>t[0]*.3 && (t[2]<t[0]*.6 || onLot(p.x,p.z) || onLot(p.x-p.fx*1.6,p.z-p.fz*1.6));});
  // ...and only where a car can get to it (lots/reach.js); a row it turns away is not carried on by the planner either.
  yield;
  const cars=carReach(tile,cellAt({...blocked,data:core})),before=new Set(rising.map(p=>p.row));
  rising=unbroken(cars.rows(rising));
  for (const p of rising) before.delete(p.row);
  const stalls=cars.rows(loose_);
  const padsOf=far=>where(i=>far[i]<=2.5 && !bars[i]);
  tile.lotRead={stalls,pads:pads?clip.toPolygons(regionOfMask(contour(padsOf(grow(pads,1)),cols,rows,w,n,step))).map(q=>{const outer=squareRing(clip.fromRing(q.outer));return {outer,holes:[],box:extent(outer)};}):[]};
  // Their ground, and the aisle each is entered from, is pavement too.
  const extra=new Uint8Array(size);
  for (const p of rising) ownGround(p,blocked,extra,evidence);
  for (const p of stalls) ownGround(p,blocked,extra,evidence);
  // Where rows stand on pavement no service road reaches, the flood starts from them.
  const starts=where(i=>seeds.data[i] || extra[i]),open=where(i=>core[i] || extra[i]);
  reached=flood(open,starts,cols,rows,REACH/step);
  for (let i=0;i<size;i++) reached[i]=(reached[i] || extra[i]) && (!seeds.data[i] || pads?.[i])?1:0;
  d=grow(reached,1);
  const mask=new Float32Array(size);
  for (let i=0;i<size;i++) if (d[i]<=2.6 && closed[i] || extra[i]) mask[i]=1;
  // A pad is what it was squared to; and what touches a street runs into it, whose own edge then ends it.
  if (pads) {
    const padded=grow(pads,1);
    for (let i=0;i<size;i++) if (!blocked.data[i]) {if (padded[i]<=2.5) mask[i]=1;else if (padded[i]<9 && !extra[i]) mask[i]=0;}
    // The throat: no strip of verge is left between a pad and its street.
    const kerb=grow(streets.data,1);
    for (let i=0;i<size;i++) if (!blocked.data[i] && kerb[i]<=4.2 && padded[i]<=4.2 && kerb[i]+padded[i]<=6.4) mask[i]=1;
    const body=grow(where(i=>mask[i]),1);
    for (let i=0;i<size;i++) if (streets.data[i] && body[i]<=4.2) mask[i]=1;
  }
  // A mapped lot's outline is drawn with care. What the picture adds to it must be broad, or carry stalls: walks and
  // shade along its edge are neither.
  const mapped=createGrid(blocked.bounds,step,Uint8Array);
  for (const p of tile.vectors.parking) if (overlaps(p.box,blocked.bounds)) fillPolygon(mapped,[p.outer,...(p.holes ?? [])],1);
  if (mapped.data.includes(1)) {
    const beside=grow(mapped.data,1),narrow=where(i=>mask[i] && !mapped.data[i]),deep=grow(narrow,0),back=grow(where(i=>deep[i]>4.2),1);
    for (let i=0;i<size;i++) if (mask[i] && !mapped.data[i] && beside[i]<9 && back[i]>4.6 && !extra[i]) mask[i]=0;
  }
  // Where the infrared is a guess, grey says nothing: only rows of stalls that are seen to stand there count.
  const silent=saylessAt(imagery);
  if (silent) for (let i=0;i<size;i++) if (mask[i] && !extra[i] && silent(w+(i%cols+.5)*step,n+((i/cols|0)+.5)*step)) mask[i]=0;
  // Nothing to gain from tiny leftovers.
  return clip.union(clip.dropSmall(regionOfMask(contour(mask,cols,rows,w,n,step)),110),sure);
}
/** Is stall k of a row between two it is heard in, or at most one past the last? */
function within(row,k) {
  const seen=row.seen;
  if (!seen) return false;
  let first=-1,last=-1;
  for (let i=0;i<seen.length;i++) if (seen[i]>.03) {if (first<0) first=i;last=i;}
  return first>=0 && k>=first-1 && k<=last+1;
}
/** Marks the cells of a stall, and of the lane before it where that is not green. */
function ownGround(p,{cols,rows,step,bounds:[w,n],data},extra,evidence) {
  const px=evidence.pixels,least=p.row?.36:.5;
  for (let f=-p.depth/2-5.2;f<=p.depth/2+.3;f+=.45) for (let r=-p.pitch/2-.3;r<=p.pitch/2+.3;r+=.45) {
    const x=p.x+p.fx*f+p.ux*r,z=p.z+p.fz*f+p.uz*r,k=Math.floor((x-w)/step),j=Math.floor((z-n)/step);
    if (k<0 || j<0 || k>=cols || j>=rows) continue;
    const i=j*cols+k;
    if (data[i] || extra[i]) continue;
    if (f>=-p.depth/2-.3 && !p.row) {extra[i]=1;continue;}
    const s=evidence.stats(x,z);
    px.at(x,z);
    // Where the picture says nothing, nothing speaks against it.
    if (px.v!==px.v || (px.v-s.paved)/(s.green-s.paved)<least) extra[i]=1;
  }
}
function near_(evidence,stall) {
  let sum=0,count=0;
  for (const f of [-.3,0,.3]) {const v=evidence.veg(stall.x+stall.fx*stall.depth*f,stall.z+stall.fz*stall.depth*f);if (v!=null) {sum+=v;count++;}}
  return count?sum/count:0;
}

/** A row that a planter or a drive cuts through goes on past it only with a real stretch of stalls. */
function unbroken(stalls) {
  const byRow=new Map(),out=[];
  for (const p of stalls) {if (!byRow.has(p.row)) byRow.set(p.row,[]);byRow.get(p.row).push(p);}
  for (const list of byRow.values()) {
    const parts=[];
    for (const p of list.sort((a,b)=>a.k-b.k)) {const last=parts.at(-1);if (last && p.k-last.at(-1).k<=1) last.push(p);else parts.push([p]);}
    const most=Math.max(...parts.map(q=>q.length));
    for (const q of parts) if (q.length>=5 || q.length===most && most>=3) out.push(...q);
  }
  return out;
}

/** Geodesic flood through open cells from the starts. */
function flood(open,starts,cols,rows,steps) {
  const size=cols*rows,seen=new Uint8Array(size),queue=new Int32Array(size);
  let from=0,to=0;
  for (let i=0;i<size;i++) if (starts[i]) {seen[i]=1;queue[to++]=i;}
  for (let s=1;s<=steps && from<to;s++) for (const end=to;from<end;from++) {
    const i=queue[from],x=i%cols;
    if (x>0 && !seen[i-1] && open[i-1]) {seen[i-1]=1;queue[to++]=i-1;}
    if (x<cols-1 && !seen[i+1] && open[i+1]) {seen[i+1]=1;queue[to++]=i+1;}
    if (i>=cols && !seen[i-cols] && open[i-cols]) {seen[i-cols]=1;queue[to++]=i-cols;}
    if (i+cols<size && !seen[i+cols] && open[i+cols]) {seen[i+cols]=1;queue[to++]=i+cols;}
  }
  for (let i=0;i<size;i++) if (!open[i]) seen[i]=0;
  return seen;
}
