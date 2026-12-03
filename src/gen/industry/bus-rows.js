import {Bins} from '../ground/lots/stalls.js';
import {at} from './recipe.js';

// A close-packed yellow fleet can be one connected patch. Use two measured roof centres as
// the pitch, then inspect every predicted bay, including the two ends of the bus.
export function yellowBays(im,slots,allowed) {
  const bins=new Bins(8),out=[];
  for (const p of slots) bins.add(p);
  const yellow=c=>c && c[0]>133 && c[1]>.60*c[0] && c[2]<c[1]*.83 && c[0]>c[2]+34;
  const seen=(x,z)=>{for (const p of bins.near(x,z,10)) {
    const u=x-p.x,v=z-p.z;
    if (Math.abs(u*p.dx+v*p.dz)<p.l*.83 && Math.abs(v*p.dx-u*p.dz)<2.58) return true;
  }return false;};
  for (const p of slots) {
    if (p.kind!=='schoolBus') continue;
    let neighbor=null,dist=6.8;
    for (const q of bins.near(p.x,p.z,7)) {
      const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
      if (q.kind===p.kind && d>=2.65 && d<dist && Math.abs(dx*p.dx+dz*p.dz)<1.7 && Math.abs(p.dx*q.dx+p.dz*q.dz)>.98) {neighbor=q;dist=d;}
    }
    if (!neighbor) continue;
    for (const side of [-1,1]) for (let k=1;k<=4;k++) {
      const x=p.x+side*k*(neighbor.x-p.x),z=p.z+side*k*(neighbor.z-p.z);
      if (seen(x,z)) continue;
      if (!allowed(x,z) || (im.ndvi?.(x,z) ?? 0)>.26) break;
      const get=(u,v)=>im.color(...at(x,z,p.yaw,u,v));
      const inside=[-.34,-.18,0,.18,.34].filter(t=>[-.48,.48].every(u=>yellow(get(u,p.l*t)))).length;
      if (inside<4 || yellow(get(0,p.l*.62)) && yellow(get(0,-p.l*.62))) break;
      const slot={...p,x,z,pitch:dist,colour:'yellow',confidence:.79};
      bins.add(slot);out.push(slot);
    }
  }
  return out;
}
