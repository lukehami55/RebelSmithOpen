import {sitesOf} from '../../data/sites.js';
import {insideShape,segmentDistance} from '../recreation/geometry.js';
import {at,axis,clamp,inside,owns,sampleLight,touches} from './layout.js';

function nearestBank(water,x,z) {
  let best=null;
  for (const p of water) {
    if (!touches([x,z,x,z],p.box,45)) continue;
    for (let i=0,j=p.outer.length-1;i<p.outer.length;j=i++) {
      const a=p.outer[j],b=p.outer[i];
      if (x<Math.min(a[0],b[0])-40 || x>Math.max(a[0],b[0])+40 || z<Math.min(a[1],b[1])-40 || z>Math.max(a[1],b[1])+40) continue;
      const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
      if (l<.2) continue;
      const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(l*l),0,1),px=a[0]+dx*t,pz=a[1]+dz*t,d=Math.hypot(x-px,z-pz);
      if (d>40 || best && best.d<=d) continue;
      let nx=-dz/l,nz=dx/l;if (!insideShape(px+nx*3,pz+nz*3,p)) {nx=-nx;nz=-nz;}
      best={x:px,z:pz,yaw:Math.atan2(nx,nz),d};
    }
  }
  return best;
}
// A named launch POI may sit on the lot or the lawn beside it. A service spur
// ending at the shore fixes the trailer's direction and the concrete centre.
function approach(tile,wet,x,z,radius) {
  let best;
  for (const road of tile.vectors.roads ?? []) {
    if (road.cls!=='service' || road.bridge || road.service==='driveway') continue;
    for (const reverse of [true,false]) {
      const end=reverse?road.points[0]:road.points.at(-1),prev=reverse?road.points[1]:road.points.at(-2);
      if (!prev || Math.hypot(end[0]-x,end[1]-z)>radius) continue;
      const bank=nearestBank(wet,...end);if (!bank || bank.d>9) continue;
      const yaw=Math.atan2(end[0]-prev[0],end[1]-prev[1]);
      if (Math.cos(yaw-bank.yaw)<.56) continue;
      const score=bank.d+Math.hypot(bank.x-x,bank.z-z)*.33;
      if (!best || score<best.score) best={...bank,yaw,score,road};
    }
  }
  return best;
}
function rampWidth(photo,b) {
  if (!photo) return 4.7;
  const L=sampleLight(photo),p=(u,v)=>at(b.x,b.z,b.yaw,u,v);
  const paved=u=>[-6,-9,-13].filter(v=>L(...p(u,v))>66 && (photo.ndvi(...p(u,v)) ?? 0)<.20).length>=2;
  let width=0;for (const sign of [-1,1]) {let edge=2;while(edge<9 && paved(sign*(edge+1))) edge++;width+=edge;}
  return width;
}
export function readShore(tile) {
  const out=[],bound=tile.padded ?? tile.bounds,wet=tile.vectors.water ?? [],mapped=sitesOf(tile,'ramp');
  // Breakwaters, groynes and jetties are the water kit's (tile.vectors.works).
  if (!wet.length && !mapped.length) return out;
  for (const place of tile.vectors.places ?? []) if (/\b(boat|watercraft|canoe|kayak) (launch|ramp|landing)\b/i.test(place.name) && !mapped.some(p=>p.kind==='ramp' && touches(p.box,[place.x,place.z,place.x,place.z],40))) {
    mapped.push({id:place.id,point:[place.x,place.z],box:[place.x,place.z,place.x,place.z],kind:'ramp',raw:{}});
  }
  for (const p of mapped) {
    if (!touches(p.box,bound,22)) continue;
    const raw=p.raw ?? {};
    if (p.kind!=='ramp') continue;
    const f=p.outer?axis(p):null,a=p.points?.[0],b=p.points?.at(-1),cx=f?.x ?? p.point?.[0] ?? (a[0]+b[0])/2,cz=f?.z ?? p.point?.[1] ?? (a[1]+b[1])/2;
    const bank=approach(tile,wet,cx,cz,32) ?? nearestBank(wet,cx,cz);
    if (!bank) continue;
    out.push({...bank,id:p.id,kind:'ramp',existingDock:(tile.vectors.landmarks ?? []).some(q=>q.kind==='pier' && touches(q.box,[bank.x,bank.z,bank.x,bank.z],18)),length:clamp(f?.length || (a && Math.hypot(b[0]-a[0],b[1]-a[1])) || (bank.road?32:22),13,55),width:clamp(parseFloat(raw.width) || f?.width || rampWidth(tile.imagery,bank),3,24),slope:clamp(parseFloat(raw.incline)/100 || .13,.07,.20),confidence:1});
  }
  return out;
}
