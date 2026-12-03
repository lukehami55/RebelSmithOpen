import {decksOf,level,onDeck} from './decks.js';
import {clamp,overlapsRect,fits,rectangle} from './geometry.js';
import {TABLES,piece,mounted} from './recipe.js';

function panels(q,d,limit,used) {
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

export function roofPieces(tile,p) {
  const observations=p.roofObjects ?? [];if (!observations.length) return [];
  const decks=decksOf(p,tile),out=[],used=[],units=[];
  const rank={helipad:0,pool:1,solar:2,hvac:3,stack:3,skylight:4,green:5,terrace:6};
  for (const q of observations.slice().sort((a,b)=>rank[a.type]-rank[b.type])) {
    if (out.length>=185) break;
    if (q.type==='solar') {
      for (const d of decks) for (const part of panels(q,d,185-out.length,used)) {if (part.table) used.push(part);out.push(part);}
      continue;
    }
    const d=decks.find(d=>!d.slope && onDeck(q,d));
    if (!d || used.some(k=>overlapsRect(q,k))) continue;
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
    const placed=piece(name,q.x,q.z,q.w,h,q.d,q.angle,{y,variant,tint:q.type==='hvac' && !q.bright?[.68,.72,.73]:q.type==='skylight' && q.pearl?[.66,.72,.76]:[1,1,1]});
    used.push(placed);out.push(placed);if (q.type==='hvac') units.push({q:placed,d});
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
      const part=piece(name,x-dz/l*offset,z+dx/l*offset,gap,h,w,a,{y:q.y});
      if (onDeck(part,d) && !used.some(v=>v!==q && v!==p && overlapsRect(v,part))) {out.push(part);used.push(part);}
    }
    paired.add(q);paired.add(p);
  }
  return out;
}
