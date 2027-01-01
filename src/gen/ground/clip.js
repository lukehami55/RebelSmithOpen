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
function feed(region,type,cx,cy) {
  for (const ring of region) {
    const n=ring.length;
    if (n*2>xy.length) xy=new Int32Array(n*4);
    const a=xy;
    for (let i=0,o=0;i<n;i++,o+=2) {
      const {X,Y}=ring[i];
      if (Math.abs(X-cx)>RANGE || Math.abs(Y-cy)>RANGE) return false;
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

// Rows (y) a region spans, and the rings of a region that reach into rows [lo,hi].
let spanLo=0,spanHi=0;
function span(region) {
  let lo=Infinity,hi=-Infinity;
  for (const ring of region) for (let i=0;i<ring.length;i++) {const y=ring[i].Y;if (y<lo) lo=y;if (y>hi) hi=y;}
  spanLo=lo;spanHi=hi;
}
let wideRing=false;
const fits=ring=>{for (let i=0;i<ring.length;i++) {const {X,Y}=ring[i];if (X>RANGE || Y>RANGE || X<-RANGE || Y<-RANGE) return false;}return true;};
function reaching(region,lo,hi) {
  let out=null;
  for (let k=0;k<region.length;k++) {
    const ring=region[k];
    let a=Infinity,b=-Infinity;
    for (let i=0;i<ring.length;i++) {const y=ring[i].Y;if (y<a) a=y;if (y>b) b=y;}
    const keep=b>=lo && a<=hi;
    // One the quick arithmetic cannot take sends the whole run to the library, as before.
    if (!keep && !fits(ring)) wideRing=true;
    if (!keep && !out) out=region.slice(0,k);
    else if (keep && out) out.push(ring);
  }
  return out ?? region;
}
/** Regions that came out as less than nothing since this worker began: mended, and left wrong. A tile tells of them (meta.joins, world/worker.js). */
export const faults={mended:0,left:0};
const quarter=region=>region.map(ring=>ring.map(({X,Y})=>({X:Y,Y:-X})));
/**
 * Clipper now and then loses an outline and leaves its holes: a region of less than nothing, which cut from a tile would take all but itself.
 * Met from another side, the same rings come out whole; if from none, parts() may try.
 */
export function sound(cut,subject,clip,parts=null) {
  const out=cut(subject,clip);
  if (areaOf(out)>=0) return out;
  for (let k=1,a=subject,b=clip;k<4;k++) {
    a=quarter(a);b=b && quarter(b);
    let q=cut(a,b);
    if (areaOf(q)<0) continue;
    for (let n=k;n<4;n++) q=quarter(q);
    faults.mended++;
    return q;
  }
  const last=parts?.();
  if (last && areaOf(last)>=0) {faults.mended++;return last;}
  faults.left++;
  return out;
}
const run=(type,subject,clip,parts)=>sound((a,b)=>cutOnce(type,a,b),subject,clip,parts);
function cutOnce(type,subject,clip) {
  if (!subject.length && type!==UNION) return [];
  // A ring wholly above or below every ring of the other operand adds nothing an intersection keeps or a difference takes away,
  // and no beam (row of events) where the result lies: it is left out, the result unchanged (s4).
  if (type!==UNION && clip?.length) {
    span(subject);
    const slo=spanLo,shi=spanHi,s0=subject,c0=clip;
    wideRing=false;
    if (type===INTERSECTION) {
      span(clip);
      subject=reaching(subject,spanLo,spanHi);
    }
    clip=reaching(clip,slo,shi);
    if (wideRing) {subject=s0;clip=c0;}
    else if (!subject.length) return [];
  }
  // Rings that touch at a point stay joined: separating them costs more than the cutting itself,
  // and the mesher unions each cell again before it triangulates.
  clipper.begin();
  const p=subject[0]?.[0],cx=clipper.windowCentre(p?.X ?? 0),cy=clipper.windowCentre(p?.Y ?? 0);
  if (!feed(subject,0,cx,cy) || clip?.length && !feed(clip,1,cx,cy)) return wide.run(type,subject,clip);
  clipper.execute(type,NONZERO,NONZERO);
  return rings();
}
export const union=(...regions)=>run(UNION,regions.flat(),null,regions.length>1?()=>regions.reduce((a,b)=>cutOnce(UNION,a.concat(b),null),[]):null);
/**
 * The union of finished regions, checked. Now and then (one tile in a hundred looked at) Clipper, the library too, loses the outline of a block among the
 * rings it returns, and the whole block then counts as pavement and stands without a kerb. A union is never smaller than its largest
 * part nor larger than all of them together: where it is, the parts are joined one at a time, in another order or two if that fails as well.
 */
export function joined(...regions) {
  const sizes=regions.map(areaOf),most=Math.max(...sizes)-1,all=sizes.reduce((a,b)=>a+b,0)+1;
  const possible=out=>{const a=areaOf(out);return a>=most && a<=all;};
  const first=union(...regions);
  if (possible(first)) return first;
  for (let k=0;k<Math.min(3,regions.length);k++) {
    const out=[...regions.slice(k),...regions.slice(0,k)].reduce((a,b)=>union(a,b));
    if (possible(out)) return out;
  }
  return first;
}
export const intersect=(a,b)=>run(INTERSECTION,a,b);
export const subtract=(a,...b)=>{
  const clip=b.flat();
  return clip.length?run(DIFFERENCE,a,clip):a;
};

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
// Narrow cracks that run out from a larger ring double back on themselves.
// Prune those reversals without straightening shallow forward bends.
export const trimFolds=region=>region.map(ring=>cleanPath(ring,.01*SCALE,true)).filter(r=>r.length>2);
export const dropSmall=(region,least)=>region.filter(r=>Math.abs(area(r))>least*SCALE*SCALE);
export const areaOf=region=>region.reduce((sum,r)=>sum+area(r),0)/(SCALE*SCALE);

/** [{outer,holes}] with rings in millimetres. */
export function toPolygons(region) {
  if (!region.length) return [];
  clipper.begin();
  const p=region[0]?.[0];
  if (!feed(region,0,clipper.windowCentre(p?.X ?? 0),clipper.windowCentre(p?.Y ?? 0))) return wide.toPolygons(region);
  clipper.execute(UNION,NONZERO,NONZERO,{asTree:true});
  return polygons();
}
