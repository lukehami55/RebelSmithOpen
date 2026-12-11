import * as clip from '../clip.js';
import {corners} from './stalls.js';

// A fitted row can extend under the tree shadows that stopped the earlier
// pavement flood. Its stall mouths already connect to hard ground. Carry the
// parking surface up to the heads before the curb and height field are made.
// Only claim free ground. A building, path, planted island or mapped surface
// keeps its own footprint. Never bridge a gap between separate runs.
export function backFittedRows(regions,parking) {
  const rings=[];
  for (const row of parking.plan.rows ?? []) {
    if (row.grid || !row.aisle || row.stalls.length<3) continue;
    for (const p of row.stalls) rings.push({outer:corners(p,-.16,.55)});
  }
  if (!rings.length) return;
  const parts=clip.fillet(clip.polygonRegion(rings),.4);
  const free=clip.subtract(regions.ground,regions.footprints,regions.walk,regions.trail);
  const add=clip.dropSmall(clip.intersect(parts,free),.45);
  if (!add.length) return;
  regions.ground=clip.subtract(regions.ground,add);
  for (const key of ['lots','curbed','pavement']) regions[key]=clip.clean(clip.union(regions[key],add),.025);
}
