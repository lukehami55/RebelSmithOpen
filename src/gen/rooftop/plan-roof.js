import {equipment,cabinets,lights,serviceTint} from './equipment.js';
import {flushRows} from './flush.js';
import {decksOf,level,onDeck} from './decks.js';
import {clamp,overlapsRect,fits,rectangle,photographed,bounds} from './geometry.js';
import {TABLES,piece,mounted} from './recipe.js';
import {plantBank} from './plant.js';
import {frame} from '../buildings/poly.js';

function panels(q,d,limit,used) {
  if (d.slope) return flushRows(q,d,used,limit);
  const angle=d.slope?d.angle:q.angle+(Math.cos(q.angle)<0?Math.PI:0),c=Math.cos(angle),s=Math.sin(angle);
  const ru=Math.abs(Math.cos(angle-q.angle)),swap=ru<.7,W=swap?q.d:q.w,D=swap?q.w:q.d;
  const tilt=d.slope?Math.atan(d.slope)*180/Math.PI:12,co=Math.cos(tilt*Math.PI/180);
  const patch=rectangle(q.x,q.z,q.w,q.d,q.angle),result=[],laid=[];
  const landscape=W>=7 && D<3.4;
  for (const [rows,cols] of TABLES.slice().reverse()) {
    const w=cols*(landscape?1.76:1.08),depth=rows*(landscape?1.08:1.76)*co;
    if (W<w*.88 || D<depth*.88) continue;
    const ww=Math.min(w,W),dd=Math.min(depth,D),gap=d.slope?.10:.65;
    const nx=Math.max(1,Math.floor((W+.13)/(ww+.12))),nz=Math.max(1,Math.floor((D+gap)/(dd+gap)));
    for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
      if (result.length+(d.slope?1:3)>limit) return result;
      const u=(i-(nx-1)/2)*(ww+.12),v=(j-(nz-1)/2)*(dd+gap);
      // Try the centre, then the available slack at either edge of the photo patch.
      const du=Math.max(0,(W-nx*ww-(nx-1)*.12)/2),dv=Math.max(0,(D-nz*dd-(nz-1)*gap)/2);
      for (const [a,b] of [[0,0],[-du,-dv],[du,dv],[du,-dv],[-du,dv]]) {
        const x=q.x+c*(u+a)-s*(v+b),z=q.z+s*(u+a)+c*(v+b),p={x,z,w:ww,d:dd,angle};
        if (used.some(k=>overlapsRect(p,k,.04)) || laid.some(k=>overlapsRect(p,k,.04)) || !onDeck(p,d,d.slope?.52:.85)) continue;
        if (ru>.01 && ru<.99 && !fits(x,z,ww,dd,angle,patch,[],0)) continue;
        const rise=dd*Math.tan(tilt*Math.PI/180),height=d.slope?.09:rise/2+.23;
        result.push(...mounted(x,z,{...p,cols,rows,tilt,blue:q.blue,height,mount:d.slope?'flush':'rack',frame:q.blue?'silver':'black',y:level(d,x,z)}));
        laid.push(p);break;
      }
    }
    if (result.length) break;
  }
  return result;
}

// A large roof can have hundreds of pieces. Only rectangles sharing a bin
// can obstruct one another. The small padding includes installation clearance.
function occupancy() {
  const bins=new Map();
  const cells=(q,visit)=>{
    const r=(Math.abs(q.w)+Math.abs(q.d))/2+.5;
    for (let j=Math.floor((q.z-r)/16);j<=Math.floor((q.z+r)/16);j++)
      for (let i=Math.floor((q.x-r)/16);i<=Math.floor((q.x+r)/16);i++) visit(i+','+j);
  };
  return {
    add(q) {cells(q,k=>{if (!bins.has(k)) bins.set(k,[]);bins.get(k).push(q);});},
    near(q) {const list=new Set();cells(q,k=>{for (const p of bins.get(k) ?? []) list.add(p);});return [...list];}
  };
}

// Only trim the photograph's fringe. Never translate water across a
// setback, bridge a void, or put a pool on an enclosed mechanical core.
export function poolFit(q,decks) {
  const c=Math.cos(q.angle),s=Math.sin(q.angle),step=Math.min(1,q.pixel ?? 0);
  let best=null;
  for (const d of decks) {
    if (d.slope || d.plantRoom || !onDeck({...q,w:.1,d:.1},d)) continue;
    if (onDeck(q,d)) return {q,d};
    if (!step) continue;
    for (const a of [-2,-1.5,-1,-.5,0,.5,1,1.5,2]) for (const b of [-1,-.5,0,.5,1]) {
      const w=q.w-Math.abs(a)*step,h=q.d-Math.abs(b)*step;
      if (w*h<Math.max(12,q.w*q.d*.68) || h<2.25 || best && best.q.w*best.q.d>=w*h) continue;
      const t={...q,x:q.x+(a*c-b*s)*step/2,z:q.z+(a*s+b*c)*step/2,w,d:h};
      if (onDeck(t,d)) best={q:t,d};
    }
  }
  return best;
}

export function roofPieces(tile,p,decks=null) {
  const observations=p.roofObjects ?? [];
  const tower=p.parts?.style==='tower' && p.parts.top>=65;
  if (!observations.length && !tower) return [];
  decks ??=decksOf(p,tile);
  const out=[],used=occupancy(),units=[];
  for (const d of decks) d.box ??=bounds(d.outer);
  const nearby=(q,d,r)=>q.x+r>d.box[0] && q.z+r>d.box[1] && q.x-r<d.box[2] && q.z-r<d.box[3];
  const limit=Math.max(185,Math.ceil(p.b.area/32));
  const rank={helipad:0,pool:1,solar:2,hvac:3,stack:3,skylight:4,green:5,terrace:6};
  const pools=new Set();
  for (let q of observations.slice().sort((a,b)=>rank[a.type]-rank[b.type])) {
    if (out.length>=limit) break;
    if (q.shape && q.type==='green' || !q.mapped && tile.imagery && !photographed(tile.imagery,q)) continue;
    if (q.block) {
      const d=decks.find(d=>!d.slope && nearby(q,d,0) && onDeck(q,d,.65));
      if (d && out.length+3<=limit) {
        const parts=mounted(q.x,q.z,{...q,rows:2,tilt:7,height:.48,mount:'rack',y:d.y});
        used.add(parts[0]);out.push(...parts);
      }
      continue;
    }
    if (q.type==='solar') {
      const radius=Math.hypot(q.w,q.d)/2;
      for (const d of decks) if (nearby(q,d,radius)) {
        for (const part of panels(q,d,limit-out.length,used.near(q))) {
          if (part.table) used.add(part);out.push(part);
        }
      }
      continue;
    }
    const pool=q.type==='pool'?poolFit(q,decks):null;
    if (q.type==='pool' && !pool) continue;
    if (pool) q=pool.q;
    const d=pool?.d ?? decks.find(d=>!d.slope && nearby(q,d,0) && onDeck(q,d));
    if (!d || used.near(q).some(k=>overlapsRect(q,k))) continue;
    if (pool) pools.add(d);
    if (q.type==='terrace' && observations.some(t=>t.type==='pool') && !pools.has(d)) continue;
    const y=level(d,q.x,q.z),wide=Math.max(q.w,q.d),size=q.w*q.d;
    let name,h,variant=11;
    switch(q.type) {
      case 'hvac': name=size>18 && (p.b.kind==='hospital' || p.f.zone?.medical || p.kind==='tower' && q.bump>1)?'coolingCell':'hvac';h=q.bump || clamp(wide*.36,.74,2.5);break;
      case 'stack':name='stack';h=q.bump || 1.2;break;
      case 'skylight':name=wide>3?'ridgeLight':q.bright && size<3.8?'dome':'flatLight';h=name==='ridgeLight'?.56:name==='dome'?.4:.24;break;
      case 'pool':name='pool';h=.32;break;
      case 'green':name='planting';h=.25;break;
      case 'terrace':name='terrace';h=1.25;break;
      case 'helipad':name='helipad';h=.12;break;
      default:continue;
    }
    const seed=Math.abs(Math.round(q.x*3+q.z*5)+p.seed);
    const parts=cabinets.includes(name) || lights.includes(name) || name==='stack'
      ?equipment(name,q.x,q.z,q.w,h,q.d,q.angle,{y,curb:q.bump>.85?.28:.08,
        fans:size>10?2:1,housing:q.bright || seed%4===0?'cream':'galvanized',age:'clean',hood:seed%2?'cap':'gooseneck',lens:q.pearl?'smoke':'clear'})
      :[piece(name,q.x,q.z,q.w,h,q.d,q.angle,{y,variant})];
    if (out.length+parts.length>limit) continue;
    used.add(parts[0]);out.push(...parts);if (q.type==='hvac') units.push({q:parts[0],d});
  }
  // On tall, stepped towers a single photographed cabinet used to suppress
  // the whole mechanical floor. Fill the remaining clear space in paired
  // banks, checking the exact cap after clipping upper rooms and setbacks.
  if (tower && decks.length && !observations.some(q=>['pool','green','helipad','solar'].includes(q.type))) {
    const axes=frame(p.reg.cx,p.reg.cz,p.parts.angle),top=Math.max(...decks.map(d=>d.y));
    let left=10;
    for (const d of decks.slice().sort((a,b)=>b.y-a.y)) {
      if (d.slope || d.y<top-22 || left<2 || d.plantRoom) continue;
      const reserved=out.filter(q=>Math.abs(q.y-d.y)<2);
      const bank=plantBank(d,axes,p.seed,left,reserved,true);
      if (bank.length<2) continue;
      for (const q of bank) {
        if (out.length+2>limit || tile.imagery && !photographed(tile.imagery,q)) continue;
        const parts=equipment('coolingCell',q.x,q.z,q.w,2.35,q.d,q.angle,{y:d.y,curb:.32});
        used.add(parts[0]);units.push({q:parts[0],d});out.push(...parts);left--;
      }
    }
  }
  // A short service connection between neighbouring cabinets on the same deck.
  const paired=new Set();
  for (const {q,d} of units) {
    if (paired.has(q) || out.length>190) continue;
    const near=units.filter(o=>o.d===d && o.q!==q && !paired.has(o.q)).map(o=>({p:o.q,dx:o.q.x-q.x,dz:o.q.z-q.z})).sort((a,b)=>Math.hypot(a.dx,a.dz)-Math.hypot(b.dx,b.dz))[0];
    if (!near) continue;
    const {p,dx,dz}=near,l=Math.hypot(dx,dz),a=Math.atan2(dz,dx),co=Math.abs(Math.cos(a-q.angle)),si=Math.abs(Math.sin(a-q.angle));
    if (Math.min(co,si)>.18) continue;
    const r=(q.w*co+q.d*si)/2,r2=(p.w*co+p.d*si)/2,gap=l-r-r2;
    if (gap<.7 || gap>6.5) continue;
    const x=q.x+dx*(r+gap/2)/l,z=q.z+dz*(r+gap/2)/l;
    for (const [name,offset,h,w] of [['duct',0,.52,.65],['walkway',1.15,.08,.67]]) {
      const part=piece(name,x-dz/l*offset,z+dx/l*offset,gap,h,w,a,{y:d.y,tint:name==='duct'?serviceTint(x,z):undefined});
      if (onDeck(part,d) && !used.near(part).some(v=>v!==q && v!==p && overlapsRect(v,part))) {out.push(part);used.add(part);}
    }
    paired.add(q);paired.add(p);
  }
  return out;
}
