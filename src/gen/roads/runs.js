// One carriageway through all the pieces it is mapped in. Where a one-way carriageway gains or loses a lane the map draws one
// line on, but on the road the through lanes keep their places and the new lane opens on one side: where a ramp joins or leaves,
// on the ramp's side; on a freeway otherwise on the right; on a street before a junction on the left (a turn pocket). A run of pieces
// with one count is moved sideways as a whole, so its through lanes continue those of the narrower pieces at its ends.
import {offsetLine} from '../../core/line.js';
import {heading,isMinor} from './network.js';
import {laneOffsets} from './offsets.js';
import {asPlanned} from '../streets2/section.js';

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
export function alignRuns(edges) {
  const done=new Set();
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
    // Pieces the survey gives turn lanes keep their own; the others carry what the pieces either side carry through.
    const counts=[up,down].filter(q=>q?.edge && !q.edge.link && q.edge.lanes?.[0]>0).map(q=>throughOf(q.edge));
    const T0=Math.max(1,Math.min(n,...counts)),k=n-T0;
    let kL0=0;
    if (k) {
      let side;
      const grew=up?.edge && up.edge.lanes[0]<n,shrank=down?.edge && down.edge.lanes[0]<n;
      if (grew && up.links.length) side=sideOf(up.from,'a',up.links[0]);
      else if (shrank && down.links.length) side=sideOf(down.from,'b',down.links[0]);
      else if (edge.freeway || edge.rank>=8) side=1;
      else {
        // A pocket before a junction opens toward the middle.
        const streets=down?.node?.edges.filter(q=>!isMinor(q.edge)).length ?? 0;
        side=streets>=3?-1:1;
      }
      kL0=side<0?k:0;
    }
    for (const e of run) {
      const c=laneOffsets(e).forward,own=turnSides(e),T=own?n-own.L-own.R:T0,kL=own?own.L:kL0,planned=asPlanned(e);
      if (c.length!==n || T===n && !planned) continue;
      // A planned piece's through lanes stand about its line (OSM's placement when none is tagged: the middle of the lanes), whatever lies
      // beyond them at the kerbs; the old kit's cross-section keeps its own offset (a freeway's toward its wide shoulder).
      const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,shift=(planned?0:mean(c))-mean(c.slice(kL,kL+T));
      if (Math.abs(shift)<1e-9) continue;
      e.shift=shift;
      e.points=offsetLine(e.points,shift);
    }
  }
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
