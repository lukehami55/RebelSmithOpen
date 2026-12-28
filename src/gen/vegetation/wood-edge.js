// Where a wood ends, and what its brush may stand under.
import {boxBlur,distanceInside,makeGrid} from './raster.js';
import {viewsOf} from './views.js';
import {mownOf} from '../ground/mown.js';

const AROUND=[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]];
/** Under the outermost crowns of a wood: closed canopy a few metres in, open ground the other way. */
export function atWoodEdge({grid,seg,wood,depth},x,z,rim=2.2,reach=6) {
  const k=grid.index(x,z);
  if (k<0 || !wood || !depth || !seg.mask[k] || depth[k]>rim) return false;
  let into=0,out=0;
  for (const [a,b] of AROUND) {
    const q=grid.index(x+a*reach,z+b*reach);
    if (q<0) continue;
    if (wood[q]) into++;else if (!seg.mask[q]) out++;
  }
  return into>=2 && out>=2;
}

/** Where a point is to the edge of closed canopy: {d: metres inside it (outside: negative, as far as `out`), ox, oz: the way to the light},
 *  or null away from any edge. `mask`: what counts as closed (all crowns, or the woods alone). */
export function rimAt({grid,seg,depth},x,z,{within=4,out=2.4,reach=6,mask=seg.mask}={}) {
  const k=grid.index(x,z);
  if (k<0 || !mask || !depth) return null;
  let ox=0,oz=0,into=0,open=0;
  for (const [a,b] of AROUND) {
    const q=grid.index(x+a*reach,z+b*reach);
    if (q<0) continue;
    const l=Math.hypot(a,b),s=mask[q]?1:seg.mask[q]?0:-1;
    if (s>0) into++;else if (s<0) open++;
    ox-=a/l*s;oz-=b/l*s;
  }
  const l=Math.hypot(ox,oz);
  if (into<2 || open<2 || l<.8) return null;
  ox/=l;oz/=l;
  if (seg.mask[k]) return depth[k]<=within?{d:depth[k],ox,oz}:null;
  for (let s=.5;s<=out;s+=.5) {const q=grid.index(x-ox*s,z-oz*s);if (q>=0 && seg.mask[q]) return {d:.25-s,ox,oz};}
  return null;
}
/** Whether crowns go on from here a dozen metres off: a belt or a clump, not one tree. */
export function closedOn({grid,seg},x,z,reach=12) {
  let on=0;
  for (const [a,b] of AROUND) {const q=grid.index(x+a*reach,z+b*reach);if (q>=0 && seg.mask[q]) on++;}
  return on>=2;
}
const DISC=Array.from({length:40},(_,i)=>{const r=Math.sqrt((i+.5)/40)*9,a=i*2.39996;return [Math.cos(a)*r,Math.sin(a)*r];});
/**
 * What lies under the crowns behind a rim, over a disc of nine metres centred ten in: {closed: share the photograph itself shows as crowns, lawn:
 * share of short even grass between or, with the leaves down, beneath them; bare: that grass where the survey measured no crown either}. Trees on grass stand apart on green, smooth ground; a wood does not.
 */
export function beneath(photo,x,z,{ox,oz}) {
  const {grid,seg,cover}=photo;
  let n=0,closed=0,lawn=0,bare=0;
  for (const [a,b] of DISC) {
    const k=grid.index(x-ox*10+a,z-oz*10+b);
    if (k<0) continue;
    n++;
    if (seg.mask[k]) closed++;
    else if (seg.vegMean && seg.vegMean[k]>.075 && seg.rough[k]<.05) {lawn++;if (!cover?.crowned?.[cover.grid.index(x-ox*10+a,z-oz*10+b)]) bare++;}
  }
  return n?{closed:closed/n,lawn:lawn/n,bare:bare/n}:{closed:1,lawn:0,bare:0};
}
/**
 * (x,z,rim) -> whether brush and low limbs may close the edge of a wood there. Never where a house or a crossing is looked at (views.js), nor
 * where trees stand apart on mown grass; among houses only at a wood that is closed right through. In doubt it stays mown. (In open country a
 * photograph with thin leaves shows half a wood as smooth green: there the measured crowns have a say too.)
 */
export function overgrown(tile,photo) {
  const looked=viewsOf(tile.vectors,tile.bounds),mown=mownOf(tile.vectors,tile.bounds);
  return (x,z,rim)=>{
    if (looked(x,z)) return false;
    const {closed,lawn,bare}=beneath(photo,x,z,rim),lived=mown?.town(x,z)>.2;
    return lived?closed>.92 && lawn<.04:bare<.25;
  };
}
const GAP=2;
/**
 * What the laser says of brush: (x,z) -> 0 nothing there over ground it reached, up to 1 a thicket, or null where it says nothing (no survey,
 * or crowns so dense that it hardly saw the ground). Over a square of five metres; bare stems in winter give back one beam in twenty.
 */
export function brushSeen(cells) {
  if (!cells?.brush) return ()=>null;
  const {bounds:[w,n],cols,rows,bare,brush}=cells;
  return (x,z)=>{
    const i=Math.floor(x-w),j=Math.floor(z-n);
    if (i<GAP || j<GAP || i>=cols-GAP || j>=rows-GAP) return null;
    let low=0,high=0;
    for (let b=j-GAP;b<=j+GAP;b++) for (let a=i-GAP,o=b*cols+a;a<=i+GAP;a++,o++) {low+=bare[o];high+=brush[o];}
    if (low+high<14 || low<6 && high<2) return null;
    const share=high/(low+high);
    return Math.max(0,Math.min(1,(share-.025)/.06));
  };
}
/** What the laser met over a square of a few metres: (x,z,reach) -> {n beams, bare, brush, high: shares of them off the ground, off what stands 1 to 3.4 m
 *  high and off what is higher, top: metres most of the growth below nine reaches, mass: the same of what is no higher than brush, so that no wire
 *  over it counts}, or null where it says too little. */
export function beamsAt(cells) {
  if (!cells?.high) return ()=>null;
  const {bounds:[w,n],cols,rows,bare,brush,high,top}=cells;
  return (x,z,reach=2)=>{
    const i=Math.floor(x-w),j=Math.floor(z-n),g=Math.round(reach);
    if (i<g || j<g || i>=cols-g || j>=rows-g) return null;
    let a=0,b=0,c=0;const tops=[];
    for (let q=j-g;q<=j+g;q++) for (let p=i-g,o=q*cols+p;p<=i+g;p++,o++) {a+=bare[o];b+=brush[o];c+=high[o];if (top[o]) tops.push(top[o]);}
    const all=a+b+c;
    if (all<8) return null;
    tops.sort((p,q)=>p-q);
    const at=l=>l.length?l[Math.floor(l.length*.75)]/10:0;
    return {n:all,bare:a/all,brush:b/all,high:c/all,top:at(tops),mass:at(tops.filter(t=>t<=70))};
  };
}
const CLOSE=2.5;
/** What stands under crowns, for the brush: the crowns the photograph shows and those the survey measured, gaps of a few steps closed (there
 *  the ground is grown up as well). The shape of a canopy, at a metre: {grid, seg: {mask}, depth, wood}. */
export function brushCover({grid:g,seg},crowns) {
  const grid=makeGrid([g.w,g.n,g.e,g.s],1),{width,height,size}=grid,open=new Uint8Array(size).fill(1),mask=new Uint8Array(size);
  for (let j=0,k=0;j<height;j++) for (let i=0;i<width;i++,k++) if (seg.mask[g.index(grid.x(i),grid.z(j))]) open[k]=0;
  for (const c of crowns) if (c.source==='lidar' && c.height>=4 && !c.low) {
    const r=c.radius;
    for (let z=c.z-r;z<=c.z+r;z++) for (let x=c.x-r;x<=c.x+r;x++) if ((x-c.x)**2+(z-c.z)**2<=r*r) {const k=grid.index(x,z);if (k>=0) open[k]=0;}
  }
  const off=distanceInside(open,width,height,1,CLOSE+1);
  for (let k=0;k<size;k++) mask[k]=off[k]<=CLOSE?1:0;
  // (Beyond the reading's border the crowns go on.)
  const depth=distanceInside(mask,width,height,1,40);
  for (let k=0;k<size;k++) {depth[k]=Math.max(0,depth[k]-CLOSE);if (!depth[k] && !open[k]) depth[k]=.5;mask[k]=depth[k]>0?1:0;}
  const wide=boxBlur(boxBlur(mask,width,height,7),width,height,5),wood=new Uint8Array(size);
  for (let k=0;k<size;k++) wood[k]=mask[k] && wide[k]>.6?1:0;
  return {grid,seg:{mask},depth,wood,crowned:open.map(v=>1-v)};
}
