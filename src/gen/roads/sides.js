// A two-way street's cross-section about its through lanes (transition test track, owner 2026-12-11). The map draws one line
// down a street; where a piece gains a lane on one side (a third lane one way, a left-turn bay one way), the road widens on that
// side only and the through lanes of both pieces carry straight on. The old section stood symmetric about the line, so the
// lighter side got an empty band (read as parking) and both kerbs flared at every joint.
//
// Pieces: the through lanes of each direction stand on the line's two sides (the yellow on the line); a shared turning lane in
// the middle (TWLTL, a pocket used both ways) parts them evenly; a left-turn bay used ONE way stands left of that way's through
// lanes, so the other way's lanes (and its kerb) give room, over the joint's taper (MUTCD 3B / AASHTO 9.7: a left-turn bay made
// by widening on the median side; the through lanes it serves stay straight). The pavement is the lanes each side has, plus the
// margin the fuller side keeps (shoulder, gutter, parking), the same on both sides.
import {offsetLine,lengthOf} from '../../core/line.js';
import {asPlanned,specOffsets} from '../streets2/section.js';

const leftOnly=l=>Array.isArray(l) && l.length>0 && l.every(v=>/left|reverse/.test(v));
/** 'forward' | 'backward': the one way a two-way piece's middle lane serves as a left-turn bay (surveyed turns), else null. */
export function bayOf(edge) {
  if (edge.oneway || !(edge.centre>0) || edge.turns?.both || edge.facts?.both || edge.facts?.turns?.both) return null;
  const f=leftOnly(edge.turns?.forward?.[0]),b=leftOnly(edge.turns?.backward?.[0]);
  return f && !b?'forward':b && !f?'backward':null;
}
/** Lane width and kerb margin of a two-way piece as its symmetric section stands (before any fit of its own). */
function plainSection(e) {
  if (!e || e.oneway || !e.lanes) return null;
  const half=e.sideFit?.half ?? e.half,C=e.centre ?? 0,n=Math.max(...e.lanes);
  if (!(n>0)) return null;
  const w=Math.min(e.laneWidth+.3,(half-.35-C/2)/n);
  return {w,margin:Math.max(.35,half-C/2-n*w)};
}
/** The two-way pieces that carry a piece straight on at its two ends (only two streets meet there). */
function neighbours(e) {
  const out=[];
  for (const node of [e.a,e.b]) {
    const others=(node?.edges ?? []).filter(q=>q.edge!==e && q.edge.rank>=4 && !q.edge.link && q.edge.service!=='driveway');
    if (others.length===1 && !others[0].edge.oneway && others[0].edge.name===e.name) out.push(others[0].edge);
  }
  return out;
}
const boxOf=points=>points.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);

/** Sets edge.axis (metres right of the edge's line where its two directions part), edge.laneW, and an asymmetric pavement as a
 *  moved line (edge.shift) and half. Undoes its own earlier fit first, so it can be asked again after widths change. */
export function fitSides(edges) {
  // pockets() reserves a centre band for an odd lane. Where a survey
  // assigns it to one approach, restore the actual routable lane and its
  // ordered turns before deriving the divider, stop line and arrows.
  for (const e of edges) {
    if (e.oneway || !(e.centre>0) || e.bridge || e.link || e.facts?.both || e.facts?.turns?.both || e.turns?.both) continue;
    const k=['forward','backward'].findIndex((key,i)=>{
      const t=e.turns?.[key];
      return t?.length===e.lanes[i]+1 && (leftOnly(t[0]) || t.at(-1)?.length && t.at(-1).every(v=>/right/.test(v)));
    });
    if (k<0) continue;
    e.lanes=e.lanes.slice();e.lanes[k]++;e.centre=0;
  }
  for (const e of edges) {
    if (e.sideFit) {
      if (e.sideFit.s0) {
        e.points=e.points===e.sideFit.moved?e.sideFit.base:offsetLine(e.points,-e.sideFit.s0);
        e.length=lengthOf(e.points);e.box=boxOf(e.points);
        e.shift=(e.shift ?? 0)-e.sideFit.s0;if (Math.abs(e.shift)<1e-9) delete e.shift;
      }
      e.half=e.sideFit.half;delete e.axis;delete e.laneW;delete e.sideFit;
    }
    if (e.oneway || e.single || e.bridge || e.link || !(e.rank>=4) || e.median?.width || !e.lanes || e.freeway) continue;
    const [f,b]=e.lanes,C=e.centre ?? 0,bay=bayOf(e);
    if (f===b && !bay || !(f>0 && b>0)) continue;
    const key=f>b?'forward':'backward',dir=f>b?1:-1;
    const left=!C && Math.abs(f-b)===1 && e.turns?.[key]?.length===Math.max(f,b) && leftOnly(e.turns[key][0]);
    // Planned lists already contain the extra lane. Anchor on the inside
    // boundary of the first continuing lane, in its direction of travel.
    if (asPlanned(e)) {
      if (C || e.facts?.placement || Math.abs(f-b)!==1 || e.laneSpec.some(l=>!['lane','shoulder'].includes(l.kind))) continue;
      const spec=specOffsets(e.laneSpec),s0=dir*(spec.width/2-spec[key][left?1:0]);
      if (Math.abs(s0)>.01 && Math.abs(s0)<=spec.width) move(e,s0);
      continue;
    }
    if (e.laneSpec) continue;
    // Lane width and kerb margin: the street's own, as its plain pieces either side carry them (a mapped lane count's width is
    // the lanes', not room for an extra band), so the through lanes and the kerbs run straight on from them.
    const n=Math.max(f,b),own=plainSection(e),base=neighbours(e).map(plainSection).filter(Boolean),pick=base.length?base.reduce((p,q)=>q.margin<p.margin?q:p):own;
    if (!pick) continue;
    const w=pick.w,margin=Math.min(pick.margin,own?.margin ?? Infinity);
    if (!(w>=2.7)) continue;
    const[cL,cR]=left?[-dir*w,-dir*w]:bay==='forward'?[-C,0]:bay==='backward'?[0,C]:[-C/2,C/2];
    const R=cR+f*w+margin,L=-cL+b*w+margin,s0=(R-L)/2;
    move(e,s0);
    e.half=(L+R)/2;e.laneW=w;e.axis=(cL+cR)/2-s0;
  }
  function move(e,s0) {
    e.sideFit={half:e.half,s0,base:e.points};
    if (Math.abs(s0)>1e-6) {
      e.points=offsetLine(e.points,s0);e.shift=(e.shift ?? 0)+s0;
      e.sideFit.moved=e.points;
      e.length=lengthOf(e.points);e.box=boxOf(e.points);
    }
  }
}
