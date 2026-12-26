// Refine grass on the same cover texels read by both the blade sampler
// and the ground shader. Leave paving, planting beds and field rows alone.
/** kept(x,z): whether somebody mows under the trees there. */
export function markTurf({size,data,bounds:[w,n,e]},site,canopy,kept=()=>true) {
  const plane=size*size*4,cell=(e-w)/size;
  if (!canopy || data.length<plane*4) return;
  const {grid,seg,layers,cover}=canopy;
  for (let j=0,o=0;j<size;j++) for (let i=0;i<size;i++,o+=4) {
    const c=2*plane+o,m=3*plane+o;
    if (data[c+2]<128 || data[m+3]>127 || data[plane+o+3]>60) continue;
    const x=w+(i+.5)*cell,z=n+(j+.5)*cell,k=grid.index(x,z);
    if (k<0 || !layers.valid[k]) continue;
    // Beneath closed crowns nobody mows round lies the wood's own floor, from a step behind its edge on.
    const deep=cover?cover.depth[cover.grid.index(x,z)] ?? 0:0;
    if (deep>1 && !site.lawnAt?.(x,z) && !site.cropAt(x,z) && !kept(x,z)) {
      const share=Math.min(1,(deep-1)/2);
      for (const [q,k] of [[0,share],[1,share],[2,share*.75]]) {const move=Math.round(data[o+q]*k);data[o+q]-=move;data[o+3]=Math.min(255,data[o+3]+move);}
      continue;
    }
    // Cut strips can have inherited the old forest-floor label before
    // the road profile was available. Return its weight to low grass.
    if (data[o+3]) {
      const to=site.cutAt?.(x,z)?o+2:site.lawnAt?.(x,z)?o:-1;
      if (to>=0) {data[to]=Math.min(255,data[to]+data[o+3]);data[o+3]=0;}
    }
    if (data[o]<70) continue;
    const edge=(data[c+2]-128)/32;
    const shade=layers.luma[k]<seg.lawn*.62 || seg.mask[k];
    if (shade) {
      // A trunk ring corroborates the shade. Keep this grass cooler
      // than the sunlit verge without drying out an ordinary shadow.
      if (data[m+2]%51) data[c]=Math.min(255,data[c]+21);
      continue;
    }
    let dry=0,rough=0;
    if (edge<2.6 && layers.luma[k]>seg.lawn*.86) {
      const green=seg.vegMean[k]/Math.max(.04,seg.floor);
      dry=Math.max(0,Math.min(.85,(1.45-green)*.8))*(1-edge/2.6);
    }
    if (edge>.6 && seg.rough[k]>.045 && seg.vegMean[k]>seg.floor && site.bankAt(x,z)) {
      rough=Math.min(.9,(seg.rough[k]-.045)*17);
    }
    const move=Math.round(data[o]*Math.max(dry,rough));
    if (!move) continue;
    data[o]-=move;
    const channel=o+(rough>dry?2:1);
    data[channel]=Math.min(255,data[channel]+move);
    if (dry>rough) data[c]=Math.round(data[c]*(1-dry));
  }
}
