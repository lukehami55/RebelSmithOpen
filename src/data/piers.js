// A street or walk mapped along a pier is the pier's own deck (gen/water/docks.js): laid on the sea bed it would lie under water.
import {insidePolygon,overlaps} from './geography.js';
import {project,samples} from '../core/line.js';

/** Ways that do not lie on a mapped pier over water. Ways called bridges keep their own decks. */
export function ashore(ways,piers,water) {
  const list=piers.filter(d=>d.outer && d.kind==='pier').map(d=>({...d,holes:d.holes ?? []})),wet=water.filter(w=>w.outer);
  const lines=piers.filter(d=>d.points?.length>1 && /^(pier|dock|boardwalk)$/.test(d.kind));
  if ((!list.length && !lines.length) || !wet.length) return ways;
  return ways.filter(r=>{
    if (r.bridge || r.tunnel) return true;
    const areas=list.filter(d=>overlaps(d.box,r.box));
    // A pier may be mapped as a centreline rather than an outline.
    // Require a matching pedestrian alignment, not a crossing or the
    // neighbouring quay walk. Preserve mixed approaches on dry land.
    const paths=lines.length && !r.crosswalk && /^(footway|pedestrian|path|cycleway)$/.test(r.cls)
      ?lines.filter(d=>overlaps(d.box,r.box,1.25) && !(r.width && d.width && r.width>d.width+.4)):[];
    if (!areas.length && !paths.length) return true;
    const pts=samples(r.points,6);
    let on=0,along=0;
    for (const p of pts) {
      if (!wet.some(w=>insidePolygon(p.x,p.z,w))) continue;
      if (areas.some(d=>insidePolygon(p.x,p.z,d))) {on++;continue;}
      if (paths.some(d=>{
        const q=project(d.points,p.x,p.z);
        return q && q.distance<Math.min(1.25,(d.width ?? 1.5)/2) && Math.abs(q.dx*p.dx+q.dz*p.dz)>.94;
      })) along++;
    }
    return on<pts.length*.6 && on+along<pts.length*.85;
  });
}
