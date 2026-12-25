// Where a drive or a side road crosses the ditch of a country road a pipe carries the water under it: its two mouths stand out of the
// fill, one up the ditch and one down (gen/roads/ditches.js).
import {pointAt} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {beside,ditchAt,ditched} from '../roads/ditches.js';

const STEP=1.5,WIDEST=18,LEAST=2.4,DEEP=.26;
/** put: Placer. Mouths only where the ditch is really there to be crossed. */
export function culverts(tile,put,edges) {
  const crosses=(x,z)=>/^(driveway|road|parking|path|gravel|hard)$/.test(tile.surfaceAt(x,z));
  for (const edge of edges) {
    if (!ditched(edge) || !overlaps(edge.box,tile.bounds,edge.half+WIDEST)) continue;
    for (const side of [-1,1]) {
      let from=null;
      for (let s=STEP;s<edge.length;s+=STEP) {
        const [x,z]=ditchAt(edge,pointAt(edge.points,s),side),on=crosses(x,z);
        if (on && from===null) from=s;
        if (on || from===null) continue;
        const wide=s-from;
        if (wide>=LEAST && wide<=WIDEST) for (const [at,out] of [[from-STEP,-1],[s,1]]) mouth(tile,put,edge,side,at,out);
        from=null;
      }
    }
  }
}

/** One mouth at `at` metres along the edge, looking along it (out 1) or back. */
function mouth(tile,put,edge,side,at,out) {
  // The fill of the crossing runs down over a couple of metres: the pipe ends at its foot.
  const s=at+out*1.15;
  if (s<1 || s>edge.length-1) return;
  const p=pointAt(edge.points,s),[x,z]=ditchAt(edge,p,side);
  if (!put.own(x,z) || tile.surfaceAt(x,z)!=='ground' || !beside(edge,x,z)) return;
  const floor=tile.height(x,z),far=pointAt(edge.points,Math.max(0,Math.min(edge.length,s+out*2))),[u,v]=ditchAt(edge,far,side);
  // Deep enough to need one, against the road's own edge, and still a ditch two metres on.
  if (tile.height(p.x-p.dz*side*(edge.half+.5),p.z+p.dx*side*(edge.half+.5))-Math.max(floor,tile.height(u,v))<DEEP) return;
  // Its foot a little in the mud.
  put.rows.add('road.culvert',x,Math.min(floor,tile.height(u,v))-.05,z,Math.atan2(p.dx*out,p.dz*out));
}
