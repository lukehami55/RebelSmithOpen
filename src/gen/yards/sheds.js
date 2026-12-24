// Read: sheds seen in the back yards. The laser survey gives small roofs (data/lidar/sheds.js); the photograph tells a roof from a bush.
// Fitted on 384 of them sorted by hand in seventy neighbourhoods: seven in ten taken for sheds are, and it finds half of those there.
import {insideRing} from '../recreation/geometry.js';

/** How likely, as a sum: over ENOUGH it is taken for a shed. bare: how much less green it is than what lies round it; back: metres behind the house. */
const ENOUGH=-.6;
export const shedScore=(r,bare,back)=>2.91*bare+.196*Math.min(20,r.long*r.short)+.051*Math.min(20,back)-9.7*Math.min(.25,r.rough)-8.1*r.under-6.76*Math.min(.6,r.over)+1.9*Math.min(.6,r.round)-3.16;

/** -> Map house -> its shed {x,z,ux,uz,long,short,top} */
export function seenSheds(tile,houses) {
  const out=new Map(),roofs=tile.lidar?.sheds ?? [];
  if (!roofs.length || !tile.imagery) return out;
  const ndvi=(x,z)=>tile.imagery.ndvi(x,z) ?? 0;
  for (const r of roofs) {
    let best=null;
    for (const h of houses) {
      const f=h.frame,[u,v]=f.local(r.x,r.z);
      if (u>=f.hu || u<=-f.hu-h.rear-2.5 || v<=-f.hv-h.sides['-1'].reach-1.5 || v>=f.hv+h.sides['1'].reach+1.5) continue;
      const back=-f.hu-u;
      if (!best || back<best.back) best={h,back};
    }
    if (!best || insideRing(r.x,r.z,best.h.building.outer)) continue;
    let inside=0,n=0,round=0,m=0;
    for (let u=-r.long/2-1.6;u<=r.long/2+1.7;u+=.5) for (let v=-r.short/2-1.6;v<=r.short/2+1.7;v+=.5) {
      const du=Math.abs(u)-r.long/2,dv=Math.abs(v)-r.short/2;
      if (du>0 && du<=.8 && dv<=.8 || dv>0 && dv<=.8 && du<=.8) continue;
      const g=ndvi(r.x+u*r.ux-v*r.uz,r.z+u*r.uz+v*r.ux);
      if (du<=0 && dv<=0) {inside+=g;n++;} else {round+=g;m++;}
    }
    const score=shedScore(r,4*(round/m-inside/n),best.back),had=out.get(best.h);
    if (score>ENOUGH && !(had?.score>=score)) out.set(best.h,{...r,score});
  }
  return out;
}
