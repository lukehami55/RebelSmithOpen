// Paint of a lot: stall lines, hatched aisles, the sign of access, arrows and words.
import {paintArrow,paintWords} from './lettering.js';
import {rectangle,reserved} from './storefront.js';

const WHITE=[.86,.86,.83],BLUE=[.04,.17,.5],HATCH=[.8,.8,.77];
const bar=(f0,f1,r0,r1)=>[[f0,r0],[f1,r0],[f1,r1],[f0,r1]];

const YELLOW=[.87,.62,.11];
export function paintMarks(paint,marks) {
  if (!marks) return;
  for (const edge of marks.queues ?? []) paint.ribbon(edge,0,.14,WHITE);
  for (const b of marks.bars) paint.polygon([b.x,b.z],b.dx,b.dz,b.long?bar(1.2,1.2+b.long,b.r0,b.r1):bar(0,.5,b.r0,b.r1),b.yellow?YELLOW:WHITE);
  for (const a of marks.arrows) paintArrow(paint,a,WHITE);
  const crossings=[...(marks.walks ?? []),...(marks.hatches ?? []).filter(q=>q.long>5)];
  for (const w of marks.words) {
    if (w.lines[0]==='FIRE LANE' && reserved(rectangle(w.x,w.z,w.dx,w.dz,1.6,6),crossings)) continue;
    paintWords(paint,w,w.yellow?YELLOW:WHITE);
  }
  for (const w of marks.walks ?? []) {
    const a=w.long/2,b=w.wide/2,o=[w.x,w.z];
    paint.polygon(o,w.fx,w.fz,bar(-a,a,-b,b),[.45,.44,.42]);
    for (const r of [-b,b-.25]) paint.polygon(o,w.fx,w.fz,bar(-a,a,r,r+.25),WHITE);
  }
  for (const h of marks.hatches ?? []) hatchArea(paint,h);
}

/** A hatched no-parking box (lots/lay-grid.js hatchedEnd): its outline and white diagonals 0.15 m wide, 0.9 m apart. */
export function hatchArea(paint,h) {
  const o=[h.x,h.z],a=h.long/2,b=h.wide/2;
  for (const shape of [bar(-a,a,-b,-b+.1),bar(-a,a,b-.1,b),bar(-a,-a+.1,-b,b),bar(a-.1,a,-b,b)]) paint.polygon(o,h.fx,h.fz,shape,WHITE);
  for (let k=-a-b;k<a+b;k+=.9*Math.SQRT2) {
    const strip=clipBox([[k-b,-b],[k-b+.15*Math.SQRT2,-b],[k+b+.15*Math.SQRT2,b],[k+b,b]],a,b);
    if (strip.length>=3) paint.polygon(o,h.fx,h.fz,h.lean===1?strip.map(([f,r])=>[f,-r]).reverse():strip,WHITE);
  }
}
/** A polygon (f, r) cut to the box |f| <= a, |r| <= b. */
function clipBox(poly,a,b) {
  for (const [axis,lim,sign] of [[0,a,1],[0,a,-1],[1,b,1],[1,b,-1]]) {
    const out=[],inside=p=>sign*p[axis]<=lim;
    for (let i=0;i<poly.length;i++) {
      const p=poly[i],q=poly[(i+1)%poly.length];
      if (inside(p)) out.push(p);
      if (inside(p)!==inside(q)) {const t=(sign*lim-p[axis])/(q[axis]-p[axis]);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
    }
    poly=out;
    if (!poly.length) break;
  }
  return poly;
}

/**
 * Stall lines of planned rows (lots/plan.js): every line of a row at its grid position, straight from head to foot; one stripe
 * along the heads of a module wherever they stand on open lot (two rows nose to nose share it). Hairpin lots double every
 * line and close it at the aisle. open(x,z): lot pavement.
 */
export function paintRows(paint,rows,grids,open=()=>true,crosses) {
  const spine=new Set();
  for (const row of rows) {
    const grid=row.grid ?? grids?.get(row.lot);
    if (!grid) continue;
    const h=grid.halves[row.half],{c,s,alpha,depth}=grid,{pitch,phase}=h.read ?? grid,pin=grid.style==='hairpin';
    const fu=(h.lean || 0)*Math.cos(alpha),fv=h.head*Math.sin(alpha),fx=fu*c-fv*s,fz=fu*s+fv*c,vh=h.head>0?h.v1:h.v0;
    const at=u=>[u*c-vh*s,u*s+vh*c];
    for (let k=row.k0;k<=row.k1+1;k++) {
      const [hx,hz]=at(phase+k*pitch),mid=[hx-fx*depth/2,hz-fz*depth/2],d=depth/2;
      if (crosses?.(mid[0],mid[1],fx,fz,d,pin?.3:.05)) continue;
      if (!pin) {paint.polygon(mid,fx,fz,bar(-d,d,-.05,.05),WHITE);continue;}
      paint.polygon(mid,fx,fz,bar(-d+.1,d,-.3,-.2),WHITE);
      paint.polygon(mid,fx,fz,bar(-d+.1,d,.2,.3),WHITE);
      paint.polygon(mid,fx,fz,bar(-d,-d+.1,-.3,.3),WHITE);
    }
    for (const p of row.stalls) {
      const key=`${row.lot}|${h.module}|${h.head>0?h.v1.toFixed(3):h.v0.toFixed(3)}|${p.k}`;
      if (spine.has(key)) continue;
      const [ax,az]=at(phase+(p.k+.5)*pitch);
      if (!open(ax+fx*.45,az+fz*.45)) continue;
      if (crosses?.(ax,az,c,s,pitch/2,.05)) continue;
      spine.add(key);
      paint.polygon([ax,az],c,s,bar(-pitch/2-.05,pitch/2+.05,-.05,.05),WHITE);
    }
    for (const p of row.stalls) {
      if (p.kind==='hatch') hatch(paint,p);
      else if (p.kind==='accessible') access(paint,p);
    }
  }
}

/**
 * Stall lines of loose stalls (rigs): each stall's own side lines; rows that meet nose to nose share a stripe along their heads.
 */
export function paintLot(paint,stalls,style=()=>'single',crosses) {
  const seen=new Set(),bins=new Map(),key=(x,z)=>`${Math.floor(x/4)},${Math.floor(z/4)}`;
  for (const p of stalls) {const k=key(p.x,p.z);if (!bins.has(k)) bins.set(k,[]);bins.get(k).push(p);}
  for (const p of stalls) {
    if (p.kitQuad) {
      const [a,b,c,d]=p.kitQuad;
      const stripe=([x,z],[u,v])=>{
        const k=x.toFixed(3)+','+z.toFixed(3)+'/'+u.toFixed(3)+','+v.toFixed(3);
        if (seen.has(k)) return;
        seen.add(k);
        const l=Math.hypot(u-x,v-z);
        if (!l || crosses?.((x+u)/2,(z+v)/2,(u-x)/l,(v-z)/l,l/2,.05)) return;
        paint.polygon([x,z],(u-x)/l,(v-z)/l,bar(0,l,-.05,.05),WHITE);
      };
      stripe(a,d);stripe(b,c);
      if (p.paired) stripe(a,b);
      else if (p.paired==null) {
        const mate=mateOf(p,(a[0]+b[0])/2,(a[1]+b[1])/2,bins,key);
        if (mate && (p.x<mate.q.x || p.x===mate.q.x && p.z<mate.q.z)) stripe(a,b);
      }
      if (p.kind==='hatch') hatch(paint,p);
      else if (p.kind==='accessible') access(paint,p);
      continue;
    }
    if (p.kind==='parallel') {
      const u=p.pitch/2,d=p.depth/2;
      paint.polygon([p.x,p.z],p.fx,p.fz,bar(-d,-d+.1,-u,u),WHITE);
      paint.polygon([p.x,p.z],p.fx,p.fz,bar(d-.1,d,-u,u),WHITE);
      continue;
    }
    const h=p.depth/2,pin=style(p)==='hairpin',hx=p.x+p.fx*h,hz=p.z+p.fz*h,mate=mateOf(p,hx,hz,bins,key);
    // Two rows nose to nose: the lines run on to the stripe midway between their heads.
    const reach=mate?h+mate.gap/2:h;
    for (const side of [-1,1]) {
      const x=p.x+p.ux*p.pitch/2*side,z=p.z+p.uz*p.pitch/2*side,k=`${Math.round(x*1.6)},${Math.round(z*1.6)}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const offset=(reach-h)/2;
      if (crosses?.(x+offset*p.fx,z+offset*p.fz,p.fx,p.fz,(h+reach)/2,pin?.3:.05)) continue;
      if (!pin) {paint.polygon([x,z],p.fx,p.fz,bar(-h,reach,-.05,.05),WHITE);continue;}
      paint.polygon([x,z],p.fx,p.fz,bar(-h+.1,reach,-.3,-.2),WHITE);
      paint.polygon([x,z],p.fx,p.fz,bar(-h+.1,reach,.2,.3),WHITE);
      paint.polygon([x,z],p.fx,p.fz,bar(-h,-h+.1,-.3,.3),WHITE);
    }
    // The stripe between them, drawn once.
    if (mate && (p.x<mate.q.x || p.x===mate.q.x && p.z<mate.q.z)) {
      const sx=hx+p.fx*mate.gap/2,sz=hz+p.fz*mate.gap/2;
      if (!crosses?.(sx,sz,p.ux,p.uz,p.pitch/2,.05)) paint.polygon([sx,sz],p.ux,p.uz,bar(-p.pitch/2-.05,p.pitch/2+.05,-.05,.05),WHITE);
    }
    if (p.kind==='hatch') hatch(paint,p);
    else if (p.kind==='accessible') access(paint,p);
  }
}
/** The stall whose head faces this one's across at most 1.6 m: {q, gap}. */
export function mateOf(p,hx,hz,bins,key) {
  const [i,j]=key(hx,hz).split(',').map(Number);
  let best=null;
  for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++) for (const q of bins.get(`${i+a},${j+b}`) ?? []) {
    if (q===p || q.fx*p.fx+q.fz*p.fz>-.97) continue;
    const qx=q.x+q.fx*q.depth/2,qz=q.z+q.fz*q.depth/2,dx=qx-hx,dz=qz-hz,gap=dx*p.fx+dz*p.fz;
    if (gap>-.3 && gap<1.6 && Math.abs(dx*p.ux+dz*p.uz)<p.pitch*.45 && (!best || gap<best.gap)) best={q,gap:Math.max(0,gap)};
  }
  return best;
}
function hatch(paint,p) {
  const w=p.pitch/2-.12,h=p.depth/2;
  for (let f=-h+.2;f<h-w*2;f+=1.05) paint.polygon([p.x,p.z],p.fx,p.fz,[[f,-w],[f+.12,-w],[f+.12+w*2,w],[f+w*2,w]],HATCH);
}
function access(paint,p) {
  const o=[p.x,p.z],part=(shape,c=WHITE)=>paint.polygon(o,p.fx,p.fz,shape,c),s=.72;
  const shift=p.symbolOffset ?? -.5;
  part(bar(shift-s,shift+s,-s,s),BLUE);
  const at=(f,r)=>[f+shift,r],dot=(f,r,q,c)=>{const ring=[];for (let k=0;k<10;k++) ring.push(at(f+Math.cos(k*Math.PI/5)*q,r+Math.sin(k*Math.PI/5)*q));part(ring,c);};
  dot(-.16,.02,.36,WHITE);dot(-.16,.02,.26,BLUE);
  dot(.5,-.1,.1,WHITE);
  part([at(.38,-.16),at(.38,-.04),at(-.1,-.04),at(-.1,-.16)]);
  part([at(.16,-.16),at(.16,.2),at(.06,.2),at(.06,-.16)]);
  part([at(0,-.1),at(0,.26),at(-.1,.26),at(-.1,-.1)]);
  part([at(-.05,.2),at(-.4,.42),at(-.46,.34),at(-.1,.14)]);
}
