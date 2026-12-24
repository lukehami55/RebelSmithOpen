// One carriageway through all the pieces it is mapped in. Where a one-way carriageway gains or loses a lane the map draws one
// line on, but on the road the through lanes keep their places and the new lane opens on one side: where a ramp joins or leaves,
// on the ramp's side; on a freeway otherwise on the right; on a street before a junction on the left (a turn pocket). A run of pieces
// with one count is moved sideways as a whole, so its through lanes continue those of the narrower pieces at its ends.
import {lengthOf,offsetLine} from '../../core/line.js';
import {heading,isMinor} from './network.js';
import {laneOffsets} from './offsets.js';
import {asPlanned} from '../streets2/section.js';
import {completeApproaches,fitShifts} from './transitions.js';
import {isDivided,isSlip} from './marking-rules.js';

const HOPS=12;
const through=e=>e.oneway && !e.link && !isMinor(e) && e.rank>=4 && e.lanes?.[0]>0;
const dirOf=(e,end)=>heading(e,end);

/** The piece that carries a one-way carriageway on from one end: {edge, links:[{edge, out}]} or null. */
function onward(edge,end) {
  const node=edge[end],leaving=end==='b',me=dirOf(edge,end);
  let best=null;
  const links=[];
  for (const q of node.edges) {
    if (q.edge===edge || !q.edge.oneway || q.edge.service==='driveway' || q.edge.cls==='track') continue;
    // Downstream of my end things leave the node; upstream they enter it.
    if (q.out!==leaving) continue;
    const h=dirOf(q.edge,q.out?'a':'b'),dot=me[0]*h[0]+me[1]*h[1];
    if (q.edge.link && !edge.link) {links.push({edge:q.edge,dot,h});continue;}
    if (q.edge.link!==edge.link || q.edge.rank<edge.rank-1 || dot>-.82) continue;
    if (!best || dot<best.dot) best={edge:q.edge,dot};
  }
  return best?{edge:best.edge,links,node}:{edge:null,links,node};
}
// Which side of travel a ramp lies on, seen from the carriageway at that node: 1 right, -1 left.
function sideOf(edge,end,link) {
  const t=dirOf(edge,end),along=end==='b'?[-t[0],-t[1]]:t,h=link.h;
  return along[0]*h[1]-along[1]*h[0]>0?1:-1;
}

// The survey's turn lanes of a piece: {L, R} lanes that only turn left at the left, only right at the right, or null.
function turnSides(e) {
  const t=e.turns?.forward,n=e.lanes[0];
  if (t?.length!==n) return null;
  const only=re=>l=>l.length && l.every(v=>re.test(v)),lead=t.findIndex(l=>!only(/left|reverse/)(l)),trail=t.toReversed().findIndex(l=>!only(/right/)(l));
  const L=lead<0?n:lead,R=trail<0?n:trail;
  return L+R<n?{L,R}:null;
}
// Through lanes of a piece: its count less the turn lanes the survey names.
const throughOf=e=>{const t=turnSides(e);return t?e.lanes[0]-t.L-t.R:e.lanes[0];};

/**
 * Sets edge.shift (metres right of travel the cross-section stands off its mapped line) and moves the line. Every piece keeps its THROUGH
 * lanes about its mapped line, so they carry on from piece to piece whatever turn lanes open beside them. The through lanes are those the
 * survey's turn lanes leave, else as many as the pieces on either side carry through (one hop further, so neighbouring tiles agree); where
 * the extra lanes stand: as the turn lanes say, else on a ramp's side, on a freeway at the right, on a street before a junction at the left.
 * Lanes are where the cross-section puts them (offsets.js), whatever their widths.
 */
export function alignRuns(edges,imagery) {
  completeApproaches(edges,imagery);
  fitShifts(edges);
  const done=new Set(),inferred=[];
  for (const edge of edges.toSorted((a,b)=>a.id<b.id?-1:1)) {
    if (done.has(edge) || !through(edge) || edge.roundabout) continue;
    const n=edge.lanes[0],run=[edge];
    let up=null,down=null;
    for (const [end,push] of [['a',e=>run.unshift(e)],['b',e=>run.push(e)]]) {
      let at=edge,k=0;
      for (;k<HOPS;k++) {
        const next=onward(at,end==='a'?'a':'b');
        if (!next.edge || next.edge.lanes?.[0]!==n || run.includes(next.edge)) {
          if (end==='a') up={...next,from:at};else down={...next,from:at};
          break;
        }
        push(next.edge);at=next.edge;
      }
    }
    for (const e of run) done.add(e);
    // Pieces the survey gives turn lanes keep their own; the others carry the carriageway's base lanes through (the fewest along it, up to
    // HOPS pieces either way), and the lanes it gained since are on the sides they opened on (gained).
    const {T0,kL0,approach}=gained(run,n,edge);
    // Lanes gained approaching a junction are its turn lanes (MUTCD 3B: a turn bay's lane line is solid, its lanes carry arrows): the
    // pocket's lanes on the left turn left, the kerb lanes on the right turn right. Only where the survey names no turns, and only on a
    // run that reaches the junction or widens again toward it.
    const next=onward(run.at(-1),'b').edge,reaches=streetsAt(run.at(-1).b)>=3 || next?.lanes?.[0]>n;
    if (approach && T0<n && reaches && !edge.freeway && edge.rank<8) {
      const R=n-T0-kL0,list=[...Array(kL0).fill(['left']),...Array(T0).fill(['through']),...Array(R).fill(['right'])];
      for (const e of run) if (!e.turns?.forward && e.lanes?.[0]===n) inferred.push([e,list]);
    }
    // A survey often labels the outside turn only on the final piece of a queue.
    // Carry that role back through blank lanes, never over an explicit movement.
    const last=run.at(-1),final=turnSides(last);
    // At a channelised corner the mapped slip fixes the outer kerb. A
    // guessed single pocket must not move the carriageway a lane across
    // the refuge. Preserve the divided-road fit there unless surveyed.
    const slip=n-T0===1 && [...run.map(e=>e.a),last.b,up?.edge?.a].some(node=>node?.edges.some(q=>isSlip(q.edge)));
    let distance=0;
    for (const e of run.toReversed()) {
      distance+=e.length;
      if (final && distance<=220 && e!==last && !e.freeway && e.name===last.name && streetsAt(e.b)<=2) {
        const prev=e.turns?.forward;
        const list=last.turns.forward.map((t,i)=>((i<final.L || i>=n-final.R) && !prev?.[i]?.some(v=>v!=='none'))?t:prev?.[i] ?? []);
        if (list.some(t=>t.length)) e.turns={...e.turns,forward:list};
      }
      if (streetsAt(e.a)>2) distance=Infinity;
      // A median-side gain and a kerb-side gain must cancel. Use the same
      // ordered through block for the geometry as for the inferred turn list.
      const c=laneOffsets(e).forward,own=turnSides(e),T=own?n-own.L-own.R:T0,kL=own?own.L:slip && isDivided(e)?0:kL0,planned=asPlanned(e);
      if (c.length!==n || T===n && !planned) continue;
      // A planned piece's through lanes stand about its line (OSM's placement when none is tagged: the middle of the lanes), whatever lies
      // beyond them at the kerbs; the old kit's cross-section keeps its own offset (a freeway's toward its wide shoulder).
      const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,shift=(planned?0:mean(c))-mean(c.slice(kL,kL+T));
      // Where a street parts, two runs may both take in a piece: it moves to its place once, not as far again.
      const move=shift-(e.shift ?? 0);
      if (Math.abs(move)<1e-9) continue;
      e.shift=shift;
      e.points=offsetLine(e.points,move);
      e.length=lengthOf(e.points);
    }
  }
  // Set once every run is placed, so no run reads another's inferred turns.
  for (const [e,list] of inferred) if (!e.turns?.forward) e.turns={...(e.turns ?? {}),forward:list,inferred:true};
}

/** The pieces of a carriageway beyond a run, outward from its `end` piece, within REACH metres of it (every tile that paints the run holds
 *  them all): [{edge, links, node}] (node: the joint before that piece). */
const REACH=250;
function chainFrom(run,end) {
  const out=[],seen=new Set(run);
  let at=end==='b'?run.at(-1):run[0],went=0;
  for (let k=0;k<HOPS && went<REACH;k++) {
    const next=onward(at,end);
    // Only while the lanes come no more (non-increasing outward): the walk stops where the street widens again, so it stays short.
    if (!next.edge || seen.has(next.edge) || !(next.edge.lanes?.[0]>0) || next.edge.lanes[0]>at.lanes[0]) break;
    out.push(next);seen.add(next.edge);at=next.edge;went+=next.edge.length;
  }
  return out;
}
const streetsAt=node=>node?.edges.filter(q=>!isMinor(q.edge)).length ?? 0;
/**
 * The base (through) lanes a run carries and how many of its extra lanes stand on the left: the base is the fewest lanes the carriageway
 * carries through near it; each lane it gains on the way from the nearest such piece opens on the side US streets open it: a ramp's side
 * where a ramp joins or leaves, a freeway's right, a turn pocket's left on the piece that reaches a junction, else the right (a turn lane
 * at the kerb, which opens further back). Lanes the carriageway loses go from the right first.
 */
function gained(run,n,edge) {
  // A distant piece without a survey or a width reading carries a class
  // default. Its guessed count must not move this run by half a lane when
  // that piece enters a neighbouring tile's measurement window.
  const down=chainFrom(run,'b'),up=chainFrom(run,'a');
  const thru=e=>e.sure<=.2 && !e.turns && !e.width?n:throughOf(e);
  const B=Math.max(1,Math.min(n,...down.map(q=>thru(q.edge)),...up.map(q=>thru(q.edge))));
  if (B>=n) return {T0:n,kL0:0,approach:false};
  const side=(piece,links,from,fromEnd)=>{
    if (links?.length) return sideOf(from,fromEnd,links[0]);
    if (piece.freeway || piece.rank>=8) return 1;
    return streetsAt(piece.b)>=3?-1:1;
  };
  // From the base piece upstream toward the run (lanes are gained approaching a junction), counting lanes as they come and go; else from
  // the base piece downstream.
  const iu=up.findIndex(q=>thru(q.edge)<=B),id=down.findIndex(q=>thru(q.edge)<=B);
  let L=0,R=0;
  const step=(gain,s)=>{if (gain>0) {if (s<0) L+=gain;else R+=gain;} else for (let k=0;k<-gain;k++) {if (R>0) R--;else if (L>0) L--;}};
  if (iu>=0) {
    // Downstream from the base piece upstream of the run.
    const list=[...up.slice(0,iu+1).reverse(),{edge:run[0],links:up[0]?.links,node:up[0]?.node,first:true}];
    let prev=list[0].edge.lanes[0];L=0;R=0;
    for (let i=1;i<list.length;i++) {
      const e=list[i].edge,count=i===list.length-1?n:e.lanes[0],joint=i===list.length-1?up[0]:list[i-1];
      if (count!==prev) step(count-prev,side(i===list.length-1?run.at(-1):e,joint?.links,list[i-1].edge,'b'));
      prev=count;
    }
  } else if (id>=0) {
    // Upstream from the base piece downstream of the run: the lanes it lacks are those that left (turned) at the junction between.
    const list=[...down.slice(0,id+1).reverse()];
    let prev=list[0].edge.lanes[0];
    for (let i=1;i<=list.length;i++) {
      const e=i<list.length?list[i].edge:null,count=e?e.lanes[0]:n,joint=down[list.length-i];
      if (count!==prev) step(count-prev,joint?.links?.length?sideOf(run.at(-1),'b',joint.links[0]):edge.freeway || edge.rank>=8?1:streetsAt(run.at(-1).b)>=3?-1:1);
      prev=count;
    }
  }
  const k=n-B;
  L=Math.max(0,Math.min(k,L));
  return {T0:B,kL0:L+R===k?L:Math.min(k,L),approach:iu>=0};
}

/** Where the surveyor drew the line on a one-way carriageway (OSM placement: left_of:k, middle_of:k, right_of:k, lanes counted left to right
 *  in the direction of travel): metres right of travel its lanes' middle stands off the line, or null (silent, or 'transition'). */
export function placementShift(edge) {
  const m=String(edge.facts?.placement ?? '').match(/^(left_of|middle_of|right_of):(\d+)$/),n=edge.lanes?.[0];
  if (!m || !edge.oneway || !(n>0)) return null;
  const k=Math.max(1,Math.min(n,Number(m[2])));
  // A planned cross-section: the named lane's edge or middle, where its lane list puts it.
  if (asPlanned(edge)) {
    const l=edge.laneSpec.filter(q=>q.kind==='lane')[k-1];
    return l?-(m[1]==='left_of'?l.from:m[1]==='middle_of'?(l.from+l.to)/2:l.to):null;
  }
  const w=edge.laneWidth+.15,at=(k-1+(m[1]==='left_of'?0:m[1]==='middle_of'?.5:1)-n/2)*w;
  return -(at+(edge.freeway?-.5:0));
}
/** A surveyed placement settles where a carriageway lies; it takes the place of the run's guess. */
export function placeLines(edges) {
  for (const e of edges) {
    const p=placementShift(e);
    if (p===null || Math.abs(p-(e.shift ?? 0))<.05) continue;
    e.points=offsetLine(e.points,p-(e.shift ?? 0));
    e.shift=p;
  }
}
