import {colourClass} from '../recreation/palette.js';
import {at} from './recipe.js';

const light=c=>(c[0]+2*c[1]+c[2])/4;
// A concrete curb next to lawn can have a long, bright centreline. A trailer has
// two distinct sides and an interior wide enough for a vehicle body.
export function hasTrailerWidth(im,p) {
  let edges=0,verge=0,wide=0;
  const difference=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]));
  for (const t of [-.29,0,.29]) {
    const get=u=>im.color(...at(p.x,p.z,p.yaw,u,p.l*t)),c=get(0),a=get(-2.16),b=get(2.16),l=get(-.92),r=get(.92);
    if (!c || !a || !b || !l || !r) continue;
    if (Math.min(difference(a,c),difference(b,c))>=16) edges++;
    if (Math.max(difference(l,c),difference(r,c))<47) wide++;
    if ([-3.3,3.3].some(u=>{
      const pos=at(p.x,p.z,p.yaw,u,p.l*t),v=im.color(...pos);
      return v && v[1]>v[0]+4 && v[1]>v[2]+13 && (im.ndvi?.(...pos) ?? 0)>.14;
    })) verge++;
  }
  return edges>=2 && (verge<2 || wide>=2);
}
export function readBody(im,p) {
  const get=(u,v)=>im.color(...at(p.x,p.z,p.yaw,u,v));
  const rear=get(0,-p.l*.45);
  if (rear) p.door=colourClass(rear);
  if (p.kind!=='trailer') return;
  let camber=0,open=0,deck=0;
  for (const v of [-.34,-.17,0,.17,.34]) {
    const samples=[-2.1,-.96,0,.96,2.1].map(u=>get(u,v*p.l));
    if (samples.some(c=>!c)) continue;
    const [a,b,m,d,e]=samples.map(light),floor=(a+e)/2;
    if (m-Math.max(b,d)>13 && Math.abs(b-d)<37 && m>136) camber++;
    if (Math.abs(m-floor)<16 && Math.min(Math.abs(m-d),Math.abs(m-b))>25) open++;
    const c=samples[2];
    if (c[0]>c[2]*1.18 && m<173 && m>68 && Math.abs(m-b)<28 && Math.abs(m-d)<28) deck++;
  }
  if (open>=3) p.form='chassis';
  else if (camber>=4) p.form='tanker';
  else if (deck>=4) p.form='flatbed';
  else if (p.colour==='white') {
    const unit=get(0,p.l*.46),roof=get(0,p.l*.28),nose=get(0,p.l*.55);
    if (unit && roof && nose && light(unit)<light(roof)-30 && light(nose)<light(roof)-19) p.form='reefer';
  }
}
