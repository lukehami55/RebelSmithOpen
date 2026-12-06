// Integer polygon booleans and offsets (Clipper). A region is a list of rings in
// millimetres, outer rings positive, holes negative, as Clipper returns them.
import * as clipper from './clipper.js';
import {polygons,rings} from './clipper-out.js';
import {BUTT,CAP,CLOSED,MITER,ROUND,SQUARE,cleanPath,offsetPaths} from './clipper-offset.js';
import * as wide from './clip-wide.js';

export const SCALE=1000;
const {INTERSECTION,UNION,DIFFERENCE,NONZERO,RANGE}=clipper;
/** Twice the signed area is positive for outlines. */
function area(ring) {
  const n=ring.length;
  if (n<3) return 0;
  let a=0;
  for (let i=0,j=n-1;i<n;j=i++) a+=(ring[j].X+ring[i].X)*(ring[j].Y-ring[i].Y);
  return -a*.5;
}
const orientation=ring=>area(ring)>=0;
let xy=new Int32Array(8192);
/** Hands a region to Clipper; false where numbers are too large for its quick arithmetic. */
function feed(region,type) {
  for (const ring of region) {
    const n=ring.length;
    if (n*2>xy.length) xy=new Int32Array(n*4);
    const a=xy;
    for (let i=0,o=0;i<n;i++,o+=2) {
      const {X,Y}=ring[i];
      if (X>RANGE || Y>RANGE || X<-RANGE || Y<-RANGE) return false;
      a[o]=X;a[o+1]=Y;
    }
    clipper.addPath(a,0,n,type);
  }
  return true;
}
export const toRing=points=>points.map(([x,z])=>({X:Math.round(x*SCALE),Y:Math.round(z*SCALE)}));
export const fromRing=ring=>ring.map(p=>[p.X/SCALE,p.Y/SCALE]);

/** A polygon {outer,holes} as a normalised region. */
export function polygonRegion(polygons) {
  const rings=[];
  for (const {outer,holes=[]} of polygons) {
    const o=toRing(outer);
    if (!orientation(o)) o.reverse();
    rings.push(o);
    for (const hole of holes) {
      const h=toRing(hole);
      if (orientation(h)) h.reverse();
      rings.push(h);
    }
  }
  return union(rings);
}
export const rectRegion=([w,n,e,s])=>[[{X:Math.round(w*SCALE),Y:Math.round(n*SCALE)},{X:Math.round(e*SCALE),Y:Math.round(n*SCALE)},
  {X:Math.round(e*SCALE),Y:Math.round(s*SCALE)},{X:Math.round(w*SCALE),Y:Math.round(s*SCALE)}]];

function run(type,subject,clip) {
  if (!subject.length && type!==UNION) return [];
  // Rings that touch at a point stay joined: separating them costs more than the cutting itself,
  // and the mesher unions each cell again before it triangulates.
  clipper.begin();
  if (!feed(subject,0) || clip?.length && !feed(clip,1)) return wide.run(type,subject,clip);
  clipper.execute(type,NONZERO,NONZERO);
  return rings();
}
// Rings whose box misses the other side's box cannot change a cut or an overlap: they are left out before Clipper sees them.
// A ring's holes lie inside its box, so a ring and its holes go together.
const boxes=new WeakMap();
function boxOf(ring) {
  let b=boxes.get(ring);
  if (b) return b;
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for (const {X,Y} of ring) {if (X<x0) x0=X;if (X>x1) x1=X;if (Y<y0) y0=Y;if (Y>y1) y1=Y;}
  boxes.set(ring,b=[x0,y0,x1,y1]);
  return b;
}
function extentOf(region) {
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for (const ring of region) {const b=boxOf(ring);if (b[0]<x0) x0=b[0];if (b[1]<y0) y0=b[1];if (b[2]>x1) x1=b[2];if (b[3]>y1) y1=b[3];}
  return [x0,y0,x1,y1];
}
const meets=(b,e)=>b[0]<=e[2] && b[2]>=e[0] && b[1]<=e[3] && b[3]>=e[1];
const within=(region,e)=>{let all=true;for (const r of region) if (!meets(boxOf(r),e)) {all=false;break;}return all?region:region.filter(r=>meets(boxOf(r),e));};
export const union=(...regions)=>run(UNION,regions.flat(),null);
export const intersect=(a,b)=>PREFILTER && a.length && b.length?run(INTERSECTION,within(a,extentOf(b)),within(b,extentOf(a))):run(INTERSECTION,a,b);
export const subtract=(a,...b)=>{
  const clip=b.flat();
  return clip.length?run(DIFFERENCE,a,PREFILTER && a.length?within(clip,extentOf(a)):clip):a;
};
let PREFILTER=true;
/** For the bench: Clipper sees every ring. */
export const prefilter=on=>{PREFILTER=on;};

/** Grow (positive) or shrink (negative) a region. */
export function offset(region,metres,{round=true,miter=2}={}) {
  if (!region.length) return [];
  return offsetPaths(region,metres*SCALE,round?ROUND:MITER,CLOSED,miter,.02*SCALE) ?? wide.offset(region,metres*SCALE,round,miter,.02*SCALE);
}

/** Corridor around an open line. */
export function corridor(points,half,{cap='butt'}={}) {
  const path=[toRing(points)];
  return offsetPaths(path,half*SCALE,ROUND,{butt:BUTT,round:CAP,square:SQUARE}[cap],2,.03*SCALE) ?? wide.corridor(path,half*SCALE,cap,.03*SCALE);
}

export function circle(x,z,r,n=28) {
  const ring=[];
  for (let i=0;i<n;i++) ring.push([x+Math.cos(i/n*Math.PI*2)*r,z+Math.sin(i/n*Math.PI*2)*r]);
  return polygonRegion([{outer:ring}]);
}

/** Fill concave corners with the given radius. */
export const fillet=(region,r)=>offset(offset(region,r),-r);

/** Remove slivers and hairline spikes narrower than 2r. */
export const open=(region,r)=>offset(offset(region,-r,{round:false}),r,{round:false});

export const clean=(region,metres=.02)=>region.map(ring=>cleanPath(ring,metres*SCALE)).filter(r=>r.length>2);
export const dropSmall=(region,least)=>region.filter(r=>Math.abs(area(r))>least*SCALE*SCALE);
export const areaOf=region=>region.reduce((sum,r)=>sum+area(r),0)/(SCALE*SCALE);

/** [{outer,holes}] with rings in millimetres. */
export function toPolygons(region) {
  if (!region.length) return [];
  clipper.begin();
  if (!feed(region,0)) return wide.toPolygons(region);
  clipper.execute(UNION,NONZERO,NONZERO,{asTree:true});
  return polygons();
}
