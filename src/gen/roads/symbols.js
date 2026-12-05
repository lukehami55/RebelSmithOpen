// Pavement symbols as single outlines, each made once: lane-use arrows to the proportions of MUTCD 2009 Figure 3B-24 (through 2.9 m,
// turn 2.44 m, through-and-turn 3.89 m long at the standard size; the optional narrow elongated design, 2.5 times as long, where traffic
// runs at 40 mph or more), the bicycle symbol and the shared-lane chevrons. Every symbol is one region (its parts unioned) laid as one
// set of triangles, so no part is painted twice: the paint is translucent and worn, and an overlap would read as a brighter patch.
// Local frame: f forward (the direction of travel, tail at f=0), r to the right.
import earcut from 'earcut';
import * as clip from '../ground/clip.js';

const ARC=14,EDGE=.7;
let STEM=.25,HEAD_W=.9;
/** {through, turn, both (through and turn), head (forward head length), side (turn head length), radius (bend), stem, headW} in metres.
 *  The bike size is a bike lane's own arrow (MUTCD Figure 9C-3, about 1.8 m). */
export const ARROW_SIZE={
  standard:{through:2.9,turn:2.44,both:3.89,head:.9,side:.78,radius:.55,stem:.2,headW:.9},
  // The narrow elongated design: the standard outline stretched along the direction of travel (ELONGATE), widths unchanged.
  elongated:{through:7.25,turn:6.1,both:9.725,stretch:2.5},
  bike:{through:1.8,turn:1.6,both:2.4,head:.55,side:.45,radius:.32,stem:.12,headW:.5},
};
/** The size for a street: elongated where traffic is posted 40 mph (17.9 m/s) or more, or on an arterial with no posted speed outside a
 *  built-up downtown (where American limits are 25-30 mph, and MUTCD lets low-speed urban arrows be smaller still). */
export function arrowSize(edge) {
  const v=edge.facts?.speed ?? edge.facts?.hpms?.speed;
  if (v!=null) return v>=17.8?'elongated':'standard';
  return (edge.rank>=6 || edge.freeway || edge.link) && !(edge.density>=9)?'elongated':'standard';
}

const rect=(f0,f1,r0,r1)=>[[f0,r0],[f1,r0],[f1,r1],[f0,r1]];
/** A head pointing along (ux,ur) whose tip is at (f,r): base `w` wide, `l` long. */
function head(f,r,ux,ur,l,w) {
  const bf=f-ux*l,br=r-ur*l;
  return [[f,r],[bf-ur*w/2,br+ux*w/2],[bf+ur*w/2,br-ux*w/2]];
}
/** A bend of the stem: from (f0, 0) heading forward, turning through `angle` toward `side` on radius R; returns {ring, f, r, ux, ur} at its end. */
function bend(f0,r0,side,R,angle,w=STEM) {
  const cf=f0,cr=r0+side*R,inner=[],outer=[];
  for (let k=0;k<=ARC;k++) {
    const a=angle*k/ARC,f=cf+Math.sin(a)*R,r=cr-side*Math.cos(a)*R,nf=Math.sin(a),nr=-side*Math.cos(a);
    inner.push([cf+nf*(R-w/2),cr+nr*(R-w/2)]);outer.push([cf+nf*(R+w/2),cr+nr*(R+w/2)]);
  }
  const a=angle,f=cf+Math.sin(a)*R,r=cr-side*Math.cos(a)*R;
  return {ring:[...inner,...outer.reverse()],f,r,ux:Math.cos(a),ur:side*Math.sin(a)};
}
/** A turn branch from (f0, 0): a quarter bend to the side, a short straight, its head. Its parts. */
function branch(f0,side,s) {
  const b=bend(f0,0,side,s.radius,Math.PI/2),reach=.12,parts=[b.ring];
  parts.push(rect(b.f-STEM/2,b.f+STEM/2,Math.min(b.r,b.r+side*reach),Math.max(b.r,b.r+side*reach)));
  parts.push(head(b.f,b.r+side*(reach+s.side),0,side,s.side,HEAD_W*.95));
  return parts;
}
function uturn(f0,s) {
  // Up, over to the left on a half circle, down a little, the head pointing back.
  const R=.42,b=bend(f0,0,-1,R,Math.PI),down=.35;
  return [b.ring,rect(b.f-down,b.f,b.r-STEM/2,b.r+STEM/2),head(b.f-down-s.side*.9,b.r,-1,0,s.side*.9,HEAD_W*.8)];
}

/** Outline parts of a lane-use arrow: kind is any of 'l','s','r','u' together (e.g. 'ls', 'lr', 'lsr'). */
export function arrowParts(kind,size='standard') {
  // Elongated: every part of the standard symbol stretched along f, so bends sweep forward and heads lengthen with the stem.
  if (ARROW_SIZE[size].stretch) {const k=ARROW_SIZE[size].stretch;return arrowParts(kind,'standard').map(p=>p.map(([f,r])=>[f*k,r]));}
  const s=ARROW_SIZE[size];
  STEM=s.stem;HEAD_W=s.headW;
  const through=kind.includes('s'),left=kind.includes('l'),right=kind.includes('r'),u=kind.includes('u');
  const parts=[];
  if (through) {
    const L=left || right?s.both:s.through;
    parts.push(rect(0,L-s.head+.02,-STEM/2,STEM/2),head(L,0,1,0,s.head,HEAD_W));
    // The turn leaves the stem a little before its middle.
    const at=L*.38;
    if (left) parts.push(...branch(at,-1,s));
    if (right) parts.push(...branch(at,1,s));
  } else if (left || right) {
    const L=s.turn,f0=L-s.radius-HEAD_W*.95/2;
    parts.push(rect(0,f0+.02,-STEM/2,STEM/2));
    if (left) parts.push(...branch(f0,-1,s));
    if (right) parts.push(...branch(f0,1,s));
  }
  if (u) {
    const f0=Math.max(...parts.flat().map(p=>p[0]),s.turn-.9)-.6;
    if (!parts.length) parts.push(rect(0,f0+.02,-STEM/2,STEM/2));
    parts.push(...uturn(f0,s));
  }
  return parts;
}

const made=new Map();
/** One symbol, unioned and triangulated: {points:[[f,r]...], triangles:[i,...], box:[f0,r0,f1,r1]} (cached by key). */
export function symbolOf(key,parts) {
  if (made.has(key)) return made.get(key);
  const out=triangulated(clip.union(clip.polygonRegion(parts.map(outer=>({outer})))));
  made.set(key,out);
  return out;
}
/** A ring with no edge longer than EDGE: long stems then carry vertices along them, so the paint follows the road's crown and grade. */
const fine=ring=>ring.flatMap((p,i)=>{
  const q=ring[(i+1)%ring.length],n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/EDGE),out=[];
  for (let k=0;k<n;k++) out.push([p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n]);
  return out;
});
function triangulated(region) {
  const points=[],triangles=[];
  for (const poly of clip.toPolygons(region)) {
    const outer=fine(clip.fromRing(poly.outer)),holes=poly.holes.map(h=>fine(clip.fromRing(h))),flat=[],starts=[];
    for (const ring of [outer,...holes]) {if (flat.length) starts.push(flat.length/2);for (const p of ring) flat.push(p[0],p[1]);}
    const base=points.length;
    for (let k=0;k<flat.length;k+=2) points.push([flat[k],flat[k+1]]);
    for (const i of earcut(flat,starts.length?starts:null,2)) triangles.push(base+i);
  }
  const box=points.reduce((b,[f,r])=>[Math.min(b[0],f),Math.min(b[1],r),Math.max(b[2],f),Math.max(b[3],r)],[Infinity,Infinity,-Infinity,-Infinity]);
  return {points,triangles,box};
}
/** A lane-use arrow, its stem's tail at f=0 and its outline centred across the lane (r measured from the lane's middle). */
export function laneArrow(kind,size='standard') {
  const key=`arrow:${kind}:${size}`;
  if (made.has(key)) return made.get(key);
  const parts=arrowParts(kind,size),box=parts.flat().reduce((b,[,r])=>[Math.min(b[0],r),Math.max(b[1],r)],[Infinity,-Infinity]),mid=(box[0]+box[1])/2;
  return symbolOf(key,parts.map(p=>p.map(([f,r])=>[f,r-mid])));
}

/** The bicycle symbol (MUTCD Figure 9C-3) as stencilled: wheels side by side across the lane (ellipses drawn longer along it, for the
 *  driver's shallow view), the rider ahead of them; about 1.1 m across, so it sits inside a 1.5 m bike lane. */
export function bikeSymbolShape() {
  const key='bike';
  if (made.has(key)) return made.get(key);
  const ellipse=(cf,cr,a,b,n=28)=>Array.from({length:n},(_,k)=>{const t=k/n*Math.PI*2;return [cf+Math.cos(t)*a,cr+Math.sin(t)*b];});
  const bar=(p,q,w=.07)=>{const df=q[0]-p[0],dr=q[1]-p[1],l=Math.hypot(df,dr) || 1,nf=-dr/l*w/2,nr=df/l*w/2;return [[p[0]+nf,p[1]+nr],[q[0]+nf,q[1]+nr],[q[0]-nf,q[1]-nr],[p[0]-nf,p[1]-nr]];};
  const rear=[0,-.33],front=[0,.33],crank=[0,-.03],seat=[.2,-.15],bars=[.25,.25];
  const frame=[bar(rear,crank),bar(crank,front),bar(rear,seat),bar(crank,seat),bar(seat,bars),bar(front,bars),bar([.25,.17],[.25,.33],.08),
    ellipse(.56,-.06,.075,.075,16),bar([.47,-.08],[.24,-.13],.11),bar([.44,-.04],[.27,.22],.08)];
  const wheels=[[0,-.33],[0,.33]].map(([f,r])=>clip.subtract(clip.polygonRegion([{outer:ellipse(f,r,.27,.2)}]),clip.polygonRegion([{outer:ellipse(f,r,.2,.135)}])));
  const out=triangulated(clip.union(clip.polygonRegion(frame.map(outer=>({outer}))),...wheels));
  made.set(key,out);
  return out;
}
/** Shared-lane chevrons (MUTCD Figure 9C-9): two, ahead of the bicycle, each one outline. */
export function chevronShape() {
  const parts=[];
  for (const f of [.9,1.45]) parts.push([[f,-.5],[f+.4,0],[f,.5],[f-.14,.5],[f+.22,0],[f-.14,-.5]]);
  // Each chevron is concave: split along its axis into two convex halves before the union.
  const halves=parts.flatMap(c=>[[c[0],c[1],c[4],c[5]],[c[1],c[2],c[3],c[4]]]);
  return symbolOf('chevrons',halves);
}
