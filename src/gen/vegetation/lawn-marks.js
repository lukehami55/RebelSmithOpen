// Two more things plants and people do to a lawn, written into the tile's cover after the turf is marked (turf.js): how much of the ground lies
// under crowns that shed their leaves (layer 2, green, on open ground only: paving keeps its age there), and the strip along a fence no mower reaches.
import {hashPoint} from '../../core/rng.js';
import {gapTo} from '../../world/clearance.js';

export function markLawns(tile,canopy,evergreens=[]) {
  const {size,data,bounds:[w,n,e]}=tile.cover,plane=size*size*4,cell=(e-w)/size;
  if (data.length<plane*4) return;
  for (const c of tile.space?.claims ?? []) {
    if (c.kind!=='fence' || c.y0>.3 || hashPoint(Math.round(c.box[0]),Math.round(c.box[1]),53)%100>62) continue;
    each(c.box,.45,(o,x,z)=>{
      if (!data[o] || data[plane*2+o+2]<128 || gapTo(c.shape,x,z)>.42) return;
      const move=Math.round(data[o]*.62);
      data[o]-=move;data[o+2]=Math.min(255,data[o+2]+move);
    });
  }
  // The crowns of the photo reach past the tile alike from both sides; what stands green all year drops little.
  const {grid,seg}=canopy ?? {},stand=evergreens.map(t=>[t.x,t.z,t.radius*1.15]);
  for (let j=0,o=0;j<size;j++) for (let i=0;i<size;i++,o+=4) {
    const g=plane*2+o+1;
    // Rows keep their code, and so does the first step from the paving, which the eye blends with it.
    if (data[plane*2+o+2]<140 || data[plane+o+3]) continue;
    if (!canopy) {data[g]=0;continue;}
    const x=w+(i+.5)*cell,z=n+(j+.5)*cell;
    let sum=0;
    for (let a=0;a<9;a++) {const r=a?a%2?1.3:2.6:0,k=grid.index(x+Math.cos(a*.785)*r,z+Math.sin(a*.785)*r);if (k>=0 && seg.mask[k]) sum++;}
    data[g]=Math.round(sum/9*255);
  }
  for (const [x0,z0,r] of stand) each([x0-r,z0-r,x0+r,z0+r],0,(o,x,z)=>{
    const g=plane*2+o+1;
    if (data[g+1]>=140 && !data[plane+o+3] && Math.hypot(x-x0,z-z0)<r) data[g]=Math.round(data[g]*.3);
  });
  function each(box,reach,visit) {
    for (let r=Math.max(0,Math.floor((box[1]-reach-n)/cell));r<=Math.min(size-1,Math.floor((box[3]+reach-n)/cell));r++)
      for (let k=Math.max(0,Math.floor((box[0]-reach-w)/cell));k<=Math.min(size-1,Math.floor((box[2]+reach-w)/cell));k++) visit((r*size+k)*4,w+(k+.5)*cell,n+(r+.5)*cell);
  }
}
