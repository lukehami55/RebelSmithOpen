import {FINISHES,linear} from '../recreation/palette.js';
import {fixedOf} from '../../core/fixed.js';
import {hashPoint} from '../../core/rng.js';
import {contains,extent,overlaps} from '../../data/geography.js';
import {project} from '../../core/line.js';
import {grow,insideShape,rectFrame} from '../recreation/geometry.js';
import {runFence} from '../recreation/fence.js';
import {at,piece,ringOf,vehicleSlot} from './recipe.js';
import {specs,paints,liveries,workPaint} from './spec.js';

// Same gravel shader as the general ground kit, with a crushed stone swatch, warm as the stone is.
export const stationGravel='substation-gravel';
FINISHES[stationGravel]??={code:FINISHES.gravel.code,rgb:linear('#a39f96').map(v=>v*.62)};

export function planSlots(observations,height,origin=null) {
  return observations.flatMap(o=>{
    const seed=hashPoint(...fixedOf(o.x,o.z,origin),71),colour=o.colour==='black'?'dark':paints[o.colour]?o.colour:'grey';
    const key=o.kind==='trailer'?(o.form ?? (colour==='white' && seed%12===0?'reefer':'dryVan')):o.kind;
    if (height && Math.abs(height(...at(o.x,o.z,o.yaw,0,o.l*.32))-height(...at(o.x,o.z,o.yaw,0,-o.l*.32)))>o.l*.058) return [];
    return vehicleSlot(key,o.x,o.z,o.yaw,{l:key==='container'?(o.l<8?6.06:12.19):Math.max(specs[key].l*.76,Math.min(specs[key].l*1.08,o.l)),
      colour:key==='schoolBus'?'yellow':colour,variant:key==='schoolBus'?[liveries.black,liveries.black,liveries.navy,liveries.white][seed%4]:[liveries.black,liveries.navy,liveries.white,liveries.green][seed%4],door:paints[o.door]?o.door:seed%5?'grey':colour,doorStyle:seed%7===0?'roll':'swing',stack:o.stack,mounted:o.mounted,pitch:o.pitch,slot:true});
  });
}
export function substationParts(o,{bays,transformers}={}) {
  const f=o.frame,site=o.site,dir=o.incoming && f.local(...o.incoming)[0]<0?-1:1,yaw=Math.atan2(f.ux*dir,f.uz*dir);
  const units=o.units ?? [],parts=[],voltage=o.voltage,height=voltage>=220000?1.3:voltage<65000?.80:1;
  const pitch=voltage>=220000?24:voltage<65000?14:18;
  const count=bays ?? Math.max(1,Math.min(10,Math.floor((2*f.hu-8)/pitch)));
  const across=Math.max(1,Math.min(Math.floor(48/count),Math.floor((2*f.hv-2)/(pitch*.76))));
  const nt=Math.min(6,transformers ?? Math.max(2,Math.ceil(count*across/10)));
  const add=(key,u,v,opts={})=>{
    const p=piece(key,...f.at(u*dir,v*dir),yaw,{colour:'white',...opts});
    if (!ringOf(p).every(q=>insideShape(...q,site))) return;
    if (parts.some(q=>q.key==='transformer' && Math.hypot(q.x-p.x,q.z-p.z)<(p.key==='transformer'?8:6))) return;
    parts.push(p);return p;
  };
  for (const [x,z] of units) if (!parts.some(p=>Math.hypot(x-p.x,z-p.z)<3))
    parts.push(piece('transformer',x,z,yaw,{colour:'steel'}));
  const cells=[];
  for (let j=0;j<across;j++) for (let i=0;i<count;i++)
    cells.push({u:-f.hu+4+(i+.5)*(2*f.hu-8)/count,v:-f.hv+(j+.5)*2*f.hv/across,i,j});
  for (let k=0;k<nt && parts.length<nt;k++) {
    const c=cells[Math.floor((k+.5)*cells.length/nt)];
    add('transformer',c.u,c.v,{colour:'steel'});
  }
  for (const {u,v,i,j} of cells) {
    add('busBay',u-2.1,v,{l:Math.min(pitch-3,10),h:5.4*height});
    add('breaker',u+4.6,v,{h:3.2*height});
    if ((i+j)%2===0) add('switchBank',u+.3,v+2.8,{h:3.8*height});
  }
  for (let j=0;j<across;j++) {
    const v=-f.hv+(j+.5)*2*f.hv/across;
    const end=add('portal',f.hu-3,v,{h:8*height});
    if (end && o.incoming) {
      const [x,z]=o.incoming,dx=x-end.x,dz=z-end.z,l=Math.hypot(dx,dz);
      if (l>8 && l<185 && j===Math.floor(across/2)) parts.push(piece('dropLine',(x+end.x)/2,(z+end.z)/2,Math.atan2(dx,dz),
        {l,h:height*8,colour:'white',from:[end.x,end.z],to:[x,z],rim:height*7.15,attachment:o.attachment || 20,detail:true}));
    }
  }
  for (const u of [-1,1]) for (const v of [-1,1]) add('mast',u*(f.hu-4),v*(f.hv-4));
  if (f.hv>10 && f.hu>17) add('controlHouse',-f.hu+6,-f.hv+4,{colour:'white'});
  return parts;
}
export function worksiteParts(tile,o) {
  const anchors=o.piles.length?o.piles:o.equipment;
  const priority=p=>hashPoint(...fixedOf(p.x,p.z,tile.origin),37);
  return anchors.filter(p=>!anchors.some(q=>q!==p && Math.hypot(q.x-p.x,q.z-p.z)<43 &&
    (priority(q)<priority(p) || priority(q)===priority(p) && (q.x<p.x || q.x===p.x && q.z<p.z))))
    .flatMap(p=>handlingParts(tile,o,p));
}
function handlingParts(tile,o,p) {
  const out=[],seed=hashPoint(...fixedOf(p.x,p.z,tile.origin),37),site=o.site;
  const material=(site.name+' '+site.raw?.industrial).toLowerCase(),construction=site.kind==='construction';
  const equipment=o.equipment.filter(q=>Math.hypot(q.x-p.x,q.z-p.z)<36);
  const keys=equipment.length?[]:[['loader','excavator','dumpTruck'][seed%3]];
  if (!construction && o.piles.includes(p) && o.piles.some(q=>q!==p && Math.hypot(q.x-p.x,q.z-p.z)<65)) {
    // Discharge at the crest. Position the intake and wheeled carriage on the working floor.
    const l=Math.max(12,Math.min(38,p.w*.65+10)),h=p.h+1.2;
    for (let i=0;i<8;i++) {
      const yaw=p.yaw+i*Math.PI/4,[x,z]=at(p.x,p.z,yaw,0,-l*.48),foot=at(x,z,yaw,0,-l*.48);
      if (!insideShape(...foot,site) || Math.abs(tile.rawHeight(...foot)-p.y)>2.5) continue;
      out.push(piece('conveyor',x,z,yaw,{l,h,y:p.y,colour:'yellow'}));break;
    }
  }
  if (construction) {if (!equipment.some(v=>v.key==='siteTrailer')) keys.push('siteTrailer');keys.push('toilet');}
  else if (/material|aggregate|lumber|timber|pipe/.test(material)) keys.push(/lumber|timber/.test(material)?'lumber':/pipe/.test(material)?'pipes':'bin');
  for (const [i,key] of keys.entries()) {
    for (let k=0;k<8;k++) {
      const yaw=((k+i+seed%8)%8)*Math.PI/4,[x,z]=at(p.x,p.z,yaw,0,p.w/2+specs[key].l/2+3);
      const colours=workPaint[key] ?? ['grey'],q=piece(key,x,z,yaw,{colour:colours[seed%colours.length]});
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
  const parts=[],surfaces=[],fences=[],seen=new Set(),sites=new Set(),basins=new Map();
  for (const o of observations.sort((a,b)=>(b.frame?.hu*b.frame?.hv || 0)-(a.frame?.hu*a.frame?.hv || 0))) {
    if (o.key==='substation') {
      if (sites.has(o.site.id)) continue;sites.add(o.site.id);
      parts.push(...substationParts(o));
      surfaces.push({outer:o.site.outer,holes:o.site.holes ?? [],kind:'court',finish:stationGravel});
      const mapped=(tile.vectors.landmarks ?? []).filter(q=>q.kind==='fence' && q.points);
      // Inside the line where the yard meets pavement and its curb.
      const line=grow({outer:o.site.outer,holes:[]},-.7)[0]?.outer ?? o.site.outer;
      const fence=runFence({points:[...line,line[0]],style:'chain',height:2.48,gate:{at:.12,width:5.7},
        skip:(x,z)=>mapped.some(q=>overlaps(q.box ?? extent(q.points),[x,z,x,z],4) && project(q.points,x,z)?.distance<4)});
      if (fence) fences.push(fence);
    } else if (o.key==='worksite') parts.push(...worksiteParts(tile,o));
    else if (o.key==='buildingSite') {
      const f=o.frame,[x,z]=f.at(0,f.hv*.59);parts.push(piece('crane',x,z,Math.atan2(f.ux,f.uz),{colour:'yellow'}));
    } else {
      const id=[o.key,Math.round(o.x),Math.round(o.z)].join('/');
      if (seen.has(id)) continue;seen.add(id);
      const wet=['basinDeck','clarifier','aeration','digester'].includes(o.key),s=specs[o.key];
      let grade;
      if (o.basin) {
        const basin=o.basin;
        if (!basins.has(basin)) {
          const heights=basin.outer.map(q=>(tile.far ?? tile.rawHeight)(...q)).filter(Number.isFinite).sort((a,b)=>a-b);
          basins.set(basin,heights[heights.length>>1]);
          surfaces.push({outer:basin.outer,holes:basin.holes ?? [],kind:'court',finish:'concrete'});
        }
        grade=basins.get(basin);
      }
      parts.push(piece(o.key,o.x,o.z,o.yaw ?? 0,{w:o.w ?? s.w,l:o.l ?? s.l,h:o.h ?? s.h,colour:o.colour ?? (wet?'white':'green'),
        water:wet,...(Number.isFinite(grade)?{y:grade,basin:true}:{}),...(Number.isFinite(o.y)?{y:o.y,terrainPile:true}:{})}));
    }
  }
  if (basins.size) {
    // Transfer only recognised process-water polygons to this kit before the lake
    // planner carves its bed or schedules shore structures. Keep shared features immutable.
    const shapes=[...basins.keys()];
    const same=(a,b)=>a===b || a.outer.length===b.outer.length && a.box.every((v,i)=>Math.abs(v-b.box[i])<.18);
    tile.vectors={...tile.vectors,water:(tile.vectors.water ?? []).filter(q=>!shapes.some(b=>same(q,b)))};
    for (const [b,y] of basins) if (Number.isFinite(y)) (tile.kitPads??=[]).push({outline:b,plane:{x:b.box[0],z:b.box[1],y,sx:0,sz:0},ease:2});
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
    if (p.terrainPile) (tile.kitPads??=[]).push({outline:shape,plane:{x:p.x,z:p.z,y:p.y,sx:0,sz:0},ease:1.5});
    if (p.terrainPile || p.rail || p.station || p.water || p.slot || p.stored || p.key==='crane' || p.key==='rtg' || p.key==='conveyor') continue;
    if (overlaps(shape.box,tile.bounds,4)) (tile.kitPads??=[]).push({outline:shape,plane:{x:p.x,z:p.z,y:tile.rawHeight(p.x,p.z),sx:0,sz:0},ease:1.2});
  }
}
