// The finished ground height. One smooth base surface (survey, eased along
// pavement, level at water) plus the curb step, as a continuous function every
// mesh, prop and wheel shares.
import {blur} from './raster.js';
import {insideShape,ringDistance,boundsOf} from '../recreation/geometry.js';

export const CURB=.15;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/** Quadratic B-spline on the lattice: C1, so roads have no visible facets. */
export function splineSampler({bounds:[w,n],side,step,heights}) {
  return (x,z)=>{
    const u=Math.max(1,Math.min(side-2.001,(x-w)/step)),v=Math.max(1,Math.min(side-2.001,(z-n)/step));
    const i=Math.round(u),j=Math.round(v),a=u-i,b=v-j;
    const wx0=.5*(.5-a)*(.5-a),wx1=.75-a*a,wx2=.5*(.5+a)*(.5+a);
    const wz0=.5*(.5-b)*(.5-b),wz1=.75-b*b,wz2=.5*(.5+b)*(.5+b);
    const o=j*side+i,p=o-side,q=o+side;
    return wz0*(wx0*heights[p-1]+wx1*heights[p]+wx2*heights[p+1])+
      wz1*(wx0*heights[o-1]+wx1*heights[o]+wx2*heights[o+1])+
      wz2*(wx0*heights[q-1]+wx1*heights[q]+wx2*heights[q+1]);
  };
}

// Beside a wall (a step of two metres and more between two heights) the easing goes along it and not across: else the cliff leans out over
// the road's edge and the road climbs its foot. Returns the eased height of node o, given what plain easing makes of it.
function easing(heights,side,step) {
  const R=5,steepest=new Float32Array(heights.length);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
    const o=j*side+i;
    steepest[o]=Math.max(i<side-1?Math.abs(heights[o+1]-heights[o]):0,j<side-1?Math.abs(heights[o+side]-heights[o]):0)/step;
  }
  return (o,plain)=>{
    const i=o%side,j=(o-i)/side,i0=Math.max(0,i-R),i1=Math.min(side-1,i+R),j0=Math.max(0,j-R),j1=Math.min(side-1,j+R);
    let most=0;
    for (let q=j0;q<=j1;q++) for (let c=i0;c<=i1;c++) if (steepest[q*side+c]>most) most=steepest[q*side+c];
    const wall=smooth(.8,1.3,most);
    if (!wall) return plain;
    let sum=0,all=0;
    for (let q=j0;q<=j1;q++) for (let c=i0;c<=i1;c++) {
      const d2=(c-i)**2+(q-j)**2,away=Math.sqrt(d2)*step,rise=heights[q*side+c]-heights[o],k=Math.exp(-d2/8.82)*(1-smooth(.6+.4*away,1.2+.7*away,Math.abs(rise)));
      sum+=rise*k;all+=k;
    }
    return plain+(heights[o]+sum/all-plain)*wall;
  };
}

/** dem -> base lattice. roadDistance(x,z) is metres outside pavement (0 inside). */
export function buildBase(dem,roadDistance,water,pads=[],grade=null) {
  const {bounds:[w,n],side,step,heights}=dem;
  const fine=blur(heights,side,.6),eased=blur(heights,side,2.1),beside=easing(heights,side,step);
  const out=new Float32Array(heights.length);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
    const o=j*side+i,x=w+i*step,z=n+j*step,d=roadDistance(x,z);
    let t=1-smooth(1.5,9,d);
    // Road easing can fill a measured swale. Restore the finer survey
    // only where the depression repeats along the bank. Keep the full
    // spline footprint off pavement and leave raised crossings alone.
    if (d>step*2.15+.5 && t>0 && eased[o]-fine[o]>.065 &&
        i>=2 && j>=2 && i<side-2 && j<side-2) {
      const low=Math.max(trough(heights,o,1,side),trough(heights,o,side,1));
      t*=1-.9*smooth(.06,.26,low)*smooth(step*2.15+.5,step*2.15+2,d);
    }
    let y=fine[o]*(1-t)+(t>0?beside(o,eased[o]):eased[o])*t;
    // Banks and beds: gen/water/plan.js.
    if (water) y=water.carve(x,z,y,d);
    out[o]=y;
  }
  levelPads(out,dem,roadDistance,pads);
  // Streets meet their bridges, tracks keep their bed.
  grade?.(out,dem);
  return {...dem,heights:out};
}

// Lower of the two banks on each of three consecutive profiles. A
// single bad return or a steady slope cannot make a drainage channel.
function trough(y,o,across,along) {
  let depth=Infinity;
  for (let k=o-along;k<=o+along;k+=along) {
    depth=Math.min(depth,Math.min(y[k-2*across],y[k+2*across])-y[k]);
    if (depth<=.06) break;
  }
  return depth;
}

/** Levels the lattice under courts, play surfaces and pools. Streets keep their own grade. */
function levelPads(out,{bounds:[w,n],side,step},roadDistance,pads) {
  if (!pads.length) return;
  const weight=new Float32Array(out.length),target=new Float32Array(out.length),reach=step*1.6;
  for (const {outline,plane,ease=3.5} of pads) {
    const box=boundsOf(outline.outer),pad=reach+ease,solid={outer:outline.outer,holes:[]};
    for (let j=Math.max(0,Math.floor((box[1]-pad-n)/step));j<Math.min(side,Math.ceil((box[3]+pad-n)/step)+1);j++)
      for (let i=Math.max(0,Math.floor((box[0]-pad-w)/step));i<Math.min(side,Math.ceil((box[2]+pad-w)/step)+1);i++) {
        const x=w+i*step,z=n+j*step,d=insideShape(x,z,solid)?0:Math.max(0,ringDistance(x,z,outline.outer)-reach);
        if (d>=ease) continue;
        const k=1-smooth(0,ease,d),o=j*side+i;
        if (k<=weight[o]) continue;
        weight[o]=k;target[o]=plane.y+plane.sx*(x-plane.x)+plane.sz*(z-plane.z);
      }
  }
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
    const o=j*side+i;
    if (weight[o]) out[o]+=(target[o]-out[o])*weight[o]*smooth(.6,4,roadDistance(w+i*step,n+j*step));
  }
}

/**
 * distances: {curb(x,z): metres outside the pavement (<=0 inside), open(x,z): metres from a lowered opening,
 *   kerb(x,z): 0..1, whether the nearest pavement is a curbed one}
 * Returns {base, step, height(x,z,inRoad)}.
 */
export function createField(base,distances) {
  const lattice=splineSampler(base),{joint}=distances;
  // Streets meet decks exactly, not through the lattice (gen/roads/joints.js).
  const sample=joint?(x,z)=>joint(x,z,lattice(x,z)):lattice,even=joint?(x,z)=>joint(x,z,lattice(x,z),true):lattice;
  const reachAt=(x,z,d)=>d<=-.4 || d>10?0:(1-smooth(3.2,9.5,d))*(distances.kerb?distances.kerb(x,z):1);
  const curbStep=(x,z)=>{
    const d=distances.curb(x,z),reach=reachAt(x,z,d);
    if (reach<=0) return 0;
    const o=distances.open(x,z);
    if (o>1.5) return CURB*reach;
    const lowered=1-smooth(.15,1.9,d),flare=smooth(.1,1.4,o);
    return CURB*reach*(1-lowered*(1-flare));
  };
  return {
    base:sample,
    curbStep,
    // Where a kerb comes down for a drive or a ramp the ground beside it bends within a stride: outlines need more corners there (mesh.js).
    bent:(x,z)=>{
      const d=distances.curb(x,z);
      if (d<-.3 || d>.7) return false;
      const o=distances.open(x,z);
      return o>-.6 && o<1.6;
    },
    // The same with nothing lowered.
    kerbStep:(x,z)=>CURB*reachAt(x,z,distances.curb(x,z)),
    // Roadway lies on the base; everything else stands a curb above it nearby.
    height:(x,z,roadway=false)=>sample(x,z)+(roadway?0:curbStep(x,z)),
    normal(x,z,out=[0,1,0]) {
      const e=.75,dx=(even(x+e,z)-even(x-e,z))/(2*e),dz=(even(x,z+e)-even(x,z-e))/(2*e),l=Math.hypot(dx,1,dz);
      out[0]=-dx/l;out[1]=1/l;out[2]=-dz/l;
      return out;
    },
  };
}
