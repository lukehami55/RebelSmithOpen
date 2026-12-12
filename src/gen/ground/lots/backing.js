import * as clip from '../clip.js';
import {collide,corners} from './stalls.js';

// A straight bank beside a radial entrance can meet the existing lot at
// an angle. Join its outer head to the first supporting point on the lot
// rim. Only close a shallow notch with an unbroken paved base.
function headReturn(p,side,lots) {
  const h=p.depth/2+.16,w=p.pitch/2+.16;
  const at=(u,f)=>[p.x+p.ux*side*(w+u)+p.fx*(h-f),p.z+p.uz*side*(w+u)+p.fz*(h-f)];
  const [x,z]=at(0,0);
  let best;
  for (const ring of lots) for (const v of ring) {
    const a=v.X/clip.SCALE-x,b=v.Y/clip.SCALE-z;
    if (Math.abs(a)>5 || Math.abs(b)>5) continue;
    const u=side*(a*p.ux+b*p.uz),f=-(a*p.fx+b*p.fz);
    if (u<1 || u>3.5 || f<1 || f>3.6 || f/u<.45 || f/u>1.6) continue;
    if (!best || f/u<best.slope) best={u,f,slope:f/u};
  }
  if (!best) return;
  const {u,f}=best;
  const base=clip.polygonRegion([{outer:[at(0,f),at(u,f),at(u,f+.5),at(0,f+.5)]}]);
  if (clip.areaOf(clip.subtract(base,lots))>.06) return;
  return {outer:[at(0,0),at(u,f),at(0,f+.1)]};
}

// A fitted row can extend under the tree shadows that stopped the earlier
// pavement flood. Its stall mouths already connect to hard ground. Carry the
// parking surface up to the heads before the curb and height field are made.
// Only claim free ground. A building, path, planted island or mapped surface
// keeps its own footprint. Never bridge a gap between separate runs.
export function backFittedRows(regions,parking) {
  // Reclassify the finished pavement at the door without inserting a
  // raised curb between a hatched access aisle and its receiving walk.
  const aprons=parking.plan.aprons;
  if (aprons?.length) {
    const apron=clip.polygonRegion(aprons.map(a=>({outer:a.ring})));
    // A sub-metre outline setback between building and lot can otherwise
    // leave grass across the door sill. Only use unclaimed ground there.
    const fill=clip.subtract(clip.intersect(apron,regions.ground ?? []),regions.footprints ?? []);
    const walk=clip.union(clip.intersect(apron,regions.lots),fill);
    if (fill.length) {
      regions.ground=clip.subtract(regions.ground,fill);
      regions.pavement=clip.union(regions.pavement,fill);
    }
    regions.lots=clip.subtract(regions.lots,walk);
    regions.walk=clip.union(regions.walk,walk);
  }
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
  const rings=[],painted=[];
  for (const row of parking.plan.rows ?? []) {
    if (row.grid || !row.aisle || row.stalls.length<(row.inset?2:3)) continue;
    for (const p of row.stalls) {
      // A half-metre surface cell centred outside a stripe can still
      // cover it. Support the full cell diagonal at the exposed ends.
      const ring={outer:corners(p,row.pairedAccess?-.4:-.16,row.inset?1.55:.55)};
      rings.push(ring);
      if (row.pairedAccess) painted.push(ring);
    }
    if (row.arc && row.head===1 && !row.inset) {
      for (const side of [-1,1]) {
        const p=row.stalls.at(side<0?0:-1);
        if (p.curvature || p.angled) continue;
        const end=headReturn(p,side,regions.lots);
        if (end) rings.push(end);
      }
    }
  }
  if (!rings.length) return;
  // The mineral-ground mask can run diagonally through an empty row.
  // Only repeated, confirmed paint can supersede that material guess.
  // Explicit dirt and gravel lots are excluded before row fitting.
  if (painted.length && hard?.dirt?.length) {
    const patch=clip.intersect(hard.dirt,clip.polygonRegion(painted));
    if (patch.length) {
      hard.dirt=clip.subtract(hard.dirt,patch);
      hard.asphalt=clip.union(hard.asphalt,patch);
    }
  }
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
