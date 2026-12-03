// Where the ground falls away under a long building its lower storeys come into view: windows follow the slope down, and
// the wall reaches the finished ground everywhere. Shared by every large kind, near and far.
import {facadeQuad,wallQuad} from './flat.js';
import {WALL,rgb} from './style.js';

/** Stretches of a wall with whole storeys of daylight below `floor`: [{s0,s1,k,lo}]. grade(s) is the finished ground. */
export function daylight(s0,s1,floor,fh,grade,step=9) {
  const n=Math.max(1,Math.round((s1-s0)/step)),out=[];
  for (let i=0;i<n;i++) {
    const a=s0+(s1-s0)*i/n,b=s0+(s1-s0)*(i+1)/n,gs=[a,(a+b)/2,b].map(grade),hi=Math.max(...gs),lo=Math.min(...gs),k=Math.max(0,Math.floor((floor-hi-.5)/fh)),last=out.at(-1);
    if (last && last.k===k) {last.s1=b;last.lo=Math.min(last.lo,lo);}
    else out.push({s0:a,s1:b,k,lo});
  }
  return out;
}
/** Wall from the ground up to `floor`. look: {floorH,bay,style,colour} for windows, or null; skin {code,colour} between them. */
export function storeysBelow(sink,e,s0,s1,{base,floor,grade,look,skin,seed,top=floor,foot=.35}) {
  for (const q of daylight(s0,s1,floor,look?.floorH ?? 3.8,grade)) {
    const y=floor-q.k*(look?.floorH ?? 3.8),g=Math.min(y,Math.max(base+.02,q.lo+foot));
    wallQuad(sink,e,q.s0,q.s1,base,g,WALL.concrete,rgb('#8f8b84'),seed,{top,floor});
    wallQuad(sink,e,q.s0,q.s1,g,y,skin.code,skin.colour,seed,{top,floor});
    if (!q.k) continue;
    if (look && q.s1-q.s0>2.4) facadeQuad(sink,e,q.s0,q.s1,y,floor,{floorH:look.floorH,bay:look.bay,style:look.style,colour:look.colour,seed});
    else wallQuad(sink,e,q.s0,q.s1,y,floor,skin.code,skin.colour,seed,{top,floor});
  }
}
