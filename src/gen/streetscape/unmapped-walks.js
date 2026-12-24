// Sidewalks the map does not draw. It has a line for about half of those there are; the rest are laid only on evidence that is right nine
// times in ten: the survey tags the street with a walk on that side, the aerial shows its pale band, or the kerbed street plainly has one
// across the way. How old or closely built a street is does not tell well enough, so nothing is laid on habit alone.
// They are given to the walk planner (walks.js) as lines like the mapped ones, so its pieces, shifts, ramps and joins are the same.
import {pointAt} from '../../core/line.js';
import {isDivided} from '../roads/marking-rules.js';
import {isLoose} from '../roads/surface.js';

const STREET=/^(trunk|primary|secondary|tertiary|unclassified|residential|living_street)$/;
const PLAIN=10.5,HALF=.8,VERGE=2.4,FAR=7,SOME=.12,STEP=6;
const said=v=>v==null || v===''?null:v!=='no' && v!=='none';

/** Which sides of a street lack a mapped walk and yet have one: [left, right], each null or metres from the line to the walk's middle. */
export function walksOf(edge) {
  // Read along the mapped line; an edge drawn against its traffic runs the other way (streetReverse), and so do its sides.
  const turn=list=>list && (edge.streetReverse?list.toReversed():list),found=turn(edge.edging?.walks);
  if (!found || !STREET.test(edge.cls) || edge.link || edge.freeway || edge.bridge || edge.tunnel || edge.roundabout || isLoose(edge)) return [null,null];
  const tags=turn(edge.facts?.walks) ?? [],inner=isDivided(edge)?0:-1;
  // Beside a median the pale band is the median's own top.
  const plain=k=>k!==inner && said(tags[k])!==false && found[k].share<=SOME && found[k].band.score>PLAIN;
  return [0,1].map(k=>{
    // Tagged "separate" is a promise of a line of its own; where the map has none near, it lies elsewhere.
    if (k===inner || found[k].share>SOME || said(tags[k])===false || tags[k]==='separate') return null;
    const seen=plain(k),told=said(tags[k])===true,across=edge.curbed && !edge.oneway && plain(1-k);
    if (!seen && !told && !across) return null;
    // Where it lies: where the picture shows it, else as far from the kerb as the one across the way, else behind a common verge.
    const at=seen?found[k].band.at:across?found[1-k].band.at:edge.half+VERGE;
    return edge.half+Math.max(HALF,Math.min(FAR,at-edge.half));
  });
}

/** Lines for the walk planner, one a street side, each over the whole of its street: the crossing street's pavement cuts its ends. */
export function unmappedWalks(edges) {
  const out=[];
  for (const edge of edges) for (const [k,off] of walksOf(edge).entries()) {
    if (off==null || edge.length<20) continue;
    const n=Math.max(1,Math.round(edge.length/STEP)),side=k?1:-1,points=[];
    for (let i=0;i<=n;i++) {const p=pointAt(edge.points,edge.length*i/n);points.push([p.x-p.dz*off*side,p.z+p.dx*off*side]);}
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
    out.push({id:`${edge.id}/walk${k}`,cls:'footway',sidewalk:true,crosswalk:false,unmapped:true,surface:'concrete',off:off-edge.half,points,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]});
  }
  return out;
}
