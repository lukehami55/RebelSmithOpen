// One carriageway through all the pieces it is mapped in. Where a one-way carriageway gains or loses a lane the map draws one
// line on, but on the road the through lanes keep their places and the new lane opens on one side: where a ramp joins or leaves,
// on the ramp's side; on a freeway otherwise on the right; on a street before a junction on the left (a turn pocket). A run of pieces
// with one count is moved sideways as a whole, so its through lanes continue those of the narrower pieces at its ends.
import {offsetLine} from '../../core/line.js';
import {heading,isMinor} from './network.js';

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

/** Sets edge.shift (metres right of travel the cross-section stands off its mapped line) and moves the line. */
export function alignRuns(edges) {
  const done=new Set();
  for (const edge of edges.toSorted((a,b)=>a.id<b.id?-1:1)) {
    if (done.has(edge) || !through(edge)) continue;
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
    const counts=[up,down].filter(q=>q?.edge && !q.edge.link).map(q=>q.edge.lanes[0]),base=counts.length?Math.min(...counts):n;
    if (base>=n) continue;
    // Which side the extra lanes open on.
    let side=0;
    const grew=up?.edge && up.edge.lanes[0]<n,shrank=down?.edge && down.edge.lanes[0]<n;
    // The survey's turn lanes say where the added lanes are: left-only lanes at the left, right-only at the right (one each side: no shift).
    const t=run.map(e=>e.turns?.forward).find(l=>l?.length===n),k=n-base,turns=re=>l=>l.length && l.every(v=>re.test(v));
    const lead=t?t.findIndex(l=>!turns(/left|reverse/)(l)):-1,L=t?(lead<0?n:lead):0,trail=t?t.toReversed().findIndex(l=>!turns(/right/)(l)):-1,R=t?(trail<0?n:trail):0;
    let kL=null;
    if (t && (L || R) && L+R>=k) {kL=Math.min(L,k);if (k-kL>R) kL=null;}
    if (kL!==null) side=0;
    else if (grew && up.links.length) side=sideOf(up.from,'a',up.links[0]);
    else if (shrank && down.links.length) side=sideOf(down.from,'b',down.links[0]);
    else if (edge.freeway || edge.rank>=8) side=1;
    else {
      // A pocket before a junction opens toward the middle.
      const streets=down?.node?.edges.filter(q=>!isMinor(q.edge)).length ?? 0;
      side=streets>=3?-1:1;
    }
    const W=edge.laneWidth+.15,shift=kL!==null?(k-2*kL)*W/2:side*(n-base)*W/2;
    if (Math.abs(shift)<1e-9) continue;
    for (const e of run) {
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
  const k=Math.max(1,Math.min(n,Number(m[2]))),w=edge.laneWidth+.15,at=(k-1+(m[1]==='left_of'?0:m[1]==='middle_of'?.5:1)-n/2)*w;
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
