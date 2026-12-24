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
