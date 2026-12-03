import {insideShape,rectFrame,ringDistance} from '../recreation/geometry.js';
import {blobs} from './blobs.js';
const grey=c=>Math.max(...c)-Math.min(...c);
const lum=c=>(c[0]+2*c[1]+c[2])*.25;

// Vessels with pale covers are distinguished from flat rooftops by a circular outline and
// darker ground immediately beyond their rim. Steel or concrete colour alone is insufficient.
export function coveredTanks(tile,site,box) {
  const im=tile.imagery;if (!im) return [];
  return blobs(im,box,1.8,3,c=>lum(c)>141 && grey(c)<43?1:0,{min:72,max:2100})
    .filter(p=>p.w>9 && p.w<48 && p.l/p.w<1.16 && p.fill>.62 && p.fill<.89 && insideShape(p.x,p.z,site))
    .filter(p=>{
      let rim=0;
      for (let i=0;i<12;i++) {
        const a=i*Math.PI/6,d=p.w*.51,inner=im.color(p.x+Math.cos(a)*d*.73,p.z+Math.sin(a)*d*.73),
          outer=im.color(p.x+Math.cos(a)*(d+2.3),p.z+Math.sin(a)*(d+2.3));
        if (inner && outer && lum(inner)>lum(outer)+23) rim++;
      }
      return rim>=8;
    }).map(p=>({...p,key:'digester',h:Math.min(9,p.w*.24),colour:'concrete',confidence:.87}));
}
export function workEquipment(tile,site,box) {
  const im=tile.imagery;if (!im) return [];
  const construction=site.kind==='construction',parts=[];
  const objects=blobs(im,box,1.25,3,c=>c[0]>131 && c[1]>.55*c[0] && c[1]<.96*c[0] && c[2]<c[1]*.64?1:
    construction && Math.min(...c)>170 && grey(c)<38?2:0,{min:7,max:73});
  for (const p of objects) {
    if (!insideShape(p.x,p.z,site) || (im.ndvi?.(p.x,p.z) ?? 0)>.21 || p.fill<.51 ||
      (tile.vectors.nearBuildings ?? []).some(q=>insideShape(p.x,p.z,q)) || ringDistance(p.x,p.z,site.outer)<2) continue;
    const key=p.type===2 && p.l>7.7 && p.l<14 && p.w>2.4 && p.w<4 && p.fill>.76?'siteTrailer':
      p.type===1 && p.w>=1.7 && p.w<4 && p.l>=4.2 && p.l<9.5?(p.l/p.w>2.35?'excavator':'loader'):null;
    if (key) parts.push({...p,key,colour:p.type===2?'white':'yellow',confidence:.83});
  }
  return parts;
}
export function readProcessRacks(tile,site,box) {
  const out=[];
  // Power and fluid pipes often approach works together. Only mapped above-ground pipeline spans qualify.
  for (const p of tile.vectors.landmarks ?? []) {
    if (!p.points || !/pipe/.test(p.kind) || /under|buried/.test(p.raw?.location ?? p.tags?.location ?? '')) continue;
    if (!/over|above|rack|bridge/.test([p.kind,p.raw?.location,p.tags?.location,p.raw?.bridge].join(' '))) continue;
    for (let i=1;i<p.points.length;i++) {
      const a=p.points[i-1],b=p.points[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),n=Math.ceil(l/16);
      if (l<3) continue;
      for (let j=0;j<n;j++) {
        const x=a[0]+dx*(j+.5)/n,z=a[1]+dz*(j+.5)/n;
        if (insideShape(x,z,site)) out.push({key:'pipeRack',x,z,l:l/n,yaw:Math.atan2(dx,dz),confidence:.99});
      }
    }
  }
  if (out.length || !tile.imagery || !box) return out;
  const im=tile.imagery;
  const lines=blobs(im,box,1,3,c=>Math.min(...c)>151 && grey(c)<37?1:0,{min:10,max:92})
    .filter(p=>p.w<=1.95 && p.l>=12 && p.l<53 && p.fill>.63 && insideShape(p.x,p.z,site) &&
      !(tile.vectors.water ?? []).some(q=>insideShape(p.x,p.z,q)) && !(tile.vectors.nearBuildings ?? []).some(q=>insideShape(p.x,p.z,q)));
  const used=new Set();
  for (const p of lines) {
    if (used.has(p)) continue;
    const group=lines.filter(q=>!used.has(q) && Math.abs(p.dx*q.dx+p.dz*q.dz)>.99 && Math.abs(p.l-q.l)<5 &&
      Math.abs((q.x-p.x)*p.dx+(q.z-p.z)*p.dz)<2.1 && Math.abs((q.z-p.z)*p.dx-(q.x-p.x)*p.dz)<4.8);
    if (group.length<3) continue;
    const x=group.reduce((s,q)=>s+q.x,0)/group.length,z=group.reduce((s,q)=>s+q.z,0)/group.length;
    if (![-1,1].some(s=>[-.28,0,.28].every(u=>{
      const c=im.color(x+p.dx*p.l*u-p.dz*s*3.8,z+p.dz*p.l*u+p.dx*s*3.8);return c && lum(c)<89;
    }))) continue;
    group.forEach(q=>used.add(q));
    out.push({key:'pipeRack',x,z,l:p.l,yaw:p.yaw,confidence:.82});
  }
  return out;
}
export function processTanks(tile,site) {
  const out=[];
  for (const q of tile.vectors.water ?? []) {
    if (!q.outer?.length || !/basin|reservoir|pond/.test(q.kind)) continue;
    const f=rectFrame(q.outer);
    if (!insideShape(f.x,f.z,site) || f.hv<4 || f.hu>50) continue;
    const c=tile.imagery?.color(f.x,f.z);
    if (!c || lum(c)>125 || (tile.imagery.ndvi?.(f.x,f.z) ?? 0)>.18) continue;
    const round=f.hu/f.hv<1.18 && q.outer.length>11;
    if (round || f.hu/f.hv>1.7) out.push({key:round?'clarifier':'aeration',basin:q,x:f.x,z:f.z,l:2*f.hu,w:2*f.hv,yaw:Math.atan2(f.ux,f.uz),confidence:.96});
  }
  return out;
}
