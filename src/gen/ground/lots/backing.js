import * as clip from '../clip.js';
import {collide,corners} from './stalls.js';

// A fitted row can extend under the tree shadows that stopped the earlier
// pavement flood. Its stall mouths already connect to hard ground. Carry the
// parking surface up to the heads before the curb and height field are made.
// Only claim free ground. A building, path, planted island or mapped surface
// keeps its own footprint. Never bridge a gap between separate runs.
export function backFittedRows(regions,parking) {
  const hard=regions.hardGround;
  if (hard?.asphalt?.length && parking.plan.borders?.length) {
    const borders=parking.plan.borders.filter(b=>!parking.stalls.some(p=>collide(b.outer,corners(p))));
    const strip=clip.intersect(hard.asphalt,clip.polygonRegion(borders));
    if (strip.length) {
      hard.asphalt=clip.subtract(hard.asphalt,strip);
      hard.all=regions.hard=clip.subtract(regions.hard,strip);
      regions.pavement=clip.subtract(regions.pavement,strip);
      regions.ground=clip.union(regions.ground,strip);
    }
  }
  const rings=[];
  for (const row of parking.plan.rows ?? []) {
    if (row.grid || !row.aisle || row.stalls.length<(row.inset?2:3)) continue;
    for (const p of row.stalls) rings.push({outer:corners(p,-.16,row.inset?1.55:.55)});
  }
  if (!rings.length) return;
  const parts=clip.fillet(clip.polygonRegion(rings),.4);
  // The flood and pavement outlines are simplified separately. A shared
  // edge can miss by millimetres and leave a second curb across the mouths.
  // Lap into the existing paving, keeping the protected cuts exact.
  const fill=clip.intersect(parts,regions.ground);
  if (!fill.length) return;
  const lap=clip.intersect(parts,clip.offset(fill,.04));
  const add=clip.dropSmall(clip.subtract(lap,regions.footprints,regions.walk,regions.trail),.45);
  if (!add.length) return;
  regions.ground=clip.subtract(regions.ground,add);
  // Preserve the shared swept edge here too. A local row must not
  // simplify unrelated road bends elsewhere in the same tile.
  for (const key of ['lots','curbed','pavement']) regions[key]=clip.union(regions[key],add);
}
