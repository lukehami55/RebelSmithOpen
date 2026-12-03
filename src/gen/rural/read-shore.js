import {coastalWorks} from './read-coast.js';
import {sitesOf} from '../../data/sites.js';
import {boundsOf,insideShape,segmentDistance} from '../recreation/geometry.js';
import {area,at,axis,clamp,inside,owns,sampleLight,touches} from './layout.js';

function crossSections(p) {
  // Cut across a curved rubble mound. Each interval follows its own banks, including inlets.
  const {x,z,yaw,length}=axis(p),c=Math.cos(yaw),s=Math.sin(yaw);
  const rings=[p.outer,...(p.holes ?? [])].map(r=>r.map(([a,b])=>[(a-x)*c-(b-z)*s,(a-x)*s+(b-z)*c]));
  const strips=[],count=Math.ceil(length/5),step=length/count;
  for (let i=0;i<count;i++) {
    const v=(i+.5)*step-length/2,cuts=[];
    for (const r of rings) for (let k=0,j=r.length-1;k<r.length;j=k++) {
      const a=r[k],b=r[j];if ((a[1]>v)===(b[1]>v)) continue;
      cuts.push(a[0]+(v-a[1])*(b[0]-a[0])/(b[1]-a[1]));
    }
    cuts.sort((a,b)=>a-b);
    for (let k=1;k<cuts.length;k+=2) {
      const w=cuts[k]-cuts[k-1];if (w<1 || w>60) continue;
      const [px,pz]=at(x,z,yaw,(cuts[k]+cuts[k-1])/2,v);
      strips.push({x:px,z:pz,yaw,width:w,length:step});
    }
  }
  return strips;
}
function lineStrips(points,width) {
  const out=[];
  for (let i=1;i<points.length;i++) {
    const [a,b]=[points[i-1],points[i]],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),n=Math.ceil(l/5);
    for (let k=0;k<n;k++) out.push({x:a[0]+dx*(k+.5)/n,z:a[1]+dz*(k+.5)/n,yaw:Math.atan2(dx,dz),width,length:l/n});
  }
  return out;
}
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
  const out=[],bound=tile.padded ?? tile.bounds,wet=tile.vectors.water ?? [],mapped=sitesOf(tile,'ramp','jetty');
  if (!wet.length && !mapped.length && !tile.vectors.landmarks?.some(f=>f.kind==='breakwater')) return out;
  for (const place of tile.vectors.places ?? []) if (/\b(boat|watercraft|canoe|kayak) (launch|ramp|landing)\b/i.test(place.name) && !mapped.some(p=>p.kind==='ramp' && touches(p.box,[place.x,place.z,place.x,place.z],40))) {
    mapped.push({id:place.id,point:[place.x,place.z],box:[place.x,place.z,place.x,place.z],kind:'ramp',raw:{}});
  }
  for (const f of tile.vectors.landmarks ?? []) if (f.kind==='breakwater' && !mapped.some(p=>p.kind==='jetty' && touches(p.box,f.box,2))) mapped.push({...f,kind:'jetty',raw:{}});
  for (const p of mapped) {
    if (!touches(p.box,bound,22)) continue;
    const raw=p.raw ?? {};
    if (p.kind==='jetty' && (p.outer || p.points)) {
      const strips=p.outer?crossSections(p):lineStrips(p.points,clamp(parseFloat(raw.width) || 6,2,32));
      out.push({kind:'jetty',id:p.id,strips:strips.filter(q=>owns(bound,q.x,q.z)),height:clamp(parseFloat(raw.height) || 1.8,.5,5),cap:/concrete|paved/.test(raw.surface ?? ''),light:raw['seamark:type']==='light_minor'?strips.at(-1):null,confidence:1});continue;
    }
    if (p.kind!=='ramp') continue;
    const f=p.outer?axis(p):null,a=p.points?.[0],b=p.points?.at(-1),cx=f?.x ?? p.point?.[0] ?? (a[0]+b[0])/2,cz=f?.z ?? p.point?.[1] ?? (a[1]+b[1])/2;
    const bank=approach(tile,wet,cx,cz,32) ?? nearestBank(wet,cx,cz);
    if (!bank) continue;
    out.push({...bank,id:p.id,kind:'ramp',existingDock:(tile.vectors.landmarks ?? []).some(q=>q.kind==='pier' && touches(q.box,[bank.x,bank.z,bank.x,bank.z],18)),length:clamp(f?.length || (a && Math.hypot(b[0]-a[0],b[1]-a[1])) || (bank.road?32:22),13,55),width:clamp(parseFloat(raw.width) || f?.width || rampWidth(tile.imagery,bank),3,24),slope:clamp(parseFloat(raw.incline)/100 || .13,.07,.20),confidence:1});
  }
  out.push(...coastalWorks(tile,mapped));
  // Only search at an access road or parking edge within one boat length of a mapped bank.
  if (!wet.length || !tile.imagery) return out;
  const light=sampleLight(tile.imagery),probes=[];
  for (const p of tile.vectors.parking ?? []) if (touches(p.box,bound,20)) for (let i=0;i<p.outer.length;i++) {
    const a=p.outer[i],b=p.outer[(i+1)%p.outer.length],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/8);
    for (let k=0;k<n;k++) probes.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);
  }
  for (const r of tile.vectors.roads ?? []) if (r.cls==='service' && !r.bridge) probes.push(r.points[0],r.points.at(-1));
  const seen=[];
  for (const [x,z] of probes) {
    if (!owns(bound,x,z) || !wet.some(p=>touches(p.box,[x,z,x,z],30)) || wet.some(p=>inside(p,x,z))) continue;
    const b=nearestBank(wet,x,z);if (!b || b.d>29 || seen.some(q=>Math.hypot(q.x-b.x,q.z-b.z)<3)) continue;
    seen.push(b);
    const spur=approach(tile,wet,b.x,b.z,8);
    if (spur && !out.some(q=>q.kind==='ramp' && Math.hypot(q.x-spur.x,q.z-spur.z)<26)) {
      const adjacent=(tile.vectors.parking ?? []).some(p=>touches(p.box,[spur.x,spur.z,spur.x,spur.z],55));
      const L=(u,v)=>light(...at(spur.x,spur.z,spur.yaw,u,v));
      if (adjacent && [-1.4,0,1.4].every(u=>L(u,-7)>70 && L(u,-7)>L(u,8)+22 && (tile.imagery.ndvi(...at(spur.x,spur.z,spur.yaw,u,-7)) ?? 0)<.16)) {
        out.push({...spur,kind:'ramp',id:'launch-'+spur.road.id,width:rampWidth(tile.imagery,spur),length:30,slope:.13,confidence:.9});continue;
      }
    }
    const sample=(u,v)=>at(b.x,b.z,b.yaw,u,v),lum=(u,v)=>light(...sample(u,v)),veg=(u,v)=>tile.imagery.ndvi(...sample(u,v)) ?? 0;
    if ([-8,-4,-1,2].some(v=>[-1.4,0,1.4].some(u=>!(lum(u,v)>86) || veg(u,v)>.12))) continue;
    const wetEdge=Math.max(lum(-7,3),lum(7,3)),tongue=lum(0,3);
    if (!(tongue>wetEdge+18 && lum(0,-4)>lum(0,11)+22)) continue;
    if ((tile.vectors.roads ?? []).some(r=>r.bridge && r.points.some((q,i)=>i && segmentDistance(b.x,b.z,r.points[i-1],q)<14))) continue;
    if (!out.some(q=>q.kind==='ramp' && Math.hypot(q.x-b.x,q.z-b.z)<14)) out.push({...b,kind:'ramp',id:'launch-'+Math.round(b.x)+'-'+Math.round(b.z),width:5,length:21,slope:.13,confidence:.84});
  }
  return out;
}
