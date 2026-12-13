// Where one-way roads part or come together at a shallow angle. Maps run a ramp's line into the
// middle of the carriageway; on the road it runs alongside the outer lane. Also the tapers where
// one street meets a wider or narrower stretch of itself.
import {dist,lengthOf,pointAt,project,samples,slice} from '../../core/line.js';
import {laneOffsets} from './offsets.js';
import {splitTapers} from './splits.js';
import {isSlip} from './marking-rules.js';
import {fitSides} from './sides.js';
import {slipMouth} from './divided-entry.js';

// Moved stretches are laid every FINE metres so they bend as smoothly as the line they follow.
const REACH=150,STEP=3,FINE=1;
const boxOf=points=>points.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
const bearing=(points,out)=>{
  const line=out?points:points.toReversed(),p=pointAt(line,Math.min(25,lengthOf(line)*.6));
  const l=Math.hypot(p.x-line[0][0],p.z-line[0][1]) || 1;
  return [(p.x-line[0][0])/l,(p.z-line[0][1])/l];
};
const senior=(a,b)=>Number(a.link)-Number(b.link) || b.rank-a.rank || b.half-a.half || (a.id<b.id?-1:1);

/** Marks gore nodes and moves the junior branch of each beside the senior's outer lane. */
export function alignGores(nodes) {
  // alignRuns can split a long approach at the head of a median pocket.
  for (const node of nodes.values()) for (const {edge} of node.edges) {
    if (edge.a?.bayJoint) nodes.set(edge.a.key,edge.a);
  }
  for (const node of [...nodes.values()].sort((a,b)=>a.key<b.key?-1:1)) {
    const list=node.edges.filter(({edge})=>edge.cls!=='track' && edge.service!=='driveway');
    if (list.some(q=>q.edge.roundabout || q.edge.roundApproach) || list.length!==3 || list.some(({edge})=>!edge.oneway || edge.rank<4) || node.edges.length!==3) continue;
    const starts=list.filter(q=>q.out),ends=list.filter(q=>!q.out);
    if (!starts.length || !ends.length) continue;
    const diverge=starts.length===2,trunk=(diverge?ends:starts)[0],branches=(diverge?starts:ends).map(q=>({...q,dir:bearing(q.edge.points,q.out)}));
    const back=bearing(trunk.edge.points,trunk.out);
    // A gore parts at a shallow angle (both branches within 30 degrees of the trunk); a branch turning further away is a junction's arm
    // (a slip lane, a turn), which stops its lines at the junction.
    if (branches.some(b=>b.dir[0]*back[0]+b.dir[1]*back[1]>-.87)) continue;
    // A slip lane (a junction's link, no ramp) joining a street merges under its yield: no gore, no peeled-off line. Smooth (G2) streets
    // bring a slip in at a shallow angle, so it had read as a gore (int audit: an angular white outline and a pointed curb at Bass Lake Rd
    // and Zachary Ln's east merge, which deployed never drew). A slip parting from a street keeps its gore (deployed's diverge paint).
    // The street itself runs on through the merge (node.merge): its lane lines and median edge are not stopped there as at a junction
    // (network.js trim); only the slip's own guide ends (int2 audit: Zachary's east departure lost both for 16 m either side).
    if (!diverge && !trunk.edge.freeway && branches.some(b=>isSlip(b.edge))) {node.merge=true;continue;}
    node.gore=true;
    if (node.channelised) continue; // divided-entry already fitted the outside kerb
    branches.sort((a,b)=>senior(a.edge,b.edge));
    const [main,ramp]=branches;
    // The outside lane leaves as a slip exactly where a new median
    // pocket starts. Equal lane counts here do not mean equal roles.
    if (diverge && exchangesBays(trunk.edge,main.edge,ramp.edge)) {
      node.exchange=true;
      slipMouth(trunk.edge,ramp.edge,true,laneOffsets(trunk.edge).forward.at(-1));
      continue;
    }
    // The senior line through the node, in the direction of travel.
    const first=diverge?trunk.edge.points:main.edge.points,second=diverge?main.edge.points:trunk.edge.points,through=[...first,...second.slice(1)];
    const line=ramp.out?ramp.edge.points:ramp.edge.points.toReversed(),total=ramp.edge.length,reach=Math.min(REACH,total*.6);
    let side=0;
    for (let s=STEP;s<=reach && !side;s+=STEP) {const p=pointAt(line,s),q=project(through,p.x,p.z);if (q.distance>1.6) side=q.side;}
    if (!side) continue;
    const outer=e=>{const f=laneOffsets(e).forward;return side>0?f.at(-1):-f[0];};
    const want=Math.min(Math.max(0,trunk.edge.half-ramp.edge.half*.7),Math.max(0,Math.max(outer(trunk.edge),outer(main.edge))-outer(ramp.edge)));
    if (want<.4) continue;
    const moved=[];
    let met=false,s=0;
    for (;s<=reach;s+=FINE) {
      const p=pointAt(line,Math.max(.001,s)),q=project(through,p.x,p.z),lat=q.side===side?q.distance:-q.distance;
      const k=Math.max(1.6,want*1.2),h=Math.max(0,Math.min(1,.5+.5*(lat-want)/k)),next=want+(lat-want)*h+k*h*(1-h);
      // Follow the senior line where the ramp would cross it, and itself once it is clear.
      moved.push(h>=1?[p.x,p.z]:[q.x-q.dz*side*next,q.z+q.dx*side*next]);
      if (h>=1) {met=true;break;}
    }
    if (!met) continue;
    const rest=slice(line,s+FINE*.5,total),points=[...moved,...rest].filter((p,i,all)=>!i || dist(p,all[i-1])>.3);
    ramp.edge.points=ramp.out?points:points.reverse();
    ramp.edge.length=lengthOf(ramp.edge.points);
    ramp.edge.box=boxOf(ramp.edge.points);
  }
}

export function exchangesBays(before,after,link) {
  if (!link.link || link.freeway || !link.oneway || link.lanes?.[0]!==1 ||
      before.freeway || after.freeway || after.link || !before.name || before.name!==after.name) return false;
  const a=before.turns?.forward,b=after.turns?.forward;
  const only=(t,v)=>t?.length===1 && t[0]===v;
  if (!a || !b || a.length!==b.length || a.length<2 || a.length!==before.lanes[0] || b.length!==after.lanes[0] ||
      !only(a.at(-1),'right') || !only(b[0],'left') ||
      [...a.slice(0,-1),...b.slice(1)].some(t=>t.some(v=>v!=='none' && v!=='through'))) return false;
  const from=laneOffsets(before).forward,to=laneOffsets(after).forward;
  return from.length===a.length && to.length===b.length && from.slice(0,-1).every((o,i)=>
    Math.abs(o+(before.shift ?? 0)-to[i+1]-(after.shift ?? 0))<.5);
}

/** Length of a taper that moves a pavement edge `change` metres at `speed` m/s: the MUTCD merging length (L = WS^2/60 under 45 mph,
 *  WS at 45 or more, feet and mph), at least 12 m. */
/** The speed a transition is designed for (m/s): the posted limit the survey tags (OSM maxspeed, then the inventory's), else the
 *  class's running speed. Taper lengths are the posted speed's (MUTCD 3B / 6C.08); edge.speed stays traffic's running speed. */
export const designSpeed=(e,fallback=15)=>e?.facts?.speed ?? e?.facts?.hpms?.speed ?? e?.speed ?? fallback;
export function taperLength(change,speed) {
  const W=Math.abs(change)/.3048,S=speed*2.23694;
  return Math.max(12,(S<45?W*S*S/60:W*S)*.3048);
}
/** Where a stretch widens toward a wider one it continues: edge.taperA / taperB = {reach, lo, hi} (offsets right of the edge's own
 *  direction of its pavement edges at the joint, easing to its own over reach). A stretch a run has moved (runs.js) widens on the
 *  side its new lane opens. Of three streets at a gore, the two that run straight on into one another. Clears earlier tapers
 *  first, so it can be asked again after widths change (streets/kerbs.js). */
export function planTapers(nodes) {
  // Two-way sections about their through lanes first (sides.js): the tapers below join those pavements.
  fitSides([...new Set([...nodes.values()].flatMap(n=>n.edges.map(q=>q.edge)))]);
  for (const node of nodes.values()) for (const {edge} of node.edges) {delete edge.taperA;delete edge.taperB;}
  for (const node of nodes.values()) {
    const list=node.edges.filter(({edge})=>edge.rank>=4 && !edge.link);
    // Only where a street runs straight on from one piece into the next, or parts at a gore: at a junction the corners' kerbs are the
    // junction's, and a taper would pave its verges.
    if (list.some(q=>q.edge.roundabout || q.edge.roundApproach) || list.length<2 || list.length>3 || list.length===3 && !node.gore) continue;
    const dirs=list.map(q=>({...q,dir:bearing(q.edge.points,q.out)}));
    let pair=null;
    for (let i=0;i<dirs.length;i++) for (let k=i+1;k<dirs.length;k++) {
      const a=dirs[i],b=dirs[k],dot=a.dir[0]*b.dir[0]+a.dir[1]*b.dir[1];
      if (a.edge===b.edge || a.edge.oneway!==b.edge.oneway || a.edge.oneway && a.out===b.out || dot>-.85) continue;
      if (dirs.length>2 && (a.edge.name ?? '')!==(b.edge.name ?? '')) continue;
      if (!pair || dot<pair.dot-1e-9) pair={a,b,dot};
    }
    if (!pair) continue;
    const {a,b}=pair;
    if (node.exchange) {
      // Widen into the median only. The outside kerb runs into the
      // turning branch, so narrowing it here would fold across that lane.
      const e=(a.out?b:a).edge,next=(a.out?a:b).edge;
      const lo=(next.shift ?? 0)-(e.shift ?? 0)-next.half;
      e.taperB={reach:Math.min(e.length*.8,taperLength(Math.abs(lo+e.half),designSpeed(e))),lo,hi:e.half};
      continue;
    }
    const thin0=a.edge.half<b.edge.half || a.edge.half===b.edge.half && a.edge.id<b.edge.id?a:b,wide0=thin0===a?b:a;
    // Where both carry the same lanes the difference is shoulder or parking room, which the photograph and the class guess: it tapers
    // over a shoulder taper (MUTCD L/3), so little verge is paved. A lane gained tapers over the merging length.
    const count=e=>(e.lanes?.[0] ?? 0)+(e.lanes?.[1] ?? 0)+(e.centre>0?1:0),same=count(a.edge)===count(b.edge);
    const thin=thin0,wide=wide0,edge=thin.edge;
    // Pavement on the ground widens toward a wider deck; a deck keeps its own width.
    if (edge.bridge) continue;
    const line0=thin.out?edge.points:edge.points.toReversed(),start=pointAt(line0,0);
    const end=wide.out?wide.edge.points[0]:wide.edge.points.at(-1),d=(end[0]-start.x)*-start.dz+(end[1]-start.z)*start.dx;
    const lo0=d-wide.edge.half,hi0=d+wide.edge.half,change=Math.max(Math.abs(lo0+edge.half),Math.abs(hi0-edge.half));
    if (change<.1) continue;
    // A freeway widens for the lane its ramp brings over the ramp's own length (its gore paint and dotted lines are laid against that).
    const L=taperLength(change,Math.max(designSpeed(edge,11),designSpeed(wide.edge,11)));
    const reach=Math.min(edge.length*.8,edge.freeway?30+change*30:same?Math.max(12,L/3):L);
    // In the edge's own direction: seen from its far end the sides change places.
    edge[thin.out?'taperA':'taperB']=thin.out?{reach,lo:lo0,hi:hi0}:{reach,lo:-hi0,hi:-lo0};
    // A median pocket may gain a lane while losing shoulder at the kerb.
    // The base ribbon cannot shrink. Carry the surplus shoulder onto the
    // wider section instead, without moving the outside lane or its line.
    const next=wide.edge,t=edge.taperB;
    if (!thin.out && edge.oneway && edge.curbed && !edge.freeway && !next.bridge && t.hi<edge.half-.1 &&
        next.lanes[0]===edge.lanes[0]+1 && next.turns?.forward?.[0]?.includes('left')) {
      const extra=edge.half-t.hi;
      const outer=e=>laneOffsets(e).forward.at(-1)+(e.shift ?? 0);
      if (extra<2 && Math.abs(outer(edge)-outer(next))<.1) {
        t.hi=edge.half;
        next.taperA={reach:Math.min(next.length*.8,Math.max(12,L/3)),lo:-next.half,hi:next.half+extra,shoulder:true};
      }
    }
  }
  // Where a two-way street parts into two carriageways it tapers into their outer kerbs (splits.js).
  splitTapers(nodes,taperLength,sidesAt);
  // Keep a joint exact even on a short link with tapers at both ends.
  for (const node of nodes.values()) for (const {edge:e,out} of node.edges) {
    if (!out || !e.taperA || !e.taperB) continue;
    const k=e.length/(e.taperA.reach+e.taperB.reach);
    if (k<1) {e.taperA.reach*=k;e.taperB.reach*=k;}
  }
}
/** [left, right] half-widths of an edge's pavement s metres along it. */
export function sidesAt(edge,s) {
  let lo=-edge.half,hi=edge.half;
  for (const [t,d] of [[edge.taperA,s],[edge.taperB,edge.length-s]]) {
    if (!t || d>=t.reach) continue;
    const u=Math.max(0,d)/t.reach,k=1-u*u*(3-2*u);
    lo+=(t.lo+edge.half)*k;hi+=(t.hi-edge.half)*k;
  }
  return [-lo,hi];
}
/** Widening strips: [{edge, ring}] along the narrower of two stretches that continue one another. */
export function tapers(nodes) {
  const out=[],seen=new Set();
  for (const node of nodes.values()) for (const {edge} of node.edges) {
    if (seen.has(edge) || !edge.taperA && !edge.taperB) continue;
    seen.add(edge);
    for (const [t,end] of [[edge.taperA,'a'],[edge.taperB,'b']]) {
      if (!t) continue;
      const line=end==='a'?slice(edge.points,0,t.reach):slice(edge.points,Math.max(0,edge.length-t.reach),edge.length),from=end==='a'?0:Math.max(0,edge.length-t.reach);
      if (line.length<2) continue;
      const left=[],right=[];
      for (const p of samples(line,3)) {
        const [l,r]=sidesAt(edge,from+p.s);
        left.push([p.x+p.dz*l,p.z-p.dx*l]);right.push([p.x-p.dz*r,p.z+p.dx*r]);
      }
      out.push({edge,ring:[...left,...right.reverse()]});
    }
  }
  return out;
}

/**
 * inside(x,z,any): whether a neighbour running the same way covers a point of this edge's paint: true, or 'dot' where a junior ramp's
 * travelled lane runs beside it there (an acceleration, deceleration or collector lane alongside the through lanes): the through road's edge
 * line is then the lane line between them, a wide dotted line (MUTCD 3B.04), instead of breaking. Or 'lane' where two ramps run side by side
 * in one pavement (two one-lane ramps mapped apart before they merge, a collector road's lanes): the senior's edge line is the broken lane
 * line between their lanes (MUTCD 3B.04), and the junior's lines there are covered.
 */
export function neighbours(edge,edges) {
  const box=edge.box,near=edges.filter(o=>o!==edge && o.rank>=4 && o.oneway && edge.oneway && o.bridge===edge.bridge && o.box[0]-o.half<box[2]+edge.half && o.box[2]+o.half>box[0]-edge.half && o.box[1]-o.half<box[3]+edge.half && o.box[3]+o.half>box[1]-edge.half);
  // The outer stripe on a fitted divided entry separates parallel paths
  // all the way to the refuge. A mapped slip is not a freeway weaving lane.
  if (!edge.link) for (const n of [edge.a,edge.b]) if (n?.channelised || n?.exchange) {
    const i=near.findIndex(o=>o.link && (o.a===n || o.b===n));
    if (i>=0) near.splice(i,1);
  }
  if (!near.length) return null;
  const lanesOf=new Map(),shared=new Map();
  for (const o of near) for (const n of [edge.a,edge.b]) if (n?.gore && (o.a===n || o.b===n)) shared.set(o,n);
  return (x,z,dx,dz,any,joined)=>{
    let hit=false;
    for (const o of near) {
      if (o===joined || x<o.box[0]-o.half || x>o.box[2]+o.half || z<o.box[1]-o.half || z>o.box[3]+o.half || !any && senior(edge,o)<0) continue;
      const q=project(o.points,x,z),band=o=>{if (!lanesOf.has(o)) {const f=laneOffsets(o),all=[...f.forward,...f.backward.map(v=>-v)];lanesOf.set(o,all.length?[Math.min(...all)-f.width/2,Math.max(...all)+f.width/2]:null);}return lanesOf.get(o);};
      // The twin carriageway beyond a median's nose, where the two pavements run into one another before a junction: an edge line lying
      // on its lanes is not painted (each carriageway's yellow keeps to the ground between the two).
      if (any && q.dx*dx+q.dz*dz<-.82 && q.distance<o.half && q.s>.05 && q.s<o.length-.05) {const b=band(o),lat=q.side*q.distance;if (b && lat>b[0]+.3 && lat<b[1]-.3) return true;continue;}
      // Near a gore both share, a branch still turning away from the senior road is covered on the senior's lanes whatever its heading:
      // no branch line is painted across the main road.
      const parting=shared.get(o),near=parting && Math.hypot(x-parting.x,z-parting.z)<60 && senior(edge,o)>0;
      // A fitted right-turn pocket owns one continuous guide around the
      // bend. Before the split, the nominal outer stripe of the through
      // road can start *outside* the turn, then cross the turning lane.
      // Resume it only on the inside of the bend, at the moving divider.
      if (any && parting===edge.a && o.a===parting && o.turnFit && o.pocket && !edge.link &&
          !edge.facts?.cycleway && q.s<o.length*.68) {
        const lanes=band(o);
        if (lanes && q.side*q.distance>lanes[0]+.25) return true;
        continue;
      }
      if (!(q.distance<o.half-.4 && q.s>.05 && q.s<o.length-.05 && q.dx*dx+q.dz*dz>(near?.3:.82))) continue;
      if (any) {
        const lanes=band(o),lat=q.side*q.distance;
        if (o.link && lanes && lat>lanes[0]-1.2 && lat<lanes[1]-1) {
          if (!edge.link) {hit='dot';continue;}
          if (senior(edge,o)<0) {hit||='lane';continue;}
        }
        // On the neighbour's shoulder, not its lanes: this is the outer edge of the two together, and stays.
        if (lanes && (lat<lanes[0]-.5 || lat>lanes[1]+.5)) continue;
      }
      return true;
    }
    return hit;
  };
}
