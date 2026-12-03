// The library itself, for numbers too large for clipper.js (shapes tens of kilometres from the origin).
import ClipperLib from 'clipper-lib';
const {Clipper,ClipperOffset,ClipType,PolyType,PolyFillType,JoinType,EndType,PolyTree}=ClipperLib;

const TYPES=[ClipType.ctIntersection,ClipType.ctUnion,ClipType.ctDifference];
function fed(subject,clip) {
  const c=new Clipper();
  if (subject.length) c.AddPaths(subject,PolyType.ptSubject,true);
  if (clip?.length) c.AddPaths(clip,PolyType.ptClip,true);
  return c;
}
export function run(type,subject,clip) {
  const out=[];
  fed(subject,clip).Execute(TYPES[type],out,PolyFillType.pftNonZero,PolyFillType.pftNonZero);
  return out;
}
export function offset(region,by,round,miter,arc) {
  const o=new ClipperOffset(miter,arc),out=[];
  o.AddPaths(region,round?JoinType.jtRound:JoinType.jtMiter,EndType.etClosedPolygon);
  o.Execute(out,by);
  return out;
}
export function corridor(path,half,cap,arc) {
  const o=new ClipperOffset(2,arc),out=[];
  o.AddPaths(path,JoinType.jtRound,{butt:EndType.etOpenButt,round:EndType.etOpenRound,square:EndType.etOpenSquare}[cap]);
  o.Execute(out,half);
  return out;
}
export function toPolygons(region) {
  const tree=new PolyTree(),out=[];
  fed(region,null).Execute(ClipType.ctUnion,tree,PolyFillType.pftNonZero,PolyFillType.pftNonZero);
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
