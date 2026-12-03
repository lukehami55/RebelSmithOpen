// Integer polygon booleans and offsets (Clipper). A region is a list of rings in
// millimetres, outer rings positive, holes negative, as Clipper returns them.
import ClipperLib from 'clipper-lib';

export const SCALE=1000;
const {Clipper,ClipperOffset,ClipType,PolyType,PolyFillType,JoinType,EndType,PolyTree}=ClipperLib;
export const toRing=points=>points.map(([x,z])=>({X:Math.round(x*SCALE),Y:Math.round(z*SCALE)}));
export const fromRing=ring=>ring.map(p=>[p.X/SCALE,p.Y/SCALE]);

/** A polygon {outer,holes} as a normalised region. */
export function polygonRegion(polygons) {
  const rings=[];
  for (const {outer,holes=[]} of polygons) {
    const o=toRing(outer);
    if (!Clipper.Orientation(o)) o.reverse();
    rings.push(o);
    for (const hole of holes) {
      const h=toRing(hole);
      if (Clipper.Orientation(h)) h.reverse();
      rings.push(h);
    }
  }
  return union(rings);
}
export const rectRegion=([w,n,e,s])=>[[{X:Math.round(w*SCALE),Y:Math.round(n*SCALE)},{X:Math.round(e*SCALE),Y:Math.round(n*SCALE)},
  {X:Math.round(e*SCALE),Y:Math.round(s*SCALE)},{X:Math.round(w*SCALE),Y:Math.round(s*SCALE)}]];

function run(type,subject,clip) {
  if (!subject.length && type!==ClipType.ctUnion) return [];
  const c=new Clipper();
  // Rings that touch at a point stay joined: separating them costs more than the cutting itself,
  // and the mesher unions each cell again before it triangulates.
  if (subject.length) c.AddPaths(subject,PolyType.ptSubject,true);
  if (clip?.length) c.AddPaths(clip,PolyType.ptClip,true);
  const out=[];
  c.Execute(type,out,PolyFillType.pftNonZero,PolyFillType.pftNonZero);
  return out;
}
export const union=(...regions)=>run(ClipType.ctUnion,regions.flat(),null);
export const intersect=(a,b)=>run(ClipType.ctIntersection,a,b);
export const subtract=(a,...b)=>{
  const clip=b.flat();
  return clip.length?run(ClipType.ctDifference,a,clip):a;
};

/** Grow (positive) or shrink (negative) a region. */
export function offset(region,metres,{round=true,miter=2}={}) {
  if (!region.length) return [];
  const o=new ClipperOffset(miter,.02*SCALE);
  o.AddPaths(region,round?JoinType.jtRound:JoinType.jtMiter,EndType.etClosedPolygon);
  const out=[];
  o.Execute(out,metres*SCALE);
  return out;
}

/** Corridor around an open line. */
export function corridor(points,half,{cap='butt'}={}) {
  const o=new ClipperOffset(2,.03*SCALE);
  o.AddPath(toRing(points),JoinType.jtRound,{butt:EndType.etOpenButt,round:EndType.etOpenRound,square:EndType.etOpenSquare}[cap]);
  const out=[];
  o.Execute(out,half*SCALE);
  return out;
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

export const clean=(region,metres=.02)=>Clipper.CleanPolygons(region,metres*SCALE).filter(r=>r.length>2);
export const dropSmall=(region,area)=>region.filter(r=>Math.abs(Clipper.Area(r))>area*SCALE*SCALE);
export const areaOf=region=>region.reduce((sum,r)=>sum+Clipper.Area(r),0)/(SCALE*SCALE);

/** [{outer,holes}] with rings in millimetres. */
export function toPolygons(region) {
  if (!region.length) return [];
  const c=new Clipper(),tree=new PolyTree();
  c.AddPaths(region,PolyType.ptSubject,true);
  c.Execute(ClipType.ctUnion,tree,PolyFillType.pftNonZero,PolyFillType.pftNonZero);
  const out=[];
  const visit=node=>{
    for (const child of node.Childs()) {
      const holes=child.Childs();
      out.push({outer:child.Contour(),holes:holes.map(h=>h.Contour())});
      for (const hole of holes) visit(hole);
    }
  };
  visit(tree);
  return out;
}
