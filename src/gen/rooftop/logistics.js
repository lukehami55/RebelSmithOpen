import {frame} from '../buildings/poly.js';
import {bounds,contains} from './geometry.js';

// A mapped generator can cover several roof bays, with wide service aisles.
// Estimate the module-row direction from image gradients inside the generator.
export function readSolarBlocks(im,site,p) {
  const shape=site.outer,holes=site.holes ?? [],scratch=[];
  const tone=(x,z)=>{const c=im?.color(x,z,scratch);return c?(c[0]+2*c[1]+c[2])/4:null;};
  const [w,n,e,s]=site.box,lums=[];let xx=0,zz=0,xz=0;
  for (let z=n+2;z<s;z+=4.7) for (let x=w+2;x<e;x+=4.7) {
    if (!contains(shape,holes,x,z)) continue;
    const q=tone(x,z);if (q==null) continue;
    lums.push(q);
    const X=tone(x+.7,z),Z=tone(x,z+.7);if (X==null || Z==null) continue;
    const a=X-q,b=Z-q;if (a*a+b*b>1800) continue;
    xx+=a*a;zz+=b*b;xz+=a*b;
  }
  if (lums.length<12) return [];
  lums.sort((a,b)=>a-b);
  const mid=lums[lums.length>>1],upper=lums[Math.floor(lums.length*.94)];
  const angle=Math.hypot(xx-zz,2*xz)>(xx+zz)*.12?Math.atan2(2*xz,xx-zz)/2+Math.PI/2:p.reg.angle;
  const f=frame(p.reg.cx,p.reg.cz,angle),[u0,v0,u1,v1]=bounds(shape.map(q=>f.local(...q))),out=[];
  const cell=1.1,depth=3.5,pitch=4.1,cut=Math.min(upper,mid+Math.max(18,(upper-mid)*.58));
  for (let v=v0+depth/2;v<v1;v+=pitch) {
    let start=null;
    for (let u=u0+cell/2;u<=u1+cell;u+=cell) {
      let valid=u<u1;
      for (const dv of [-1.4,0,1.4]) {
        if (!valid) break;
        const [x,z]=f.world(u,v+dv),q=tone(x,z);
        valid=q!=null && q<=cut && contains(shape,holes,x,z);
      }
      if (valid && start==null) start=u-cell/2;
      if (valid || start==null) continue;
      const length=u-cell/2-start,count=Math.ceil(length/26);
      if (length>5.4) for (let k=0;k<count;k++) {
        const W=length/count,[x,z]=f.world(start+(k+.5)*W,v);
        out.push({type:'solar',block:true,x,z,w:W-.12,d:depth,angle,cols:W>16?24:W>7.7?12:6,blue:false,confidence:.97});
      }
      start=null;
    }
  }
  return out;
}
