import {sitesOf} from '../../data/sites.js';
import {overlaps} from '../../data/geography.js';
import {insideShape,rectFrame,areaOf} from '../recreation/geometry.js';
import {readStacks,sedimentFence} from './materials-yard.js';
import {photographedPiles,palePadPiles} from './photo-piles.js';
import {coveredTanks,workEquipment,readProcessRacks,processTanks} from './read-works.js';
import {blobs} from './blobs.js';
import {FINE_SPAN,decide,evidenceOf} from '../../world/feature-evidence.js';

const inBox=(b,x,z)=>x>=b[0] && z>=b[1] && x<=b[2] && z<=b[3];
const crop=(a,b)=>a.map((v,i)=>i<2?Math.max(v,b[i]):Math.min(v,b[i]));
const nearBox=(b,d)=>b.map((v,i)=>v+(i<2?-d:d));
const lum=c=>c?(c[0]+2*c[1]+c[2])*.25:0;
function basins(tile,site,box) {
  if (!tile.imagery) return [];
  const im=tile.imagery,shapes=blobs(im,box,2,3,(c,x,z)=>lum(c)<88 && Math.max(...c)-Math.min(...c)<62 &&
    (im.ndvi?.(x,z) ?? 0)<.19?1:0,{min:72,max:6500});
  return shapes.filter(p=>p.w>=6 && p.l>=8 && p.l<104 && p.fill>.52 && insideShape(p.x,p.z,site)).map(p=>{
    const round=p.l/p.w<1.26 && p.fill<.90;
    return {...p,key:round?'clarifier':'aeration',confidence:round?.86:.79};
  }).filter(p=>p.key==='clarifier' || p.l/p.w>1.45 && p.fill>.76);
}
function surveyedPiles(tile,site,box) {
  const im=tile.imagery,ground=tile.rawHeight;
  if (!im || !ground) return [];
  const out=[];
  // The high point must fall in every direction, ruling out quarry benches and cut faces.
  for (let z=Math.ceil(box[1]/5)*5;z<=box[3];z+=5) for (let x=Math.ceil(box[0]/5)*5;x<=box[2];x+=5) {
    const y=ground(x,z),a=ground(x-5,z),b=ground(x+5,z),c0=ground(x,z-5),d=ground(x,z+5);
    if (Math.max(a,b,c0,d)>y+.08 || Math.min(a,b,c0,d)>y-.22) continue;
    if (!insideShape(x,z,site) || (im.ndvi?.(x,z) ?? 0)>.21) continue;
    const c=im.color(x,z);
    if (!c || Math.max(...c)-Math.min(...c)>76 || lum(c)<35) continue;
    // A tree-covered berm can have the same elevation profile as a stockpile.
    // Blue-green canopy against the pale pit floor remains visible in RGB
    // when the near-infrared mosaic is missing or has a different survey date.
    let leafy=0;
    for (const [u,v] of [[0,0],[-4,0],[4,0],[0,-4],[0,4]]) {
      const rgb=im.color(x+u,z+v);
      if (rgb && rgb[1]>rgb[0]+7 && rgb[2]>rgb[0]+6 && rgb[1]>rgb[2]*.93) leafy++;
    }
    if (leafy>=3) continue;
    let best;
    for (const r of [6,10,16,22]) {
      const drops=Array.from({length:8},(_,i)=>y-ground(x+r*Math.cos(i*Math.PI/4),z+r*Math.sin(i*Math.PI/4)));
      if (drops.some(v=>!Number.isFinite(v)) || Math.max(...drops)<1.9) continue;
      const sorted=drops.toSorted((a,b)=>a-b),h=sorted[4];
      if (sorted[1]<r*.13 || h<1.9 || h>r*.88 || sorted[7]>h*2.25) continue;
      const weak=drops.indexOf(Math.min(...drops)),linear=sorted[0]<h*.47 && drops[(weak+4)%8]<h*.72;
      const width=Math.min(2*r,Math.max(2*h/.72,1.45*r));
      best={key:linear?'windrow':'pile',x,z,l:width*(linear?1.65:1),w:width,h:width*.5*Math.tan(36*Math.PI/180),y:y-h,yaw:Math.PI/2-weak*Math.PI/4,
        colour:lum(c)>209?'salt':lum(c)<61?'coal':c[0]>c[2]*1.24?lum(c)>145?'sand':lum(c)>85?'soil':'mulch':'gravel',confidence:.89};
    }
    if (best) out.push(best);
  }
  return out.sort((a,b)=>b.h-a.h || a.x-b.x || a.z-b.z).filter((p,i,a)=>!a.slice(0,i).some(o=>Math.hypot(p.x-o.x,p.z-o.z)<(p.w+o.w)*.37));
}
export function readSites(tile) {
  const obs=[],view=nearBox(tile.bounds,48),handled=new Set();
  const sites=sitesOf(tile,'substation','wastewater','quarry','construction','industrial');
  const stations=sites.filter(q=>q.kind==='substation' && q.outer);
  const mapped=sites.filter(q=>q.point && /transformer/.test(q.raw?.power ?? q.cls));
  for (const q of sites) {
    if (!overlaps(q.box,view,1)) continue;
    const raw=q.raw ?? {},cls=q.cls,area=q.outer?areaOf(q):0;
    if (q.kind==='substation' && q.point) {
      if (/transformer|switchgear/.test(cls+' '+raw.power) && !/pole|tower/.test(raw.location ?? '') &&
        !stations.some(s=>insideShape(...q.point,s))) obs.push({key:'padGear',x:q.point[0],z:q.point[1],yaw:0,confidence:1});
      continue;
    }
    if (!q.outer || area<60) continue;
    const box=crop(view,q.box),signature=[q.kind,...box.map(v=>Math.round(v/2))].join('/');
    if (handled.has(signature)) continue;
    handled.add(signature);
    if (q.kind==='substation') {
      const f=rectFrame(q.outer);
      if (f.hv<4 || area>150000) continue;
      // Lines are followed only to a yard small enough that every tile it touches knows the same towers round it.
      const towers=f.hu>64?[]:(tile.vectors.pylons ?? []).filter(t=>Math.hypot(t.point[0]-f.x,t.point[1]-f.z)<110)
        .sort((a,b)=>Math.hypot(a.point[0]-f.x,a.point[1]-f.z)-Math.hypot(b.point[0]-f.x,b.point[1]-f.z));
      const incoming=towers.find(t=>!insideShape(...t.point,q));
      obs.push({key:'substation',site:q,frame:f,voltage:parseInt(raw.voltage) || towers[0]?.voltage || 69000,
        incoming:incoming?.point,attachment:(incoming?.height || 23)*.86,
        units:mapped.filter(m=>insideShape(...m.point,q)).map(m=>m.point),confidence:1});
    } else if (q.kind==='wastewater') {
      if (raw.man_made==='clarifier' || raw.man_made==='oxidation_ditch') {
        const f=rectFrame(q.outer),round=raw.man_made==='clarifier';
        if (round && (f.hu/f.hv>1.32 || f.hv<4)) continue;
        const n=round?1:Math.max(1,Math.ceil(f.hu*2/140));
        for (let i=0;i<n;i++) {
          const [x,z]=f.at(((i+.5)/n*2-1)*f.hu,0);
          obs.push({key:round?'clarifier':'aeration',x,z,w:f.hv*2,l:f.hu*2/n,yaw:Math.atan2(f.ux,f.uz),basin:q,confidence:1});
        }
        continue;
      }
      if (sites.some(b=>b!==q && b.kind==='wastewater' && /clarifier|oxidation_ditch/.test(b.raw?.man_made ?? '') && overlaps(b.box,box))) continue;
      const mapped=processTanks(tile,q);
      obs.push(...mapped,...basins(tile,q,box).filter(b=>!mapped.some(m=>Math.hypot(b.x-m.x,b.z-m.z)<m.w*.55)),
        ...coveredTanks(tile,q,box),...readProcessRacks(tile,q,box));
      if (/digester/.test(raw.man_made ?? '')) {const f=rectFrame(q.outer);obs.push({key:'digester',x:f.x,z:f.z,w:f.hv*2,l:f.hu*2,confidence:1});}
    } else if (q.kind==='industrial' && /refinery|gasworks|chemical plant|petrochemical/.test((q.name+' '+raw.industrial).toLowerCase())) {
      obs.push(...readProcessRacks(tile,q,box));
    } else if (q.kind==='quarry' || q.kind==='construction' && !/brownfield|greenfield/.test(cls) ||
      /aggregate|lumber|timber|building.material|pipe yard|stockpile/.test((q.name+' '+raw.industrial).toLowerCase())) {
      const piles=surveyedPiles(tile,q,box);
      const photo=[...(piles.length?[]:photographedPiles(tile,q,box)),...palePadPiles(tile,q,box)];
      piles.push(...photo.filter(b=>!piles.some(a=>Math.hypot(a.x-b.x,a.z-b.z)<(a.w+b.w)*.45)));
      const equipment=workEquipment(tile,q,box);
      obs.push(...equipment,...readStacks(tile,q,box));
      if (q.kind==='construction') obs.push(...sedimentFence(tile,q));
      obs.push(...piles);if (piles.length || equipment.length && q.kind==='construction') obs.push({key:'worksite',site:q,piles,equipment,confidence:.86});
      if (q.kind==='construction' && area>3000 && equipment.length && /apartments|commercial|office|hotel|residential|building/.test(raw.construction ?? raw.building ?? ''))
        obs.push({key:'buildingSite',site:q,frame:rectFrame(q.outer),confidence:.89});
    }
  }
  // A treatment works may lack a land-use polygon. Its mapped parallel rectangular reservoirs
  // and repeated lanes of dark water and light dividers provide independent evidence.
  // Whole: from the water far past the tile, and from the photograph (or, of a long basin, the mosaic) over all of it.
  const ev=evidenceOf(tile),around=ev.around?.water ?? tile.vectors.water ?? [];
  const tanks=around.filter(p=>(p.kind ?? p.cls)==='reservoir' && overlaps(p.box,view,500) && p.outer.length<=32)
    .map(site=>({site,f:rectFrame(site.outer)})).filter(({site,f})=>f.hu>25 && f.hv>8 && areaOf(site)>3.66*f.hu*f.hv);
  for (const {site,f} of tanks) {
    if (!tile.imagery || !overlaps(site.box,view) || tanks.filter(o=>o.site!==site && Math.abs(o.f.ux*f.ux+o.f.uz*f.uz)>.99 &&
      Math.abs(o.f.hu-f.hu)<f.hu*.23 && Math.hypot(o.f.x-f.x,o.f.z-f.z)<f.hv*6+100).length<2) continue;
    const yaw=Math.atan2(f.ux,f.uz),n=Math.ceil(2*f.hu/40),l=2*f.hu/n,fine=Math.max(site.box[2]-site.box[0],site.box[3]-site.box[1])<=FINE_SPAN;
    const colour=(x,z)=>fine?tile.imagery.color(x,z):ev.coarseColor(x,z),read=[];
    for (let i=0;i<n;i++) {
      const u=-f.hu+l*(i+.5),point=f.at(u,0);
      let start=null,lanes=[];
      for (let v=-f.hv;v<=f.hv;v+=1.25) {
        const cs=[-.42,-.21,0,.21,.42].map(a=>colour(...f.at(u+a*l,v)));
        if (cs.filter(c=>c && lum(c)<121).length>=3) {start??=v;continue;}
        if (start!=null && v-start>=4.8 && v-start<=27) lanes.push([start,v]);
        start=null;
      }
      if (start!=null && f.hv-start>=4.8 && f.hv-start<=27) lanes.push([start,f.hv]);
      read.push({u,lanes});
    }
    const found=read.filter(q=>q.lanes.length>1);
    decide(tile,'basin',site.box.map(Math.round).join(),found.map(q=>q.lanes.length).join());
    if (found.length<read.length*.6) continue;
    for (const {u,lanes} of found) {
      // The cut between adjacent channels is a service deck, including where a broad
      // reservoir polygon in the map has grouped their dividing walls into the water.

      // The concrete service apron is the ground surface between channels.
      for (const [a,b] of lanes) {const [x,z]=f.at(u,(a+b)/2);obs.push({key:'aeration',x,z,yaw,w:b-a,l,basin:site,confidence:.88});}
    }
  }
  return obs;
}
