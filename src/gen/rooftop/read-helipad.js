import {frame} from '../buildings/poly.js';
import {fits} from './geometry.js';

// Sample the two uprights, crossbar and negative space of a painted H. A white
// roof, a collection of skylights, or a hospital tag on its own supplies no mark.
export function hospitalMark(tile,p) {
  if (!tile.imagery || !(p.b.kind==='hospital' || p.f.zone?.medical) || p.b.area<260) return null;
  const f=frame(p.reg.cx,p.reg.cz,p.reg.angle),[u0,v0,u1,v1]=p.reg.box,im=tile.imagery;
  const tone=(x,z)=>{const c=im.color(x,z);return c?.length?(c[0]+c[1]+c[2])/3:0;};
  const step=Math.max(.85,Math.sqrt(p.b.area/2000));
  for (let v=v0+7;v<v1-7;v+=step) for (let u=u0+7;u<u1-7;u+=step) {
    const [x,z]=f.world(u,v),middle=tone(x,z);if (middle<152 || Math.min(tone(x+2,z),tone(x,z+2),tone(x-2,z),tone(x,z-2))>middle-35) continue;
    for (const turn of [0,Math.PI/2,Math.PI/4,-Math.PI/4]) for (const width of [14,19,23]) {
      const g=frame(x,z,f.angle+turn),at=(a,b)=>tone(...g.world(a*width,b*width));
      if (Math.min(at(-.105,0),at(.105,0))<middle-28 || Math.max(at(0,.12),at(0,-.12))>middle-40) continue;
      if (![-.105,.105].every(a=>[-.12,.12].every(b=>at(a,b)>middle-27))) continue;
      let boundary=0;
      for (let i=0;i<12;i++) {const a=i*Math.PI/6,c=Math.cos(a),s=Math.sin(a);if ([.41,.44,.47].some(r=>at(c*r,s*r)>at(c*.34,s*.34)+25)) boundary++;}
      if (boundary>=7 && fits(x,z,width,width,g.angle,p.reg.ring,p.b.holes ?? [],.6)) return {x,z,w:width,d:width,type:'helipad',angle:g.angle,confidence:.91};
    }
  }
  return null;
}
