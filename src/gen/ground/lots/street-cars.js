// How full the kerbs of a street of homes stand, from the aerial photograph. One car under a tree is too doubtful to be set down where it
// seems to be; but on a street where every third kerb bay in the open holds something like a car, cars stand along the whole of it.
import {Bins} from './stalls.js';

/** The cut for doubtful cars (car-reader.js), and how far round a stall its street is asked. */
export const DOUBTFUL=.3;
const ROUND=110;
/**
 * Share of the bays in the open that hold something -> share that are taken. In twenty-four neighbourhoods the reading said .34 to .51 where
 * the photographs from the street showed both kerbs full, .11 to .25 on old streets with a car before every other home, and .04 to .1 in
 * new ones with none: so much is shadow, and of the cars it finds rather less than half.
 */
export const taken=share=>Math.max(0,Math.min(.92,(share-.075)*2.4));

/**
 * bays: the legal kerb bays ({x,z,fx,fz,curb}), calls: the reading at DOUBTFUL -> (x,z) => {share taken, weight 0..1 by how many bays round
 * about could be seen}, or null where nothing can be.
 */
export function kerbFill(tile,bays,calls) {
  const [w,n,e,s]=tile.bounds,photo=tile.imagery,cars=new Bins(),used=new Set(),seen=[];
  for (const q of calls) cars.add(q);
  // Open to the sky, and neither in deep shade nor green: there a car would have shown.
  const open=p=>[-1.6,0,1.6].every(d=>{const x=p.x+p.fx*d,z=p.z+p.fz*d,c=photo.color(x,z);return c && c[0]+c[1]+c[2]>150 && !(photo.ndvi(x,z)>.18);});
  for (const p of bays) {
    if (!p.curb || p.x<w || p.x>=e || p.z<n || p.z>=s) continue;
    let best=null,least=3.2;
    for (const q of cars.near(p.x,p.z,4)) {
      const dx=q.x-p.x,dz=q.z-p.z,along=Math.abs(dx*p.fx+dz*p.fz),across=dx*(p.ox-p.x)+dz*(p.oz-p.z);
      // Along the kerb, not across it, and no further out than a parked car stands: beyond that they drive.
      if (used.has(q) || Math.abs(dx*p.fz-dz*p.fx)>1.6 || across<-1.1*Math.hypot(p.ox-p.x,p.oz-p.z) || Math.abs(Math.cos(q.angle)*p.fx+Math.sin(q.angle)*p.fz)<.9 || along>=least) continue;
      best=q;least=along;
    }
    if (best) used.add(best);
    if (best || open(p)) seen.push([p.x,p.z,best?1:0]);
  }
  if (seen.length<6) return null;
  return (x,z)=>{
    let all=0,held=0;
    for (const [a,b,car] of seen) {const d=Math.hypot(a-x,b-z);if (d<ROUND) {const k=1-d/ROUND*.7;all+=k;held+=car*k;}}
    return all<4?null:{share:taken(held/all),weight:all/(all+9)};
  };
}
