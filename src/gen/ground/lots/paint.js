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

export function paintLot(paint,stalls) {
  const seen=new Set();
  for (const p of stalls) {
    const h=p.depth/2;
    for (const side of [-1,1]) {
      const x=p.x+p.ux*p.pitch/2*side,z=p.z+p.uz*p.pitch/2*side,key=`${Math.round(x*1.6)},${Math.round(z*1.6)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      paint.polygon([x,z],p.fx,p.fz,bar(-h,h,-.05,.05),WHITE);
    }
    if (p.kind==='hatch') hatch(paint,p);
    else if (p.kind==='accessible') access(paint,p);
  }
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
