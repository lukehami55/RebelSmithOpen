// A public street mapped through a garage's footprint at street level passes under it: the garage opens over the street and its
// walk up to a clear height, and stands only beside it. Pure: footprints and road lines in, strips and cut polygons out.
import {samples} from '../../core/line.js';

/** Clear height (metres over the garage floor) the underside of anything over a passage keeps. */
export const CLEAR=4.6;
// Half of the carriageway by class, when the map gives no width; a walk each side.
const HALF={motorway:7.6,trunk:6.2,primary:6.6,secondary:6,tertiary:5.4,unclassified:4.2,residential:4.5,living_street:3.6},WALK=2.6;

const inside=(ring,x,z)=>{
  let c=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [ax,az]=ring[j],[bx,bz]=ring[i];if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) c=!c;}
  return c;
};

/** Streets through a footprint: [{a:[x,z], b:[x,z], dx,dz (unit along), half}] (a chord through the footprint, past it at both ends). */
export function passagesOf(ring,roads=[]) {
  const box=ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]),out=[];
  for (const r of roads) {
    if (!HALF[r.cls] || r.bridge || r.tunnel || r.indoor || r.covered || (r.level ?? 0)!==0 || r.box[0]>box[2] || r.box[2]<box[0] || r.box[1]>box[3] || r.box[3]<box[1]) continue;
    const pts=samples(r.points,1).filter(p=>inside(ring,p.x,p.z));
    if (pts.length<6) continue;
    const p=pts[0],q=pts.at(-1),l=Math.hypot(q.x-p.x,q.z-p.z);
    if (l<4) continue;
    const dx=(q.x-p.x)/l,dz=(q.z-p.z)/l,half=(r.width>3?Math.min(12,r.width/2):HALF[r.cls])+WALK;
    out.push({a:[p.x-dx*6,p.z-dz*6],b:[q.x+dx*6,q.z+dz*6],dx,dz,half});
  }
  return out.sort((s,t)=>s.a[0]-t.a[0] || s.a[1]-t.a[1]);
}

/** Signed metres across a passage's line (right of travel positive). */
const across=(s,x,z)=>(x-s.a[0])*-s.dz+(z-s.a[1])*s.dx;
/** Is (x,z) over one of the passages? */
export function overPassage(list,x,z) {
  for (const s of list) {
    const t=(x-s.a[0])*s.dx+(z-s.a[1])*s.dz,L=(s.b[0]-s.a[0])*s.dx+(s.b[1]-s.a[1])*s.dz;
    if (t>-1 && t<L+1 && Math.abs(across(s,x,z))<s.half) return true;
  }
  return false;
}

/** A flat polygon ([x,y,z] world points) less the passages' strips: {pieces:[polygon], cuts:[[p,q]]} (the new edges along a strip side). */
export function cutPolygon(pts,list) {
  let pieces=[pts];
  const cuts=[];
  for (const s of list) {
    const next=[];
    for (const poly of pieces) {
      if (!poly.some(p=>Math.abs(across(s,p[0],p[2]))<s.half) && !crosses(poly,s)) {next.push(poly);continue;}
      for (const side of [-1,1]) {
        const keep=p=>side*across(s,p[0],p[2])-s.half,out=[],edge=[];
        for (let i=0;i<poly.length;i++) {
          const p=poly[i],q=poly[(i+1)%poly.length],dp=keep(p),dq=keep(q);
          if (dp>=0) out.push(p);
          if (dp>=0!==dq>=0) {const t=dp/(dp-dq),m=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t];out.push(m);edge.push(m);}
        }
        if (out.length>=3) next.push(out);
        if (edge.length===2) cuts.push(edge);
      }
    }
    pieces=next;
  }
  return {pieces,cuts};
}
/** Does a polygon reach from one side of a strip to the other? */
function crosses(poly,s) {
  let lo=Infinity,hi=-Infinity;
  for (const p of poly) {const d=across(s,p[0],p[2]);lo=Math.min(lo,d);hi=Math.max(hi,d);}
  return lo<s.half && hi>-s.half;
}
