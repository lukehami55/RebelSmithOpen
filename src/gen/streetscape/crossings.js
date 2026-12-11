// Where people cross a street: one line from kerb to kerb, the same line the crosswalk is painted on, the ramps stand at and
// a median is cut through on, at grade.
import {pointAt,project} from '../../core/line.js';
import {kerbAt} from './sides.js';
import {heading,isMinor} from '../roads/network.js';
import * as clip from '../ground/clip.js';

// A crosswalk's near edge stands this far past the corner (where the arm's kerb meets its neighbour's), its middle this far.
const NEAR=1.125,MIDDLE=2.5,STEADY=6,MAX_SKEW=Math.tan(40*Math.PI/180),MIN_SKEW=Math.tan(6*Math.PI/180);

/** The street's direction about s (metres from the start of points): the chord over a few metres, not one mapped segment. */
export function tangentAt(points,length,s) {
  const a=pointAt(points,Math.max(0,s-STEADY/2)),b=pointAt(points,Math.min(length,s+STEADY/2)),l=Math.hypot(b.x-a.x,b.z-a.z);
  return l>.5?[(b.x-a.x)/l,(b.z-a.z)/l]:(({dx,dz})=>[dx,dz])(pointAt(points,s));
}

/**
 * Where an arm's kerbs meet its neighbours' (metres from the node along the arm, left and right of travel away from it), and the angles
 * the neighbours leave at: [[dLeft,dRight],[angleLeft,angleRight]], null on a side where the kerb runs on (a street straight on, none).
 */
export function cornersOf(arm,left,right) {
  const {edge}=arm,node=edge[arm.end],u=arm.dir;
  if (!node?.edges || !u) return [[null,null],[null,null]];
  let L=null,R=null;
  for (const {edge:o,out} of node.edges) {
    // A slip lane's island is not the street's corner: the crosswalk stays with the streets that meet.
    if (o===edge || isMinor(o) && !o.leg || o.bridge || o.link && !edge.link) continue;
    const v=heading(o,out?'a':'b'),cos=u[0]*v[0]+u[1]*v[1],cross=u[0]*v[1]-u[1]*v[0],angle=Math.atan2(Math.abs(cross),cos);
    // Straight on is no corner; nor a way leaving within 35 degrees (a divided street's other carriageway: its nose is an island's).
    if (angle>165*Math.PI/180 || angle<35*Math.PI/180) continue;
    const side=cross>0?1:-1,h=side>0?right:left,d=Math.max(0,Math.min(26,(o.half+h*Math.cos(angle))/Math.sin(angle)));
    // The nearest neighbour round from the arm on each side.
    if (side>0 && (!R || angle<R.angle)) R={angle,d};
    if (side<0 && (!L || angle<L.angle)) L={angle,d};
  }
  return [[L?.d ?? null,R?.d ?? null],[L?.angle ?? null,R?.angle ?? null]];
}

/**
 * Where a mapped crossing way (a footway or cycleway tagged as a crossing) runs across an arm: {s (metres from the node on the centreline),
 * w (the way's direction there)}, the one nearest the junction within `reach`; null where none does.
 */
export function wayAcross(arm,ways,reach) {
  const {edge}=arm,points=arm.out?edge.points:edge.points.toReversed();
  let best=null,run=0;
  for (let i=1;i<points.length && run<reach;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],ux=bx-ax,uz=bz-az,l=Math.hypot(ux,uz);
    for (const way of ways) {
      const q=way.points ?? way;
      for (let j=1;j<q.length;j++) {
        const [cx,cz]=q[j-1],[ex,ez]=q[j],vx=ex-cx,vz=ez-cz,den=ux*vz-uz*vx;
        if (Math.abs(den)<1e-9) continue;
        const t=((cx-ax)*vz-(cz-az)*vx)/den,r=((cx-ax)*uz-(cz-az)*ux)/den;
        if (t<0 || t>1 || r<0 || r>1) continue;
        const at=run+t*l;
        if (at<.5 || at>reach || best && at>=best.s) continue;
        // The way's own direction across the street: its chord over a few metres either side.
        const m=[cx+vx*r,cz+vz*r],w=chordAt(q,j-1,r,m);
        best={s:at,w,way};
      }
    }
    run+=l;
  }
  return best;
}
function chordAt(q,j,r,m) {
  const lengths=q.map((p,i)=>i?Math.hypot(p[0]-q[i-1][0],p[1]-q[i-1][1]):0),cum=lengths.reduce((a,v,i)=>(a.push((a[i-1] ?? 0)+v),a),[]);
  const here=cum[j]+lengths[j+1]*r,a=pointAt(q,Math.max(0,here-3)),b=pointAt(q,Math.min(cum.at(-1),here+3)),l=Math.hypot(b.x-a.x,b.z-a.z) || 1;
  return [(b.x-a.x)/l,(b.z-a.z)/l];
}

/**
 * Where an arm's crosswalk would stand by what the map says (metres from the node, on the centreline): on a mapped crossing way across
 * the arm; else at a mapped crossing point beside where it would be; else just past the corners. {s, from:'way'|'point'|'corner'}.
 */
export function crossingCandidate(arm,crossings=[]) {
  const {edge}=arm,points=arm.out?edge.points:edge.points.toReversed();
  const way=arm.ways?.length?wayAcross(arm,arm.ways,arm.trim+25):null;
  if (way) return {s:way.s,from:'way',w:way.w};
  const s=Math.min(edge.length,arm.trim+MIDDLE),mid=pointAt(points,s);
  for (const c of arm.near ?? crossings) {
    const p=c.point ?? c;
    if (Math.hypot(p[0]-mid.x,p[1]-mid.z)>Math.min(11,edge.half+4)) continue;
    const q=project(points,p[0],p[1]);
    if (q.distance<edge.half && q.s>1) return {s:Math.max(1.4,q.s),from:'point'};
  }
  return {s,from:'corner'};
}

/** A crosswalk's lean from the angles its arm's neighbours leave the junction at (not their widths): along the cross street where the
 * junction is skewed by 10 degrees or more, else 0. metres along per metre to the right. */
export function cornerLean(arm) {
  const [,[al,ar]]=cornersOf(arm,1,1);
  // Only where one cross street runs straight through (its two arms within 30 degrees of a line): at a five-way junction it does not.
  if (al==null || ar==null || Math.abs(al+ar-Math.PI)>Math.PI/6) return 0;
  const cot=a=>1/Math.tan(a/2),k=(cot(ar)-cot(al))/2;
  return Math.abs(k)<Math.tan(10*Math.PI/180)?0:Math.max(-MAX_SKEW,Math.min(MAX_SKEW,k));
}

/**
 * A planned crosswalk (arm: from planControls): its middle on the centreline s metres from the node, the street's direction there (away
 * from the node), the kerbs each side, and its lean k (metres further from the node per metre to the right). The junction plans it
 * (arm.line: one line square across the whole road, both carriageways and the refuge, where the photograph or the map puts it);
 * unplanned, where crossingCandidate says, square to the street.
 */
export function crossingOf(arm,crossings=[]) {
  const {edge}=arm,points=arm.out?edge.points:edge.points.toReversed(),sign=arm.out?1:-1,along=s=>arm.out?s:edge.length-s;
  const {s,k}=arm.line ?? {s:crossingCandidate(arm,crossings).s,k:0};
  const p=pointAt(points,s),[dx,dz]=tangentAt(points,edge.length,s);
  // Right and left of the way away from the node.
  return {x:p.x,z:p.z,dx,dz,s,k,right:kerbAt(edge,along(s),sign),left:kerbAt(edge,along(s),-sign),edge};
}

/** The extent of a crosswalk along its street, from its middle: [nearest, furthest] metres (negative toward the node). */
export const reachOf=(c,width)=>[-width/2+Math.min(-c.k*c.left,c.k*c.right),width/2+Math.max(-c.k*c.left,c.k*c.right)];

/** Every crossing line of a tile's plan: [{x,z,dx,dz (along the street, away from the node),left,right,edge}]. */
export function crossingLines(controls,crossings) {
  const out=[];
  for (const {arms,cluster} of controls.values()) for (const arm of arms) if (arm.crosswalk && !arm.edge.bridge) out.push({...crossingOf(arm,crossings),arm,cluster});
  return out;
}

/** Where crossings pass through medians: the strips to open, at grade. */
export function medianCuts(lines,paths,whole,width=2.6) {
  if (!whole.length) return [];
  const strips=[];
  for (const c of lines) {
    // Along the crosswalk: across the street, leaning with its skew.
    const k=c.k ?? 0,nx=-c.dz+c.dx*k,nz=c.dx+c.dz*k,far=c.right+30,near=c.left+30;
    strips.push(clip.corridor([[c.x-nx*near,c.z-nz*near],[c.x+nx*far,c.z+nz*far]],width/2));
  }
  for (const p of paths) if (p.crosswalk && p.points.length>1) strips.push(clip.corridor(p.points,Math.max(1.2,(p.width ?? width)/2),{cap:'square'}));
  return strips.length?clip.intersect(clip.union(...strips),whole):[];
}
