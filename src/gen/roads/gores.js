// Where one-way roads part or come together at a shallow angle. Maps run a ramp's line into the
// middle of the carriageway; on the road it runs alongside the outer lane. Also the tapers where
// one street meets a wider or narrower stretch of itself.
import {dist,lengthOf,pointAt,project,samples,slice} from '../../core/line.js';
import {laneOffsets} from './offsets.js';

const REACH=150,STEP=3;
const boxOf=points=>points.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
const bearing=(points,out)=>{
  const line=out?points:points.toReversed(),p=pointAt(line,Math.min(25,lengthOf(line)*.6));
  const l=Math.hypot(p.x-line[0][0],p.z-line[0][1]) || 1;
  return [(p.x-line[0][0])/l,(p.z-line[0][1])/l];
};
const senior=(a,b)=>Number(a.link)-Number(b.link) || b.rank-a.rank || b.half-a.half || (a.id<b.id?-1:1);

/** Marks gore nodes and moves the junior branch of each beside the senior's outer lane. */
export function alignGores(nodes) {
  for (const node of [...nodes.values()].sort((a,b)=>a.key<b.key?-1:1)) {
    const list=node.edges.filter(({edge})=>edge.cls!=='track' && edge.service!=='driveway');
    if (list.some(q=>q.edge.roundabout || q.edge.roundApproach) || list.length!==3 || list.some(({edge})=>!edge.oneway || edge.rank<4) || node.edges.length!==3) continue;
    const starts=list.filter(q=>q.out),ends=list.filter(q=>!q.out);
    if (!starts.length || !ends.length) continue;
    const diverge=starts.length===2,trunk=(diverge?ends:starts)[0],branches=(diverge?starts:ends).map(q=>({...q,dir:bearing(q.edge.points,q.out)}));
    const back=bearing(trunk.edge.points,trunk.out);
    if (branches.some(b=>b.dir[0]*back[0]+b.dir[1]*back[1]>-.72)) continue;
    node.gore=true;
    branches.sort((a,b)=>senior(a.edge,b.edge));
    const [main,ramp]=branches;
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
    for (;s<=reach;s+=STEP) {
      const p=pointAt(line,Math.max(.001,s)),q=project(through,p.x,p.z),lat=q.side===side?q.distance:-q.distance;
      const k=1.6,h=Math.max(0,Math.min(1,.5+.5*(lat-want)/k)),next=want+(lat-want)*h+k*h*(1-h);
      // Follow the senior line where the ramp would cross it, and itself once it is clear.
      moved.push(h>=1?[p.x,p.z]:[q.x-q.dz*side*next,q.z+q.dx*side*next]);
      if (h>=1) {met=true;break;}
    }
    if (!met) continue;
    const rest=slice(line,s+STEP*.5,total),points=[...moved,...rest].filter((p,i,all)=>!i || dist(p,all[i-1])>.3);
    ramp.edge.points=ramp.out?points:points.reverse();
    ramp.edge.length=lengthOf(ramp.edge.points);
    ramp.edge.box=boxOf(ramp.edge.points);
  }
}

/** Where a stretch widens toward a wider one it continues: edge.taperA / taperB = {reach, lo, hi} (offsets right of the edge's own
 *  direction of its pavement edges at the joint, easing to its own over reach). A stretch a run has moved (runs.js) widens on the
 *  side its new lane opens. */
export function planTapers(nodes) {
  for (const node of nodes.values()) {
    const list=node.edges.filter(({edge})=>edge.rank>=4 && !edge.link);
    if (list.some(q=>q.edge.roundabout || q.edge.roundApproach) || list.length<2 || list.length>3 || list.length===3 && !node.gore) continue;
    const [a,b]=list.map(q=>({...q,dir:bearing(q.edge.points,q.out)}));
    if (a.edge.oneway!==b.edge.oneway || a.dir[0]*b.dir[0]+a.dir[1]*b.dir[1]>-.85) continue;
    const thin=a.edge.half<b.edge.half || a.edge.half===b.edge.half && a.edge.id<b.edge.id?a:b,wide=thin===a?b:a,edge=thin.edge;
    // Pavement on the ground widens toward a wider deck; a deck keeps its own width.
    if (edge.bridge) continue;
    const line0=thin.out?edge.points:edge.points.toReversed(),start=pointAt(line0,0);
    const end=wide.out?wide.edge.points[0]:wide.edge.points.at(-1),d=(end[0]-start.x)*-start.dz+(end[1]-start.z)*start.dx;
    const lo0=d-wide.edge.half,hi0=d+wide.edge.half,change=Math.max(Math.abs(lo0+edge.half),Math.abs(hi0-edge.half));
    if (change<.3) continue;
    const reach=Math.min(edge.length*.8,edge.freeway?30+change*30:8+change*12);
    // In the edge's own direction: seen from its far end the sides change places.
    edge[thin.out?'taperA':'taperB']=thin.out?{reach,lo:lo0,hi:hi0}:{reach,lo:-hi0,hi:-lo0};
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
  if (!near.length) return null;
  const lanesOf=new Map();
  return (x,z,dx,dz,any)=>{
    let hit=false;
    for (const o of near) {
      if (x<o.box[0]-o.half || x>o.box[2]+o.half || z<o.box[1]-o.half || z>o.box[3]+o.half || !any && senior(edge,o)<0) continue;
      const q=project(o.points,x,z);
      if (!(q.distance<o.half-.4 && q.s>.05 && q.s<o.length-.05 && q.dx*dx+q.dz*dz>.82)) continue;
      if (any) {
        if (!lanesOf.has(o)) {const f=laneOffsets(o),all=[...f.forward,...f.backward.map(v=>-v)];lanesOf.set(o,all.length?[Math.min(...all)-f.width/2,Math.max(...all)+f.width/2]:null);}
        const band=lanesOf.get(o),lat=q.side*q.distance;
        if (o.link && band && lat>band[0]-1.2 && lat<band[1]-1) {
          if (!edge.link) {hit='dot';continue;}
          if (senior(edge,o)<0) {hit||='lane';continue;}
        }
        // On the neighbour's shoulder, not its lanes: this is the outer edge of the two together, and stays.
        if (band && (lat<band[0]-.5 || lat>band[1]+.5)) continue;
      }
      return true;
    }
    return hit;
  };
}
