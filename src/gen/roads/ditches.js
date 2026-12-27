// The ditch beside a country road. The survey of the ground knows the great ones; the common one, two strides wide and knee deep, falls
// between its points or was eased away with the road's own bed. So where no kerb holds the water one is cut: a shoulder, a grassy slope
// down, a narrow floor and a back slope up to whatever ground lies behind. It stops short of every drive, walk, lot and wall, where a
// pipe takes the water under (gen/props/culverts.js), and it only ever lowers the ground: a deeper one the survey shows stays as it is,
// and so does a wall of rock.
import {project} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {splineSampler} from '../ground/field.js';

const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
// Metres from the pavement's edge: where the slope begins, the floor, and how far a back slope is followed up a bank. As road builders shape them:
// one in four or five down, one in three and a half up, and every edge rounded by the mower and the years, so that a car that leaves the road
// goes through it and is not thrown.
export const LIP=1.1,FLOOR=[5.1,5.5],BACK=.29,FAR=12;
const MIDDLE=(FLOOR[0]+FLOOR[1])/2,ROUND=1.3,CREST=.12;
/** Metres the ditch lies under the road's edge, far from it, where its floor lies depth under it; negative once the back slope is higher. */
export const ditchFall=(far,depth)=>far<FLOOR[0]?depth*smooth(LIP,FLOOR[0],far):depth-BACK*(Math.hypot(Math.max(0,far-FLOOR[1]),ROUND)-ROUND);

export const ditched=edge=>(edge.open ?? edge.rural) && !edge.curbed && !edge.bridge && !edge.tunnel && !edge.freeway && !edge.link && !edge.roundabout && !edge.roundApproach &&
  /^(trunk|primary|secondary|tertiary|unclassified|residential)$/.test(edge.cls) && !(edge.edging?.walks ?? []).some(w=>w.share>.3 || w.tag);
const hash=(i,j)=>{const v=Math.sin(i*127.1+j*311.7)*43758.5453;return v-Math.floor(v);};
function noise(x,z) {
  const i=Math.floor(x),j=Math.floor(z),a=smooth(0,1,x-i),b=smooth(0,1,z-j);
  return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b;
}
/** Metres from the road's edge down to the floor at a place; shallow in dry country, now and then none at all. */
export const ditchDepth=(edge,x,z,arid=false)=>(edge.cls==='residential'?.42:.62)*(arid?.55:1)*(.75+.6*noise(x/90+7,z/90))*smooth(.16,.34,noise(x/140,z/140+3));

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
          const o=j*side+k,line=rim-ditchFall(far,depth),lift=line-out[o],y=far<FLOOR[0]?line:out[o]+(lift-Math.sqrt(lift*lift+CREST*CREST))/2;
          // It is dug in soil. A wall beside the road, steeper than soil lies, and whatever stands on top of one stay as they are.
          const cut=out[o]-y,stays=Math.max(smooth(.8,1.2,slope(o))*smooth(.5,1.3,cut),smooth(4,6,cut));
          if (cut>0) low.set(o,Math.min(low.get(o) ?? Infinity,out[o]-cut*free*(1-stays)));
        }
    }
  }
  for (const [o,y] of low) out[o]=y;
}

/**
 * Where a road's own line, a few metres off as mapped, runs down over the rim of a gorge and up again within NOTCH metres, steeper than any
 * street is, the road is on the rim: from one lip to the other it keeps their height. -> null | s => height or null
 */
const NOTCH=56,CLIFF=.42;
function overRim(edge,was,inside) {
  const y=[],at=[];
  let s=0;
  for (let i=1;i<edge.points.length;i++) {
    const [ax,az]=edge.points[i-1],[bx,bz]=edge.points[i],l=Math.hypot(bx-ax,bz-az);
    for (;at.length*2<=s+l;) {const t=(at.length*2-s)/(l || 1),x=ax+(bx-ax)*t,z=az+(bz-az)*t;at.push(at.length*2);y.push(inside(x,z)?was(x,z):NaN);}
    s+=l;
  }
  const spans=[];
  for (let i=0;i+2<y.length;i++) {
    if (!(y[i]-y[i+2]>4*CLIFF)) continue;
    let low=y[i],end=0;
    for (let j=i+2;j<Math.min(y.length,i+NOTCH/2);j++) {if (y[j]<low) low=y[j];if (y[j]-y[j-2]>4*CLIFF) end=j;}
    // Out on the far side as high, or nearly, as it went in.
    if (end && Math.min(y[i],y[end])-low>2.5 && Math.abs(y[i]-y[end])<.15*(end-i)*2) {spans.push([at[i],at[end],y[i],y[end]]);i=end;}
  }
  return spans.length?s=>{for (const [a,b,p,q] of spans) if (s>=a && s<=b) return p+(q-p)*(s-a)/(b-a);return null;}:null;
}
/**
 * A road as mapped may run with one side over the foot of a cliff or out over a drop: no road leans like that, it was cut in or banked up.
 * Where its bed departs too far from the height of its own middle it takes that. Changes `out` in place; ordinary cross slopes stay.
 */
export function levelBeds(out,{bounds:[w,n],side,step},edges) {
  const box=[w,n,w+(side-1)*step,n+(side-1)*step],roads=edges.filter(e=>!e.bridge && !e.tunnel && e.points?.length>1 && overlaps(e.box,box,e.half+3));
  if (!roads.length) return;
  const was=splineSampler({bounds:[w,n],side,step,heights:out.slice()}),near=new Map(),inside=(x,z)=>x>box[0]+4 && x<box[2]-4 && z>box[1]+4 && z<box[3]-4;
  for (const edge of roads) {
    const reach=edge.half+3,rim=overRim(edge,was,inside);
    let run=0;
    for (let i=1;i<edge.points.length;i++) {
      const [ax,az]=edge.points[i-1],[bx,bz]=edge.points[i],ux=bx-ax,uz=bz-az,l=ux*ux+uz*uz || 1,from=run;
      run+=Math.sqrt(ux*ux+uz*uz);
      for (let j=Math.max(2,Math.ceil((Math.min(az,bz)-reach-n)/step));j<=Math.min(side-3,(Math.max(az,bz)+reach-n)/step);j++)
        for (let k=Math.max(2,Math.ceil((Math.min(ax,bx)-reach-w)/step));k<=Math.min(side-3,(Math.max(ax,bx)+reach-w)/step);k++) {
          const x=w+k*step,z=n+j*step,c=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/l)),px=ax+ux*c,pz=az+uz*c,off=Math.hypot(x-px,z-pz),o=j*side+k,held=near.get(o);
          // The nearest road has it.
          if (off<reach && !(held && held[0]<=off-edge.half)) near.set(o,[off-edge.half,off,rim?.(from+(run-from)*c) ?? was(px,pz)]);
        }
    }
  }
  for (const [o,[beyond,off,middle]] of near) {
    const lean=out[o]-middle,k=smooth(.35,.9,Math.abs(lean)-.12*off)*(1-smooth(1.2,3,beyond));
    if (k) out[o]-=(lean-Math.sign(lean)*.05*off)*k;
  }
}

/** The middle of the ditch's floor beside p ({x,z,dx,dz} on the road), on side 1 (right) or -1. */
export const ditchAt=(edge,p,side)=>[p.x-p.dz*side*(edge.half+MIDDLE),p.z+p.dx*side*(edge.half+MIDDLE)];
/** Is x,z nearer another street than its own? */
export const beside=(edge,x,z)=>Math.abs((project(edge.points,x,z)?.distance ?? 0)-edge.half-MIDDLE)<.8;
