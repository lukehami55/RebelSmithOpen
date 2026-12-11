// Curb ramps where a crossing is painted, with the tactile pad a walker meets before the roadway.
import {pointAt} from '../../core/line.js';
import {crossingOf} from '../streetscape/crossings.js';
import {circle} from '../ground/clip.js';

const PAD=[.62,.41,.06],REACH=3.4;

/** [{x,z,dx,dz}]: the foot of each ramp at the curb, facing out over the crossing. */
export function rampsOf(controls,crossings=[]) {
  const out=[];
  for (const {arms} of controls.values()) for (const arm of arms) {
    const {edge}=arm;
    if (!arm.crosswalk || !edge.curbed || edge.bridge) continue;
    // At both kerbs of the line the crosswalk is painted on (streetscape/crossings.js).
    const c=crossingOf(arm,crossings);
    // A skewed crosswalk meets each kerb further along the street on one side (c.k metres per metre to the right).
    for (const [side,reach] of [[-1,c.left],[1,c.right]]) {
      const f=(c.k ?? 0)*side*reach;
      out.push({x:c.x+c.dx*f-c.dz*side*reach,z:c.z+c.dz*f+c.dx*side*reach,dx:c.dz*side,dz:-c.dx*side});
    }
  }
  return out;
}
export const rampOpenings=(ramps,[w,n,e,s])=>ramps.filter(r=>r.x>w-4 && r.x<e+4 && r.z>n-4 && r.z<s+4).map(r=>circle(r.x-r.dx*.6,r.z-r.dz*.6,1.5,12));

/** Pads on the walk: paint is the tile's Paint. */
export function paintPads(paint,ramps,paths,surfaceAt) {
  paint.level='walk';
  const seen=[],put=r=>{
    for (let d=.35;d<=REACH;d+=.15) {
      const x=r.x-r.dx*d,z=r.z-r.dz*d;
      if (surfaceAt(x,z)!=='sidewalk') continue;
      if (d>1.1 || seen.some(q=>Math.hypot(q[0]-x,q[1]-z)<1.6)) return;
      seen.push([x,z]);
      if ([-.5,.5].every(o=>surfaceAt(x-r.dx*.5-r.dz*o,z-r.dz*.5+r.dx*o)==='sidewalk')) paint.polygon([x,z],-r.dx,-r.dz,[[.1,-.6],[.7,-.6],[.7,.6],[.1,.6]],PAD);
      return;
    }
  };
  for (const p of paths) if (p.crosswalk && p.points.length>1) for (const line of [p.points,p.points.toReversed()]) {
    // From the middle of the crossing out to the curb.
    const l=line.reduce((sum,q,i)=>i?sum+Math.hypot(q[0]-line[i-1][0],q[1]-line[i-1][1]):0,0);
    for (let s=l/2;s>=0;s-=.25) {
      const q=pointAt(line,s);
      if (surfaceAt(q.x,q.z)!=='road') {put({x:q.x,z:q.z,dx:q.dx,dz:q.dz});break;}
    }
  }
  for (const r of ramps) put(r);
  paint.level=null;
}
