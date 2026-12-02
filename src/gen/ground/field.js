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

/** dem -> base lattice. roadDistance(x,z) is metres outside pavement (0 inside). */
export function buildBase(dem,roadDistance,water,pads=[]) {
  const {bounds:[w,n],side,step,heights}=dem;
  const fine=blur(heights,side,.6),eased=blur(heights,side,2.1);
  const out=new Float32Array(heights.length);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
    const o=j*side+i,x=w+i*step,z=n+j*step,d=roadDistance(x,z);
    const t=1-smooth(1.5,9,d);
    let y=fine[o]*(1-t)+eased[o]*t;
    for (const body of water) {
      const near=body.distance(x,z);
      if (near>=9) continue;
      // Banks meet the water a little above its level; the bed falls away inside.
      const bank=body.level+.12+Math.max(0,near)*.16;
      const k=near<=0?1:1-smooth(0,9,near);
      const target=near<=0?body.level-.35-Math.min(1.4,-near*.18):Math.min(Math.max(y,bank),y*.4+bank*.6+1.2);
      y=y*(1-k)+target*k;
    }
    out[o]=y;
  }
  levelPads(out,dem,roadDistance,pads);
  return {...dem,heights:out};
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
 * distances: {curb(x,z): metres outside curbed roadway (<=0 inside), open(x,z): metres from a lowered opening}
 * Returns {base, step, height(x,z,inRoad)}.
 */
export function createField(base,distances) {
  const sample=splineSampler(base);
  const curbStep=(x,z)=>{
    const d=distances.curb(x,z);
    if (d<=-.4 || d>10) return 0;
    const reach=1-smooth(3.2,9.5,d);
    if (reach<=0) return 0;
    const o=distances.open(x,z);
    if (o>1.5) return CURB*reach;
    const lowered=1-smooth(.15,1.9,d),flare=smooth(.1,1.4,o);
    return CURB*reach*(1-lowered*(1-flare));
  };
  return {
    base:sample,
    curbStep,
    // Roadway lies on the base; everything else stands a curb above it nearby.
    height:(x,z,roadway=false)=>sample(x,z)+(roadway?0:curbStep(x,z)),
    normal(x,z,out=[0,1,0]) {
      const e=.75,dx=(sample(x+e,z)-sample(x-e,z))/(2*e),dz=(sample(x,z+e)-sample(x,z-e))/(2*e),l=Math.hypot(dx,1,dz);
      out[0]=-dx/l;out[1]=1/l;out[2]=-dz/l;
      return out;
    },
  };
}
