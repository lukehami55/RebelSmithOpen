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
  if (k<0 || !mask) return null;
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
  for (let s=.5;s<=out;s+=.5) {const q=grid.index(x-ox*s,z-oz*s);if (q>=0 && mask[q]) return {d:.25-s,ox,oz};}
  return null;
}
/** Whether crowns go on from here a dozen metres off: a belt or a clump, not one tree. */
export function closedOn({grid,seg},x,z,reach=12) {
  let on=0;
  for (const [a,b] of AROUND) {const q=grid.index(x+a*reach,z+b*reach);if (q>=0 && seg.mask[q]) on++;}
  return on>=2;
}
/** An opening a few steps wide among crowns: grown up with brush, wherever nobody mows. */
export function gapAt({grid,seg},x,z,reach=5) {
  const k=grid.index(x,z);
  if (k<0 || seg.mask[k]) return false;
  let on=0;
  for (const [a,b] of AROUND) {const q=grid.index(x+a*reach,z+b*reach);if (q>=0 && seg.mask[q]) on++;}
  return on>=5;
}
