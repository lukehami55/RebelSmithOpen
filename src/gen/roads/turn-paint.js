import {pointAt,project} from '../../core/line.js';
import {laneOffsets} from './offsets.js';
import {turnOffset} from './slip-turn.js';
import {taggedRound} from '../streetscape/roundabouts.js';

// A curbed receiving road has no auxiliary lane when a one-lane slip
// merges without adding to the lane count. Its outer edge is the kerb.
export function shoulderOnly(edge) {
  if (edge.link) return !!edge.turnFit;
  if (edge.turnAlongside) return true;
  if (!edge.oneway || edge.freeway || edge.facts?.tags?.lane_markings==='yes' || edge.facts?.cycleway) return false;
  for (const n of [edge.a,edge.b]) {
    if (!n?.edges || !n.merge && !n.gore) continue;
    if (!n.edges.some(q=>q.edge.turnFit)) continue;
    const other=n.edges.find(q=>q.edge!==edge && !q.edge.link)?.edge;
    if (!other) continue;
    if (n.gore && edge.b===n && edge.turns?.forward?.at(-1)?.includes('right')) return true;
    if (!edge.curbed && !(n.merge && edge.b===n)) continue;
    if (other.lanes[0]!==edge.lanes[0] || edge.turns?.forward?.at(-1)?.includes('right')) continue;
    if (n.merge || n.gore && !n.channelised && !n.exchange) return true;
  }
  return false;
}

// Continue the inside stripe beyond the pedestrian opening up to the
// first point where it meets the moving lane of the receiving road.
export function mergeGuide(paint,e,cross,colour) {
  if (!cross?.look || e.turnFit?.parallel==null || !e.b.merge) return;
  const other=e.b.edges.find(q=>!q.out && !q.edge.link)?.edge;
  if (!other) return;
  const lanes=laneOffsets(other),limit=lanes.forward.at(-1)+lanes.width/2-.15;
  const {forward,width}=laneOffsets(e),o=forward[0]-width/2+.1;
  const points=[];
  for (let s=e.length-cross.near+.45;s<e.length;s+=.55) {
    const p=pointAt(e.points,s),x=p.x-o*p.dz,z=p.z+o*p.dx;
    const q=project(other.points,x,z);
    if (q.side*q.distance<limit || paint.off?.(x,z)) break;
    points.push([x,z]);
  }
  if (points.length<6) return;
  const saved=paint.covered;
  paint.covered=null;
  paint.ribbon(points,0,.15,colour);
  paint.covered=saved;
}

// Trace the inside edge of a dedicated right turn. At a fork it peels
// from the parallel lane divider. At a merge the guide ends as soon as
// it reaches the outside through lane, clear of the through traffic.
export function turnGuide(paint,e,lo,hi,colour) {
  const exit=e.a.channelised || e.a.exchange,join=e.b.merge;
  if (!exit && !join || !paint.ribbon) return;
  const {forward,width}=laneOffsets(e);
  const inside=forward[0]-width/2+.2;
  const saved=paint.covered;
  const trace=(start,end,offset)=>{
    start=Math.max(lo,start);end=Math.min(hi,end);
    if (end-start<2) return;
    const count=Math.ceil((end-start)/.65),path=[];
    for (let i=0;i<=count;i++) {
      const s=start+(end-start)*i/count,p=pointAt(e.points,s),o=offset(s);
      path.push([p.x-p.dz*o,p.z+p.dx*o]);
    }
    paint.ribbon(path,0,.15,colour);
  };
  if (exit && e.pocket) {
    const start=e.pocket.offset-width/2+.1;
    // Keep one line where they coincide, then split toward the island.
    paint.covered=null;
    const reach=Math.min(e.length*.43,24);
    trace(0,e.length*.65,s=>{
      const t=Math.min(1,s/reach);
      return start+(inside-start)*t*t*(3-2*t);
    });
    paint.covered=saved;
  }
  if (join && !exit && !e.b.channelised) {
    const trunk=e.a.edges.find(q=>!q.out && !q.edge.link)?.edge;
    const outer=trunk?.turns?.forward?.at(-1);
    if (outer?.length===1 && outer[0]==='right') {
      const lanes=laneOffsets(trunk).forward;
      const start=(lanes.at(-2)+lanes.at(-1))/2-trunk.half+e.half;
      if (!Number.isFinite(start)) return;
      paint.covered=null;
      trace(0,e.length*.68,s=>{
        const t=Math.min(1,s/18);
        return start+(inside-start)*t*t*(3-2*t);
      });
      paint.covered=saved;
    } else if (e.turnFit.start) {
      // Long, independently mapped turn-only lanes begin beside the
      // through road. A single guide follows the whole pocket and bend.
      if (e.turnFit.parallel!=null) {
        paint.covered=null;
        trace(26,e.length,s=>turnOffset(e,s,forward[0])-width/2+.1);
        paint.covered=saved;
      } else trace(0,e.length,()=>inside);
    }
  }
}

// Read a narrow transverse stroke separately from the longer zebra bars.
// All offsets are in the crossing frame (positive away from the junction).
export function transverseStroke(imagery,line,lo,hi,from,to) {
  if (!imagery?.color || hi-lo<2) return null;
  const {x,z,dx,dz,k=0}=line,rgb=[];
  const value=(d,r)=>{
    const c=imagery.color(x+(d+k*r)*dx-dz*r,z+(d+k*r)*dz+dx*r,rgb);
    return c?(c[0]+c[1]+c[2])/3:NaN;
  };
  let best=null;
  for (let d=from;d<=to;d+=.15) {
    let votes=0,valid=0,sum=0;
    for (let i=0;i<13;i++) {
      const r=lo+(hi-lo)*(i+1)/14;
      const a=value(d-.55,r),b=value(d+.55,r),v=value(d,r);
      if (!(a>60 && b>60 && v>60)) continue;
      valid++;
      const gain=v-(a+b)/2;
      if (v>145 && gain>9 && v>Math.max(a,b)+3) {votes++;sum+=Math.min(gain,30);}
    }
    if (valid>=11 && votes>=9 && sum>(best?.sum ?? 0)) best={d,sum};
  }
  return best?.d ?? null;
}

// Where a through lane and a turning lane flank a narrow divider,
// a transverse mark may be on just the *receiving* side of the crossing.
// Requiring positive evidence there avoids erasing a bar in shade.
export function dividerBar(edge,line,imagery) {
  const node=edge.b;
  if (!node.divider || !edge.a.channelised || edge.link || !line || !imagery?.color) return null;
  const twin=node.edges.find(q=>q.out && q.edge.b.channelised && !q.edge.link && q.edge.name===edge.name)?.edge;
  if (!twin) return null;
  const near=transverseStroke(imagery,line,-.2,edge.half,1.8,4.5);
  if (near!=null) return null;
  const {x,z,dx,dz}=line;
  const [tx,tz]=twin.points[0],centre=(tz-z)*dx-(tx-x)*dz;
  const lo=centre-twin.half+.35,hi=centre+twin.half-.35;
  const d=transverseStroke(imagery,line,lo,hi,-2.8,-1.15);
  return d==null?null:{lo,hi,d};
}

// The routing engine infers yield priority at a slip merge. Teeth are
// optional paint, so a merge alone cannot establish that they exist.
export function yieldPaint(arm) {
  const e=arm.edge;
  if (e.streetTags?.give_way==='yes' || e.facts?.tags?.road_marking==='give_way') return true;
  const node=e[arm.end];
  if (e.roundApproach) return node.edges.some(q=>q.edge.roundabout && taggedRound(q.edge));
  return !e.link || !node.merge;
}
