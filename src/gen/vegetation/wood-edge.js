// Where a wood ends, and what its brush may stand under.
import {boxBlur,distanceInside,makeGrid} from './raster.js';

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
  return {grid,seg:{mask},depth,wood};
}
