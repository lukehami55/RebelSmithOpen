// Where the ground falls away under a long building its lower storeys come into view: windows follow the slope down, and
// the wall reaches the finished ground everywhere. Shared by every large kind, near and far.
import {facadeQuad,wallQuad} from './flat.js';
import {WALL,rgb} from './style.js';

/** Stretches of a wall with whole storeys of daylight below `floor`: [{s0,s1,k,lo}]. grade(s) is the finished ground. */
export function daylight(s0,s1,floor,fh,grade,step=9,bays=0) {
  const n=Math.max(1,Math.round((s1-s0)/step)),out=[];
  const at=i=>s0+(s1-s0)*(bays?Math.round(bays*i/n)/bays:i/n);
  let left=grade(s0),anchor=Infinity;
  for (let i=0;i<n;i++) {
    const a=at(i),b=at(i+1),mid=grade((a+b)/2),right=grade(b);
    const hi=Math.max(left,mid,right),lo=Math.min(left,mid,right),k=Math.max(0,Math.floor((floor-hi-.5)/fh)),last=out.at(-1);
    left=right;
    // A half metre of exposed foundation is visible well before a whole
    // basement storey. Keep level runs merged and step on bay boundaries.
    if (last && last.k===k && Math.abs(anchor-Math.min(floor,lo))<.52) {last.s1=b;last.lo=Math.min(last.lo,lo);}
    else {out.push({s0:a,s1:b,k,lo});anchor=Math.min(floor,lo);}
  }
  return out;
}
/** Wall from the ground up to `floor`. look: {floorH,bay,style,colour} for windows, or null; skin {code,colour} between them. */
export function storeysBelow(sink,e,s0,s1,{base,floor,grade,look,skin,seed,top=floor,foot=.35}) {
  const bay=look?.bay,step=bay>0?bay*Math.max(1,Math.round(9/bay)):9;
  const bays=bay>0?Math.max(1,Math.round((s1-s0)/bay)):0;
  for (const q of daylight(s0,s1,floor,look?.floorH ?? 3.8,grade,step,bays)) {
    const y=floor-q.k*(look?.floorH ?? 3.8),g=Math.min(y,Math.max(base+.02,q.lo+foot));
    wallQuad(sink,e,q.s0,q.s1,base,g,WALL.concrete,rgb('#8f8b84'),seed,{top,floor});
    wallQuad(sink,e,q.s0,q.s1,g,y,skin.code,skin.colour,seed,{top,floor});
    if (!q.k) continue;
    if (look && q.s1-q.s0>2.4) facadeQuad(sink,e,q.s0,q.s1,y,floor,{floorH:look.floorH,bay:look.bay,style:look.style,colour:look.colour,seed});
    else wallQuad(sink,e,q.s0,q.s1,y,floor,skin.code,skin.colour,seed,{top,floor});
  }
}
