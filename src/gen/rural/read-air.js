import {sitesOf} from '../../data/sites.js';
import {aircraft} from './read-aircraft.js';
export {aircraft};
import {area,at,axis,clamp,inside,rect,sampleLight,subset,touches} from './layout.js';

const number=v=>{const n=parseFloat(v);return n*(/ft|feet|'/.test(v)? .3048:1);};
// Read several cross sections away from paint. The grass shoulders must agree on both
// edges before they can resize a mapped centreline with no width tag.
export function airPavement(tile,a,b,fallback) {
  if (!tile.imagery) return {};
  const {imagery:im}=tile,light=sampleLight(im),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
  const cx=(tile.bounds[0]+tile.bounds[2])/2,cz=(tile.bounds[1]+tile.bounds[3])/2;
  const t=clamp(((cx-a[0])*dx+(cz-a[1])*dz)/len,0,len),widths=[],tones=[];
  for (const off of [-32,0,32]) {
    const dist=clamp(Math.round(t/32)*32+off,Math.min(6,len/2),Math.max(6,len-6)),base=at(...a,yaw,0,dist);
    const nd=u=>im.ndvi(...at(...base,yaw,u,0)),n=nd(0);
    if (n==null || n>.22) continue;
    for (const u of [-.27,-.16,.16,.27]) {const v=light(...at(...base,yaw,u*fallback,0));if (Number.isFinite(v)) tones.push(v);}
    const edge=sign=>{
      for (let u=3;u<Math.max(22,fallback);u+=1.5) if ([u,u+2,u+4].every(d=>nd(sign*d)>Math.max(.19,n+.13))) return u-.75;
      return null;
    };
    const left=edge(-1),right=edge(1);
    if (left && right && Math.min(left,right)>.58*Math.max(left,right)) widths.push(left+right);
  }
  tones.sort((a,b)=>a-b);widths.sort((a,b)=>a-b);
  return {width:widths.length>=2?Math.round(widths[Math.floor(widths.length/2)]):null,finish:tones.length>=5 && tones[Math.floor(tones.length/2)]>142?'concrete':null};
}
// Revisited airport tiles share immutable image blocks. Geometry and gate changes
// invalidate the observation even when the orthophoto stays the same.
const previousAir=new WeakMap();
export function readAir(tile) {
  const sites=sitesOf(tile,'air');
  if(!sites.length)return [];
  const owner=tile.imageryBlock,blocks=tile.imageBlocks;
  if(!owner||!blocks)return observeAir(tile,sites);
  let entries=previousAir.get(owner);
  if(!entries){entries=new Map();previousAir.set(owner,entries);}
  const key=tile.bounds.join(','),stamp=JSON.stringify([sites,
    (tile.vectors.sites??[]).filter(s=>s.cls==='airport_gate').map(s=>s.point),
    (tile.vectors.nearBuildings??[]).map(b=>[b.outer,b.holes])]);
  const old=entries.get(key);
  if(old?.stamp===stamp && old.blocks.length===blocks.length && blocks.every(b=>old.blocks.includes(b)))return old.observations;
  const observations=observeAir(tile,sites);
  entries.set(key,{blocks:[...blocks],stamp,observations});return observations;
}
function observeAir(tile,sites) {
  const out=[],padded=tile.padded ?? tile.bounds;
  for (const p of sites) {
    if (!touches(p.box,padded,40)) continue;
    const raw=p.raw ?? {},kind=raw.aeroway ?? p.cls;
    if (kind==='windsock') {if (p.point) out.push({kind,x:p.point[0],z:p.point[1],id:p.id});continue;}
    if (!['runway','taxiway','taxilane','apron','helipad','heliport'].includes(kind) || raw.location==='roof' || raw.ele && raw['building:levels'] || +raw.level>0) continue;
    let f=null,points=p.points;
    if (p.outer && kind==='apron') {
      const [w,n,e,s]=p.box;
      f={x:(w+e)/2,z:(n+s)/2,yaw:0,width:e-w,length:s-n};
    } else if (p.outer) f=axis(p);
    if (!points && !f && p.point && kind==='helipad') f={x:p.point[0],z:p.point[1],yaw:0,width:18,length:18};
    if (!points && !f) continue;
    if (!points) points=[at(f.x,f.z,f.yaw,0,-f.length/2),at(f.x,f.z,f.yaw,0,f.length/2)];
    const a=points[0],b=points.at(-1),length=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if (length<2) continue;
    const yaw=Math.atan2(b[0]-a[0],b[1]-a[1]),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
    if (kind==='helipad' && tile.vectors.nearBuildings?.some(q=>inside(q,x,z))) continue;
    const baseWidth=number(raw.width) || f?.width || (kind==='runway'?length>1950?45:length>950?30:20:kind==='taxilane'?7:13);
    const measured=(kind==='runway' || kind==='taxiway') && (!raw.surface || !raw.width && !f)?airPavement(tile,a,b,baseWidth):{};
    const width=clamp(number(raw.width) || f?.width || measured.width || baseWidth,2,kind==='apron'?1500:100);
    const finish=/grass|turf/.test(raw.surface ?? p.cls)?'fairway':/dirt|sand|earth/.test(raw.surface)?'infield-brown':/gravel/.test(raw.surface)?'gravel':/concrete/.test(raw.surface) || kind==='apron'?'concrete':raw.surface?'asphalt':measured.finish ?? 'asphalt';
    const shapes=p.outer?[area(p.outer,p.holes)]:[];
    if (!shapes.length) for (let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if (!touches([Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],padded,width)) continue;
      if (l>.25) shapes.push(area(rect((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(b[0]-a[0],b[1]-a[1]),width,l)));
    }
    const marking=raw.markings==='no' || ['fairway','gravel','infield-brown'].includes(finish)?'none':raw.approach==='precision' || length>1950?'precision':length>900?'non-precision':'visual';
    const obj={id:p.id,kind:kind==='heliport'?'helipad':kind,x,z,yaw,length,width,points,shapes,finish,marking,ref:raw.ref ?? '',lights:raw.lit!=='no',lightColor:raw['lighting:colour'],stopway:number(raw.stopway) || 0,threshold:number(raw.displaced_threshold) || 0,confidence:1};
    if (kind==='apron' && tile.imagery && p.outer) {
      const begin=performance.now();obj.planes=aircraft(tile,p);
      tile.ruralAircraftMs=(tile.ruralAircraftMs ?? 0)+performance.now()-begin;
    }
    out.push(obj);
  }
  // An area and its centreline sometimes describe the very same runway.
  const kept=[];
  for (const o of out) if (!kept.some(q=>q.kind===o.kind && Math.abs(q.length-o.length)<3 && (q.x-o.x)**2+(q.z-o.z)**2<2.25)) kept.push(o);
  return kept;
}
