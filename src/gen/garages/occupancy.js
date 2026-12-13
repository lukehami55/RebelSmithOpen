import {rng,hashPoint} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {pixelReader} from '../ground/pixels.js';
import {demandRoll} from '../ground/parking-demand.js';

// The roof is usually the last level to fill. An aerial can distinguish an
// empty concrete slab from a busy deck, but not identify a car in a fitted
// stall. Read a neighbourhood across several stalls, not just its centre.
// Sparse paint and expansion joints create a few outliers, not a whole row.
export function roofDemand(reader,x,z) {
  if (!reader) return .23;
  let n=0,vivid=0,edges=0;
  const last=new Int8Array(9).fill(-1);
  const histogram=new Uint8Array(16);
  for (let i=-4;i<=4;i++) {
    let prev=-1;
    for (let j=-4;j<=4;j++) {
      if (!reader.colour(x+1.37*i+.17*j,z+1.37*j-.17*i)) {last[j+4]=prev=-1;continue;}
      const {r,g,b}=reader,tone=Math.min(15,Math.floor((r+g+b)/48));
      if (Math.max(r,g,b)-Math.min(r,g,b)>46) vivid++;
      if (prev>=0 && Math.abs(tone-prev)>=3) edges++;
      if (last[j+4]>=0 && Math.abs(tone-last[j+4])>=3) edges++;
      last[j+4]=prev=tone;
      histogram[tone]++;
      n++;
    }
  }
  if (n<60) return .23;
  let median=0,total=histogram[0];
  while (total<n/2) total+=histogram[++median];
  let contrast=0;
  for (let k=0;k<16;k++) if (Math.abs(k-median)>=3) contrast+=histogram[k];
  // A single cast shadow can split the slab into two very different tones.
  const fraction=Math.min((contrast+.45*vivid)/n,Math.max(0,edges/n-.11));
  return .035+Math.min(.69,Math.max(0,fraction-.055)*2.25);
}

// Each occupied space gets an independent sequence. Skipping a neighbouring
// tile's cars must not advance the generator for this one.
export function deckParking(tile,g) {
  const im=tile.imagery,reader=im?.blocks?.size || im?.color?pixelReader(im):null;
  return (x,z,level,top,stall)=>{
    const [a,b]=fixedOf(x,z,tile.origin),random=rng(hashPoint(a,b,193+level));
    if (top) return random()<roofDemand(reader,x,z)?random:null;
    // Lower levels and short walks to either lift fill first. Only infer this
    // pattern under a deck, never overrule the survey of the exposed roof.
    let rate=.57;
    if (g && stall) {
      const {u,v}=stall;
      const walk=Math.min(u-g.u0+v-g.v0,g.flat?Infinity:g.u1-u+g.v1-v);
      const floor=Math.max(0,level)/(g.levels-1);
      rate=.64-.22*floor+.12*Math.max(0,1-walk/35);
    }
    return demandRoll(random(),a,b,15,221+level)<rate?random:null;
  };
}
