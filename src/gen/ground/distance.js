// Exact signed distance to a region outline near it (negative inside), from
// binned segments. Beyond `reach` the caller's raster value is returned.
import {SCALE} from './clip.js';

const BIN=6;

export function signedDistance(region,bounds,reach,coarse) {
  const [w,n,e,s]=bounds.map((v,i)=>i<2?v-reach:v+reach),cols=Math.ceil((e-w)/BIN),rows=Math.ceil((s-n)/BIN),bins=new Map();
  for (const ring of region) for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],seg=[a.X/SCALE,a.Y/SCALE,b.X/SCALE,b.Y/SCALE];
    if (Math.hypot(seg[2]-seg[0],seg[3]-seg[1])<1e-4) continue;
    const x0=Math.max(0,Math.floor((Math.min(seg[0],seg[2])-reach-w)/BIN)),x1=Math.min(cols-1,Math.floor((Math.max(seg[0],seg[2])+reach-w)/BIN));
    const z0=Math.max(0,Math.floor((Math.min(seg[1],seg[3])-reach-n)/BIN)),z1=Math.min(rows-1,Math.floor((Math.max(seg[1],seg[3])+reach-n)/BIN));
    for (let z=z0;z<=z1;z++) for (let x=x0;x<=x1;x++) {
      const k=z*cols+x,list=bins.get(k);
      if (list) list.push(seg);else bins.set(k,[seg]);
    }
  }
  return (x,z)=>{
    const rough=coarse(x,z);
    if (rough>reach+1.5 || rough<-reach-1.5) return rough;
    const list=bins.get(Math.floor((z-n)/BIN)*cols+Math.floor((x-w)/BIN));
    if (!list) return rough;
    let best=Infinity,sign=1;
    for (const [ax,az,bx,bz] of list) {
      const dx=bx-ax,dz=bz-az,t=((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),c=t<0?0:t>1?1:t,px=ax+dx*c-x,pz=az+dz*c-z,d=px*px+pz*pz;
      if (d<best-1e-9) {
        best=d;
        // Outward of a segment is (dz,-dx): see curbs.js.
        sign=(x-ax)*dz-(z-az)*dx>=0?1:-1;
      } else if (d<best+1e-9) {
        // Equidistant at a shared corner: inside only if both sides agree.
        const other=(x-ax)*dz-(z-az)*dx>=0?1:-1;
        if (other!==sign) sign=rough>=0?1:-1;
      }
    }
    if (best>reach*reach) return rough;
    return Math.sqrt(best)*sign;
  };
}
