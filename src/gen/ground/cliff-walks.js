// A path cannot follow a face steeper than it can be climbed: a walk the map draws straight down a cliff ends at the rim, where in life there
// is a stair cut into the rock or nothing at all. What slope a walk has is only known once the ground is graded, so this comes after it.
import {samples} from '../../core/line.js';

// Steeper than the steepest flight of steps (.17 up, .23 along), over REACH metres; a scrap of walk left between two such places goes too.
const STEEP=.74,STEP=.75,REACH=3,SCRAP=7,STUB=4.5,LEAST=2.2;

/** Stretches of a line too steep to walk, [[from, to]] in metres along it. height(x,z) may be null where the ground is not known. */
export function tooSteep(points,height) {
  const list=samples(points,STEP),y=list.map(p=>height(p.x,p.z)),k=REACH/STEP/2,cuts=[];
  for (let i=k;i<list.length-k;i++) {
    const a=y[i-k],b=y[i+k];
    if (a==null || b==null || Math.abs(b-a)<STEEP*(list[i+k].s-list[i-k].s)) continue;
    const from=list[i-k].s,to=list[i+k].s,last=cuts.at(-1);
    if (last && from-last[1]<SCRAP) last[1]=to;else cuts.push([from,to]);
  }
  // Nobody lays a few metres of walk to the edge of nothing.
  const end=list.at(-1).s;
  for (const c of cuts) {if (c[0]<STUB) c[0]=0;if (end-c[1]<STUB) c[1]=end;}
  const at=s=>y[Math.min(list.length-1,Math.round(s/STEP))];
  // One tall step is a wall's, and has its own flight.
  return cuts.filter(([a,b])=>b-a>=REACH && Math.abs(at(b)-at(a))>LEAST);
}
/** The points of a line between two places along it. */
function piece(points,from,to) {
  const list=samples(points,STEP).filter(p=>p.s>=from && p.s<=to);
  return list.map(p=>[p.x,p.z]);
}

/**
 * Takes such stretches out of the tile's plan of walks. field: the finished ground, area: where it is known.
 * -> outlines of what is no longer paved, null when nothing changed
 */
export function endAtRim(tile,field,area) {
  const plan=tile.walkPlan;
  if (!plan?.lines.length) return null;
  const height=(x,z)=>x>area[0]+2 && x<area[2]-2 && z>area[1]+2 && z<area[3]-2?field.base(x,z):null,gone=[],lines=[];
  for (const line of plan.lines) {
    const cuts=line.crossing || line.beside && line.path?.unmapped || line.path?.bridge?[]:tooSteep(line.points,height);
    if (!cuts.length) {lines.push(line);continue;}
    let from=0;
    for (const [a,b] of cuts) {
      const kept=piece(line.points,from,a),cut=piece(line.points,a,b),h=line.half+.12;
      if (kept.length>3) lines.push({...line,points:kept});
      for (let i=1;i<cut.length;i++) {
        const [ax,az]=cut[i-1],[bx,bz]=cut[i],l=Math.hypot(bx-ax,bz-az) || 1,dx=(bx-ax)/l,dz=(bz-az)/l,o=(x,z,s,t)=>[x-dz*h*s+dx*t,z+dx*h*s+dz*t];
        gone.push({outer:[o(ax,az,-1,-.05),o(bx,bz,-1,.05),o(bx,bz,1,.05),o(ax,az,1,-.05)]});
      }
      from=b;
    }
    const rest=piece(line.points,from,Infinity);
    if (rest.length>3) lines.push({...line,points:rest});
  }
  if (!gone.length) return null;
  tile.walkPlan={...plan,lines};
  return gone;
}
