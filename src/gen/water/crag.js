// The rock that water falls over, as a solid for the kit of cliffs (gen/rock/): it follows the sheet a little way behind it, so that where
// little water runs the blocks and ledges of the country's own rock are seen, wet and dark.
import {kindAt} from '../rock/find.js';

const THIN=.5,LEAST=2.5,PAST=3.5,BEHIND=1.8,ahead=f=>f.half+f.run+2;
/** Does a fall come down over a face of the kit? A brook has ledges of its own (falls.js), and a low step shows no rock. */
export const cragged=(tile,f)=>Boolean(f.wild && !f.slim && f.high-f.low>=LEAST && kindAt(tile.origin,f.x,f.z));
// In mid-river the last of a high fall is a rock of its own, as broad as it is high, with water on every side. The blocks of the kit are too
// large for a low one: there the water thins out into the slope of the river beside it.
// Where the bank is near there is no river beside it: the survey lost the last of the edge, and the rock runs on into the bank.
const HIGH=8,NEAR=14;
export const shoulder=(f,e)=>Boolean(f.wet?.[e] && f.high-f.low>=HIGH && f.bank?.[e]<NEAR);
const reachOf=(f,e)=>shoulder(f,e)?f.bank[e]+1.5:f.wet?.[e]?(f.high-f.low<HIGH?THIN:PAST+Math.min(4,.25*(f.high-f.low))):PAST;
// Beside it the river comes down in a slope, and may lie much lower than where the last of the fall lands.
const deep=d=>1.6+.6*Math.max(0,d);
/** Has an open end (0 or 1) of a fall neither bank nor boulder? */
export const thins=(f,e)=>reachOf(f,e)===THIN;
// The slope the survey has there reaches farther out than the water falls: so does the foot of that rock.
const toe=f=>Math.min(8,.35*(f.high-f.low));
const mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/**
 * falls: pieces that are cragged; strandsOf(f): their columns (falls.js). Returns {height(x,z), bare(x,z), near(x,z,more), hold(p), hidden(x,y,z), boxes, area}.
 * hold moves a point of the finished rock [x,y,z] behind the water and under its lip.
 */
export function cragOf(falls,strandsOf) {
  if (!falls.length) return null;
  // By the cell of 8 m, so that a point asks few of them.
  const cells=new Map(),G=8,boxes=[];
  let area=0;
  for (const f of falls) {
    const r=f.l/2+Math.max(ahead(f),reachOf(f,0),reachOf(f,1))+2+(shoulder(f,0) || shoulder(f,1)?toe(f):0),box=[f.x-r,f.z-r,f.x+r,f.z+r];
    boxes.push(box);area+=f.l*(f.high-f.low);
    for (let j=Math.floor(box[1]/G);j<=box[3]/G;j++) for (let i=Math.floor(box[0]/G);i<=box[2]/G;i++) {const k=i*65536+j;if (!cells.has(k)) cells.set(k,[]);cells.get(k).push(f);}
  }
  const at={f:null,u:0,past:0,reach:PAST,wet:false,joins:false,toe:0,top:0,foot:0,lip:0,full:0};
  // The piece a point is before or behind: u metres out from its line, past: metres beyond an end where the line stops.
  const find=(x,z)=>{
    at.f=null;
    let best=Infinity,side=0;
    for (const f of cells.get(Math.floor(x/G)*65536+Math.floor(z/G)) ?? []) {
      const px=x-f.x,pz=z-f.z,a=px*f.dx+pz*f.dz,u=(pz*f.dx-px*f.dz)*f.o,h=f.l/2,over=Math.max(0,Math.abs(a)-h),e=a<0?0:1,free=over && f.free[e],reach=reachOf(f,e),d=Math.hypot(free?Math.max(0,over-reach):over,u);
      if (d>best+1e-3 || d>best-1e-3 && Math.abs(u)<=side) continue;
      best=Math.min(d,best);side=Math.abs(u);at.f=f;at.u=u<0?-d:d;at.past=free?over:0;at.reach=reach;at.wet=Boolean(free && f.wet?.[e]);at.joins=at.wet && shoulder(f,e);at.toe=at.joins?toe(f)*ease(.5,3.5,over):0;at.t=Math.max(0,Math.min(1,(a+h)/f.l));
    }
    const f=at.f;
    if (!f) return false;
    const list=strandsOf(f),q=at.t*(list.length-1),i=Math.min(list.length-2,Math.floor(q)),a=list[i],b=list[i+1],s=q-i;
    for (const k of ['top','foot','lip','full']) at[k]=mix(a[k],b[k],s);
    return true;
  };
  // Where the sheet is at a height, as metres out from the line.
  const sheet=y=>{const d=Math.max(.1,at.top-at.foot),t=Math.sqrt(Math.max(0,Math.min(1,(at.top-y)/d)));return at.f.half-.12+at.lip*(1-t)+.68*Math.sqrt(d)*t;};
  const bare=(x,z)=>find(x,z)?ease(-BEHIND,-.8,at.u)*(1-ease(ahead(at.f)+at.toe-1.5,ahead(at.f)+at.toe,at.u))*(1-(at.wet?ease(at.reach-.3,at.reach,at.past):ease(.8,PAST,at.past))):0;
  return {boxes,area,bare,
    height(x,z) {
      if (!find(x,z)) return -1e3;
      const d=Math.max(.1,at.top-at.foot),from=sheet(at.top)-.45-.6*Math.max(0,Math.min(1,at.full)),wide=at.wet?ease(0,1.2,at.past):0,t=Math.max(0,Math.min(1,(at.u-from)/(.4*Math.sqrt(d)+.3+wide*(1.2*Math.sqrt(d)+1.2)+at.toe)));
      // (Past the end of the water it stands a little higher, and the water ends against it. In mid-river it is a boulder: the slope of the
      // river beside it would cover the foot of a wall, and leave its top lying on the water.)
      return at.top-.5+.35*(1-ease(.15,.45,at.full))+(at.reach>THIN?.9*ease(0,1,at.past):0)-(d+.6)*t**1.6-(at.wet && !at.joins?(d+deep(d))*(at.past/at.reach)**2.2:0);
    },
    near:(x,z,more)=>find(x,z) && at.u>-BEHIND-more && at.u<ahead(at.f)+at.toe+more,
    // Under the pool, and under the river before it falls.
    hidden:(x,y,z)=>!find(x,z) || y<at.foot-(at.wet?deep(at.top-at.foot):1) || at.u<(at.wet?-BEHIND:-1),
    hold(p) {
      if (!find(p[0],p[2])) return p;
      const f=at.f,loose=ease(0,1.2,at.past);
      p[1]=Math.min(p[1],at.top-.12+loose);
      const by=at.u-(sheet(p[1])-.12+.3*(1-ease(.1,.45,at.full))+2*loose+at.toe);
      if (by>0) {p[0]+=f.dz*f.o*by;p[2]-=f.dx*f.o*by;}
      return p;
    }};
}
