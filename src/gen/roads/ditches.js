// The ditch beside a country road. The survey of the ground knows the great ones; the common one, two strides wide and knee deep, falls
// between its points or was eased away with the road's own bed. So where no kerb holds the water one is cut: a shoulder, a grassy slope
// down, a narrow floor and a back slope up to whatever ground lies behind. It stops short of every drive, walk, lot and wall, where a
// pipe takes the water under (gen/props/culverts.js), and it only ever lowers the ground: a deeper one the survey shows stays as it is,
// and so does a wall of rock.
import {project} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {splineSampler} from '../ground/field.js';

const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
// Metres from the pavement's edge: where the slope begins, the floor, and how far a back slope is followed up a bank.
export const LIP=1.5,FLOOR=[4.4,5.1],BACK=.42,FAR=10;
const MIDDLE=(FLOOR[0]+FLOOR[1])/2;

export const ditched=edge=>(edge.open ?? edge.rural) && !edge.curbed && !edge.bridge && !edge.tunnel && !edge.freeway && !edge.link && !edge.roundabout && !edge.roundApproach &&
  /^(trunk|primary|secondary|tertiary|unclassified|residential)$/.test(edge.cls) && !(edge.edging?.walks ?? []).some(w=>w.share>.3 || w.tag);
const hash=(i,j)=>{const v=Math.sin(i*127.1+j*311.7)*43758.5453;return v-Math.floor(v);};
function noise(x,z) {
  const i=Math.floor(x),j=Math.floor(z),a=smooth(0,1,x-i),b=smooth(0,1,z-j);
  return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b;
}
/** Metres from the road's edge down to the floor at a place; shallow in dry country, now and then none at all. */
export const ditchDepth=(edge,x,z,arid=false)=>(edge.cls==='residential'?.42:.7)*(arid?.55:1)*(.75+.6*noise(x/90+7,z/90))*smooth(.16,.34,noise(x/140,z/140+3));

/**
 * Lowers the height lattice `out` ({bounds,side,step}) beside the ditched ones of `edges`.
 * roadDistance(x,z): metres from any pavement. away(x,z): metres from what a ditch may not cross.
 */
export function carveDitches(out,{bounds:[w,n],side,step},edges,{roadDistance,away,arid=false}) {
  const box=[w,n,w+(side-1)*step,n+(side-1)*step],roads=edges.filter(e=>ditched(e) && overlaps(e.box,box,FAR+e.half));
  if (!roads.length) return;
  const was=out.slice(),before=splineSampler({bounds:[w,n],side,step,heights:was}),low=new Map();
  const slope=o=>Math.hypot(was[o+1]-was[o-1],was[o+side]-was[o-side])/(2*step);
  for (const edge of roads) {
    const reach=edge.half+FAR;
    for (let i=1;i<edge.points.length;i++) {
      const [ax,az]=edge.points[i-1],[bx,bz]=edge.points[i];
      for (let j=Math.max(2,Math.ceil((Math.min(az,bz)-reach-n)/step));j<=Math.min(side-3,(Math.max(az,bz)+reach-n)/step);j++)
        for (let k=Math.max(2,Math.ceil((Math.min(ax,bx)-reach-w)/step));k<=Math.min(side-3,(Math.max(ax,bx)+reach-w)/step);k++) {
          const x=w+k*step,z=n+j*step,ux=bx-ax,uz=bz-az,l=ux*ux+uz*uz || 1,t=((x-ax)*ux+(z-az)*uz)/l;
          if (t<0 && i===1 || t>1 && i===edge.points.length-1) continue;
          const c=Math.max(0,Math.min(1,t)),px=ax+ux*c,pz=az+uz*c,off=Math.hypot(x-px,z-pz),d=roadDistance(x,z);
          // Beside this road, not another or a yard's paving that lies nearer.
          if (off>reach || d<LIP || Math.abs(off-edge.half-d)>1.6) continue;
          const depth=ditchDepth(edge,px,pz,arid),far=off-edge.half;
          if (depth<.08) continue;
          const free=smooth(1.1,3,away(x,z));
          if (!free) continue;
          const f=edge.half/off,rim=before(px+(x-px)*f,pz+(z-pz)*f);
          const y=rim-(far<FLOOR[0]?depth*smooth(LIP,FLOOR[0],far):depth-Math.max(0,far-FLOOR[1])*BACK),o=j*side+k;
          // It is dug in soil. A wall beside the road, steeper than soil lies, and whatever stands on top of one stay as they are.
          const cut=out[o]-y,stays=Math.max(smooth(.8,1.2,slope(o))*smooth(.5,1.3,cut),smooth(4,6,cut));
          if (cut>0) low.set(o,Math.min(low.get(o) ?? Infinity,out[o]-cut*free*(1-stays)));
        }
    }
  }
  for (const [o,y] of low) out[o]=y;
}

/**
 * A road as mapped may run with one side over the foot of a cliff or out over a drop: no road leans like that, it was cut in or banked up.
 * Where its bed departs too far from the height of its own middle it takes that. Changes `out` in place; ordinary cross slopes stay.
 */
export function levelBeds(out,{bounds:[w,n],side,step},edges) {
  const box=[w,n,w+(side-1)*step,n+(side-1)*step],roads=edges.filter(e=>!e.bridge && !e.tunnel && e.points?.length>1 && overlaps(e.box,box,e.half+3));
  if (!roads.length) return;
  const was=splineSampler({bounds:[w,n],side,step,heights:out.slice()}),near=new Map();
  for (const edge of roads) {
    const reach=edge.half+3;
    for (let i=1;i<edge.points.length;i++) {
      const [ax,az]=edge.points[i-1],[bx,bz]=edge.points[i],ux=bx-ax,uz=bz-az,l=ux*ux+uz*uz || 1;
      for (let j=Math.max(2,Math.ceil((Math.min(az,bz)-reach-n)/step));j<=Math.min(side-3,(Math.max(az,bz)+reach-n)/step);j++)
        for (let k=Math.max(2,Math.ceil((Math.min(ax,bx)-reach-w)/step));k<=Math.min(side-3,(Math.max(ax,bx)+reach-w)/step);k++) {
          const x=w+k*step,z=n+j*step,c=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/l)),px=ax+ux*c,pz=az+uz*c,off=Math.hypot(x-px,z-pz),o=j*side+k,held=near.get(o);
          // The nearest road has it.
          if (off<reach && !(held && held[0]<=off-edge.half)) near.set(o,[off-edge.half,off,px,pz]);
        }
    }
  }
  for (const [o,[beyond,off,px,pz]] of near) {
    const lean=out[o]-was(px,pz),k=smooth(.35,.9,Math.abs(lean)-.12*off)*(1-smooth(1.2,3,beyond));
    if (k) out[o]-=(lean-Math.sign(lean)*.05*off)*k;
  }
}

/** The middle of the ditch's floor beside p ({x,z,dx,dz} on the road), on side 1 (right) or -1. */
export const ditchAt=(edge,p,side)=>[p.x-p.dz*side*(edge.half+MIDDLE),p.z+p.dx*side*(edge.half+MIDDLE)];
/** Is x,z nearer another street than its own? */
export const beside=(edge,x,z)=>Math.abs((project(edge.points,x,z)?.distance ?? 0)-edge.half-MIDDLE)<.8;
