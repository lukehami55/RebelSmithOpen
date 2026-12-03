import {Bins} from '../ground/lots/stalls.js';
import {convexHull,region,shapes} from '../recreation/geometry.js';
import {union} from '../ground/clip.js';
import {at} from './recipe.js';

// Each local pair describes the same bay on both neighbouring tiles. Unoccupied bays
// carry pavement and spacing information only. The planner never fills one with a random body.
export function rowBays(slots) {
  const bins=new Bins(18),out=[];
  for (const p of slots) bins.add(p);
  for (const p of slots) {
    let best=null;
    for (const q of bins.near(p.x,p.z,16)) {
      if (q===p || p.kind!==q.kind || Math.abs(p.dx*q.dx+p.dz*q.dz)<.965) continue;
      const x=q.x-p.x,z=q.z-p.z,u=z*p.dx-x*p.dz,v=x*p.dx+z*p.dz;
      if (u<2.5 || u>13.9 || Math.abs(v)>2.5+u*.44) continue;
      if (!best || best.u>u) best={u,q,x,z};
    }
    if (!best) continue;
    const {u,q,x,z}=best,steps=Math.max(1,Math.round(u/Math.max(2.7,Math.min(p.pitch,q.pitch,5.8))));
    const occupancy=Array(steps+1).fill(null);occupancy[0]=p;occupancy[steps]=q;
    out.push({axis:Math.atan2(x,z),pitch:Math.hypot(x,z)/steps,slots:occupancy});
  }
  return out;
}
export function rowAprons(tile,bays) {
  const regions=[];
  for (const row of bays) {
    const p=row.slots[0],q=row.slots.at(-1),x=(p.x+q.x)/2,z=(p.z+q.z)/2;
    if ((tile.imagery.ndvi?.(x,z) ?? 0)>.23) continue;
    const corners=[p,q].flatMap(s=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>at(s.x,s.z,s.yaw,u*(s.w/2+.55),v*(s.l/2+.77))));
    regions.push(region({outer:convexHull(corners),holes:[]}));
  }
  return regions.length?shapes(union(...regions)).map(p=>({...p,kind:'court',finish:'asphalt'})):[];
}
