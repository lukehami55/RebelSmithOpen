// The laid walks and squares of kept grounds as distant country shows them: strips and sheets in the colour the near tiles pour them
// (streetscape/walk-widths.js, foot-paving.js), so that no lawn grows walks when its tile arrives.
import {lengthOf,samples} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {groundsOf,laidWalk} from './tended.js';

/** Poured and brick, linear, as the page tones them in a distant strip (render/ground-materials.js farToned). */
export const POURED=[.33,.318,.29],BRICK=[.2,.09,.065];
const LAID=/brick|sett|paving_stones|pavers|cobble/;

/** [{points: samples of a line, half, tone} | {ring, tone}] within bounds. */
export function farWalks(v,bounds) {
  const out=[];
  if (!v.zones?.length && !v.land?.length && !v.paved?.length) return out;
  const on=groundsOf(v),strips=[],by=new Map(),tone=brick=>brick?BRICK:POURED;
  for (const p of v.paths ?? []) {
    if (!laidWalk(p) || p.sidewalk || p.bridge || p.tunnel || /asphalt/.test(p.surface ?? '') || p.points.length<2) continue;
    const m=p.points[p.points.length>>1],place=on(m[0],m[1]);
    if (!place) continue;
    const make=LAID.test(p.surface ?? '')?'laid':/concrete/.test(p.surface ?? '')?'poured':'open',sum=by.get(place.id) ?? by.set(place.id,{laid:0,all:0}).get(place.id),long=lengthOf(p.points);
    sum.all+=long;if (make==='laid') sum.laid+=long;
    if (overlaps(p.box,bounds)) strips.push({p,make,sum});
  }
  // A walk nobody tagged is laid like most of the walks of the place, as near by (foot-paving.js).
  for (const {p,make,sum} of strips) out.push({points:samples(p.points,16),half:p.width?Math.min(3,p.width/2):p.cls==='pedestrian'?2.2:1.3,tone:tone(make==='laid' || make==='open' && sum.laid>sum.all*.6)});
  for (const p of v.paved ?? []) if (p.kind==='plaza' && p.outer?.length<=40 && !p.holes?.length && !/asphalt|gravel|dirt|grass/.test(p.surface ?? '') && overlaps(p.box,bounds)) out.push({ring:p.outer,tone:tone(LAID.test(p.surface ?? ''))});
  return out;
}
