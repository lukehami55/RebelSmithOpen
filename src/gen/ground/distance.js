// Exact signed distance to a region outline near it (negative inside), from
// binned segments. Beyond `reach` the caller's raster value is returned.
import {SCALE} from './clip.js';

const BIN=6;

export function signedDistance(region,bounds,reach,coarse) {
  const [w,n,e,s]=bounds.map((v,i)=>i<2?v-reach:v+reach),cols=Math.ceil((e-w)/BIN),rows=Math.ceil((s-n)/BIN),bins=new Array(cols*rows).fill(null);
  for (const ring of region) for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],ax=a.X/SCALE,az=a.Y/SCALE,bx=b.X/SCALE,bz=b.Y/SCALE;
    if (Math.hypot(bx-ax,bz-az)<1e-4) continue;
    const x0=Math.max(0,Math.floor((Math.min(ax,bx)-reach-w)/BIN)),x1=Math.min(cols-1,Math.floor((Math.max(ax,bx)+reach-w)/BIN));
    const z0=Math.max(0,Math.floor((Math.min(az,bz)-reach-n)/BIN)),z1=Math.min(rows-1,Math.floor((Math.max(az,bz)+reach-n)/BIN));
    for (let z=z0;z<=z1;z++) for (let x=x0;x<=x1;x++) (bins[z*cols+x]??=[]).push(ax,az,bx,bz);
  }
  for (let k=0;k<bins.length;k++) if (bins[k]) bins[k]=Float64Array.from(bins[k]);
  const reach2=reach*reach;
  return (x,z)=>{
    const rough=coarse(x,z);
    if (rough>reach+1.5 || rough<-reach-1.5) return rough;
    const c=Math.floor((x-w)/BIN),r=Math.floor((z-n)/BIN),list=c>=0 && r>=0 && c<cols && r<rows?bins[r*cols+c]:null;
    return list?nearest(list,x,z,rough,reach2):rough;
  };
}
function nearest(list,x,z,rough,reach2) {
  let best=Infinity,sign=1;
  for (let k=0;k<list.length;k+=4) {
    const ax=list[k],az=list[k+1],dx=list[k+2]-ax,dz=list[k+3]-az,t=((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),c=t<0?0:t>1?1:t,px=ax+dx*c-x,pz=az+dz*c-z,d=px*px+pz*pz;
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
  return best>reach2?rough:Math.sqrt(best)*sign;
}
