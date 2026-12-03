import {hashPoint} from '../../core/rng.js';
import {contains,extent,overlaps} from '../../data/geography.js';
import {insideShape,rectFrame} from '../recreation/geometry.js';
import {runFence} from '../recreation/fence.js';
import {at,piece,ringOf,vehicleSlot} from './recipe.js';
import {specs,paints} from './spec.js';

export function planSlots(observations,height) {
  return observations.flatMap(o=>{
    const seed=hashPoint(o.x,o.z,71),colour=o.colour==='black'?'dark':paints[o.colour]?o.colour:'grey';
    const key=o.kind==='trailer'?(o.form ?? (colour==='white' && seed%12===0?'reefer':'dryVan')):o.kind;
    if (height && Math.abs(height(...at(o.x,o.z,o.yaw,0,o.l*.32))-height(...at(o.x,o.z,o.yaw,0,-o.l*.32)))>o.l*.058) return [];
    return vehicleSlot(key,o.x,o.z,o.yaw,{l:key==='container'?(o.l<8?6.06:12.19):Math.max(specs[key].l*.76,Math.min(specs[key].l*1.08,o.l)),
      colour:key==='schoolBus'?'yellow':colour,variant:seed%8,door:paints[o.door]?o.door:seed%5?'grey':colour,stack:o.stack,pitch:o.pitch,slot:true});
  });
}
export function substationParts(o,{bays,transformers}={}) {
  const f=o.frame,site=o.site,dir=o.incoming && f.local(...o.incoming)[0]<0?-1:1,yaw=Math.atan2(f.ux*dir,f.uz*dir);
  const units=o.units ?? [];
  const parts=units.map(([x,z])=>piece('transformer',x,z,yaw,{colour:'steel'})),voltage=o.voltage,height=voltage>=220000?1.30:voltage<65000?.80:1;
  const count=bays ?? Math.max(1,Math.min(10,Math.floor((2*f.hu-12)/15)));
  const across=Math.max(1,Math.min(4,Math.floor((2*f.hv-4)/14))),capacity=Math.max(1,count*across);
  const nt=Math.min(capacity,transformers ?? Math.max(1,Math.min(4,Math.round(capacity/5))));
  const add=(k,u,v,opts={})=>{
    const p=piece(k,...f.at(u*dir,v*dir),yaw,opts);
    if (ringOf(p).every(q=>insideShape(...q,site)) && !units.some(([x,z])=>Math.hypot(x-p.x,z-p.z)<(p.l+6)/2)) parts.push(p);
  };
  for (let j=0;j<across;j++) for (let i=0;i<count;i++) {
    const slot=i*across+j,u=-f.hu+5+(i+.5)*(2*f.hu-10)/count,v=-f.hv+(j+.5)*2*f.hv/across;
    const k=!units.length && slot<nt?'transformer':(i+j)%3===0?'breaker':'busBay';
    add(k,u,v,{h:specs[k].h*(k==='transformer'?1:height),colour:k==='transformer'?'steel':'grey'});
  }
  for (let j=0;j<across;j++) add('portal',f.hu-2,-f.hv+(j+.5)*2*f.hv/across,{h:8*height,colour:'grey'});
  if (f.hv>12 && f.hu>19) add('controlHouse',-f.hu+7,-f.hv+3.4,{colour:'tan'});
  return parts;
}
export function worksiteParts(tile,o) {
  const anchors=o.piles.length?o.piles:o.equipment;
  const priority=p=>hashPoint(p.x,p.z,37);
  return anchors.filter(p=>!anchors.some(q=>q!==p && Math.hypot(q.x-p.x,q.z-p.z)<43 &&
    (priority(q)<priority(p) || priority(q)===priority(p) && (q.x<p.x || q.x===p.x && q.z<p.z))))
    .flatMap(p=>handlingParts(tile,o,p));
}
function handlingParts(tile,o,p) {
  const out=[],seed=hashPoint(p.x,p.z,37),site=o.site;
  const material=(site.name+' '+site.raw?.industrial).toLowerCase(),construction=site.kind==='construction';
  const equipment=o.equipment.filter(q=>Math.hypot(q.x-p.x,q.z-p.z)<36);
  const keys=equipment.length?[]:[['loader','excavator','dumpTruck'][seed%3]];
  if (o.piles.filter(q=>Math.hypot(q.x-p.x,q.z-p.z)<36).length>2) keys.push('conveyor');
  if (construction) {if (!equipment.some(v=>v.key==='siteTrailer')) keys.push('siteTrailer');keys.push('toilet');}
  else if (/material|aggregate|lumber|timber|pipe/.test(material)) keys.push(/lumber|timber/.test(material)?'lumber':/pipe/.test(material)?'pipes':'bin');
  for (const [i,key] of keys.entries()) {
    for (let k=0;k<8;k++) {
      const yaw=((k+i+seed%8)%8)*Math.PI/4,[x,z]=at(p.x,p.z,yaw,0,p.w/2+specs[key].l/2+3);
      const q=piece(key,x,z,yaw,{colour:/loader|excavator/.test(key)?'yellow':key==='toilet'?'blue':'grey'});
      const corners=ringOf(q);
      if (!corners.every(a=>insideShape(...a,site)) || (tile.imagery?.ndvi?.(x,z) ?? 0)>.22 ||
        Math.max(...corners.map(a=>Math.abs(tile.rawHeight(...a)-tile.rawHeight(x,z))))>.8 ||
        o.piles.some(b=>Math.hypot(x-b.x,z-b.z)<b.w/2+q.w/2) ||
        equipment.some(b=>Math.hypot(x-b.x,z-b.z)<(b.l+q.l)*.51) ||
        out.some(b=>Math.hypot(x-b.x,z-b.z)<(b.l+q.l)*.5)) continue;
      out.push(q);break;
    }
  }
  return out;
}
export function sitePlan(tile,observations) {
  const parts=[],surfaces=[],fences=[],seen=new Set(),sites=new Set();
  for (const o of observations.sort((a,b)=>(b.frame?.hu*b.frame?.hv || 0)-(a.frame?.hu*a.frame?.hv || 0))) {
    if (o.key==='substation') {
      if (sites.has(o.site.id)) continue;sites.add(o.site.id);
      parts.push(...substationParts(o));
      surfaces.push({outer:o.site.outer,holes:o.site.holes ?? [],kind:'court',finish:'gravel'});
      const mapped=(tile.vectors.landmarks ?? []).filter(q=>q.kind==='fence' && q.points);
      const fence=runFence({points:[...o.site.outer,o.site.outer[0]],style:'chain',height:2.48,gate:{at:.12,width:5.7},
        skip:(x,z)=>mapped.some(q=>q.box && contains(q.box,x,z) && q.points.some(p=>Math.hypot(x-p[0],z-p[1])<4))});
      if (fence) fences.push(fence);
    } else if (o.key==='worksite') parts.push(...worksiteParts(tile,o));
    else if (o.key==='buildingSite') {
      const f=o.frame,[x,z]=f.at(0,f.hv*.59);parts.push(piece('crane',x,z,Math.atan2(f.ux,f.uz),{colour:'yellow'}));
    } else {
      const id=[o.key,Math.round(o.x),Math.round(o.z)].join('/');
      if (seen.has(id)) continue;seen.add(id);
      const wet=['basinDeck','clarifier','aeration','digester'].includes(o.key),s=specs[o.key];
      parts.push(piece(o.key,o.x,o.z,o.yaw ?? 0,{w:o.w ?? s.w,l:o.l ?? s.l,h:o.h ?? s.h,colour:o.colour ?? (wet?'white':'green'),
        water:wet,...(Number.isFinite(o.y)?{y:o.y,terrainPile:true}:{})}));
    }
  }
  return {parts,surfaces,fences};
}
export function reserve(tile,plan) {
  const b=tile.bounds.map((v,i)=>v+(i<2?-18:18));
  for (const g of plan.surfaces) {
    (tile.kitRegions??=[]).push(g);(tile.kitOutlines??=[]).push({...g,box:extent(g.outer)});
  }
  for (const p of plan.parts) {
    if (p.detail || !contains(b,p.x,p.z)) continue;
    const outer=ringOf(p),shape={outer,holes:[],box:extent(outer)};
    (tile.kitOutlines??=[]).push(shape);
    if (p.slot || p.terrainPile || ['siteTrailer','excavator','loader','dumpTruck'].includes(p.key)) (tile.industryStands??=[]).push({...shape,x:p.x,z:p.z});
    if (p.terrainPile || p.rail || p.station || p.water || p.slot || p.key==='crane') continue;
    if (overlaps(shape.box,tile.bounds,4)) (tile.kitPads??=[]).push({outline:shape,plane:{x:p.x,z:p.z,y:tile.rawHeight(p.x,p.z),sx:0,sz:0},ease:1.2});
  }
}
