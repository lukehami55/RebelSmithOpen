// Refine grass on the same cover texels read by both the blade sampler
// and the ground shader. Leave paving, planting beds and field rows alone.
export function markTurf({size,data,bounds:[w,n,e]},site,canopy) {
  const plane=size*size*4,cell=(e-w)/size;
  if (!canopy || data.length<plane*4) return;
  const {grid,seg,layers}=canopy;
  for (let j=0,o=0;j<size;j++) for (let i=0;i<size;i++,o+=4) {
    const c=2*plane+o,m=3*plane+o;
    if (data[c+2]<128 || data[m+3]>127 || data[plane+o+3]>60) continue;
    const x=w+(i+.5)*cell,z=n+(j+.5)*cell,k=grid.index(x,z);
    if (k<0 || !layers.valid[k]) continue;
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
