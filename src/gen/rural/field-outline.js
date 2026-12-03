// The outline of a field as straight sides.
import {areaOf,boundsOf,convexHull,rectFrame,ringArea} from '../recreation/geometry.js';

// Simplify a closed convex boundary by the greatest perpendicular error. The
// neighbours of a removed pixel corner become one surveyed straight side.
function straightSides(hull,error) {
  const out=hull.slice();
  while(out.length>3){
    let least=Infinity,drop=0;
    for(let i=0;i<out.length;i++){
      const [x,z]=out[i],a=out[(i+out.length-1)%out.length],b=out[(i+1)%out.length];
      const dx=b[0]-a[0],dz=b[1]-a[1];
      const distance=Math.abs(dx*(a[1]-z)-dz*(a[0]-x))/Math.hypot(dx,dz);
      if(distance<least){least=distance;drop=i;}
    }
    if(least>error)break;
    out.splice(drop,1);
  }
  return out;
}
export function fieldOutline(p,error,area=areaOf(p)) {
  if(area<12000)return null;
  const hull=convexHull(p.outer),frame=rectFrame(hull);
  if(frame.hv*2<25 || area<Math.abs(ringArea(hull))*.8)return null;
  const outer=straightSides(hull,error);
  if(Math.abs(ringArea(outer))<12000 || rectFrame(outer).hv*2<25)return null;
  // Refuse fields with meaningful internal exclusions instead of spanning them.
  if(p.holes?.some(h=>Math.abs(ringArea(h))>Math.max(180,area*.012)))return null;
  return {...p,outer,holes:[],box:boundsOf(outer)};
}
