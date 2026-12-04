// Paint of a lot: stall lines, hatched aisles, the sign of access, arrows and words.
import {paintArrow,paintWords} from './lettering.js';

const WHITE=[.86,.86,.83],BLUE=[.04,.17,.5],HATCH=[.8,.8,.77];
const bar=(f0,f1,r0,r1)=>[[f0,r0],[f1,r0],[f1,r1],[f0,r1]];

const YELLOW=[.87,.62,.11];
export function paintMarks(paint,marks) {
  if (!marks) return;
  for (const b of marks.bars) paint.polygon([b.x,b.z],b.dx,b.dz,b.long?bar(1.2,1.2+b.long,b.r0,b.r1):bar(0,.5,b.r0,b.r1),b.yellow?YELLOW:WHITE);
  for (const a of marks.arrows) paintArrow(paint,a,WHITE);
  for (const w of marks.words) paintWords(paint,w,w.yellow?YELLOW:WHITE);
}

/**
 * Stall lines. Rows that meet nose to nose share a stripe along their heads; a hairpin lot doubles every line and
 * closes it at the aisle. style(p) -> 'single' | 'hairpin'.
 */
export function paintLot(paint,stalls,style=()=>'single') {
  const seen=new Set(),bins=new Map(),key=(x,z)=>`${Math.floor(x/4)},${Math.floor(z/4)}`;
  for (const p of stalls) {const k=key(p.x,p.z);if (!bins.has(k)) bins.set(k,[]);bins.get(k).push(p);}
  for (const p of stalls) {
    const h=p.depth/2,pin=style(p)==='hairpin',hx=p.x+p.fx*h,hz=p.z+p.fz*h,mate=mateOf(p,hx,hz,bins,key);
    // Two rows nose to nose: the lines run on to the stripe midway between their heads.
    const reach=mate?h+mate.gap/2:h;
    for (const side of [-1,1]) {
      const x=p.x+p.ux*p.pitch/2*side,z=p.z+p.uz*p.pitch/2*side,k=`${Math.round(x*1.6)},${Math.round(z*1.6)}`;
      if (seen.has(k)) continue;
      seen.add(k);
      if (!pin) {paint.polygon([x,z],p.fx,p.fz,bar(-h,reach,-.05,.05),WHITE);continue;}
      paint.polygon([x,z],p.fx,p.fz,bar(-h+.1,reach,-.3,-.2),WHITE);
      paint.polygon([x,z],p.fx,p.fz,bar(-h+.1,reach,.2,.3),WHITE);
      paint.polygon([x,z],p.fx,p.fz,bar(-h,-h+.1,-.3,.3),WHITE);
    }
    // The stripe between them, drawn once.
    if (mate && (p.x<mate.q.x || p.x===mate.q.x && p.z<mate.q.z)) {
      const sx=hx+p.fx*mate.gap/2,sz=hz+p.fz*mate.gap/2;
      paint.polygon([sx,sz],p.ux,p.uz,bar(-p.pitch/2-.05,p.pitch/2+.05,-.05,.05),WHITE);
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
  part(bar(-s-.5,s-.5,-s,s),BLUE);
  const at=(f,r)=>[f-.5,r],dot=(f,r,q,c)=>{const ring=[];for (let k=0;k<10;k++) ring.push(at(f+Math.cos(k*Math.PI/5)*q,r+Math.sin(k*Math.PI/5)*q));part(ring,c);};
  dot(-.16,.02,.36,WHITE);dot(-.16,.02,.26,BLUE);
  dot(.5,-.1,.1,WHITE);
  part([at(.38,-.16),at(.38,-.04),at(-.1,-.04),at(-.1,-.16)]);
  part([at(.16,-.16),at(.16,.2),at(.06,.2),at(.06,-.16)]);
  part([at(0,-.1),at(0,.26),at(-.1,.26),at(-.1,-.1)]);
  part([at(-.05,.2),at(-.4,.42),at(-.46,.34),at(-.1,.14)]);
}
