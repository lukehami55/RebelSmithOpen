import {extent,insidePolygon,surfaceHeight} from './geography.js';
import {courtPoint} from './recreation-plan.js';

// Fit one drained plane to the whole mapped pad. Keep every DEM triangle under
// it, and decline grading if that would require a conspicuously raised slab.
export function courtGrade(plan,terrain) {
  if (terrain.missing || terrain.side<2) return null;
  const [w,n,e,s]=plan.outline.box ?? extent(plan.outline.outer);
  const [west,north,east,south]=terrain.bounds;
  if (w<=west || n<=north || e>=east || s>=south) return null;
  const ground=(x,z)=>surfaceHeight(terrain,x,z);
  const a=plan.halfLength*.8,b=plan.halfWidth*.8;
  const across=(u,v)=>ground(...courtPoint(plan,u,v));
  let lengthSlope=0,widthSlope=0;
  for (const t of [-1,0,1]) {
    lengthSlope+=(across(a,b*t)-across(-a,b*t))/(6*a);
    widthSlope+=(across(a*t,b)-across(a*t,-b))/(6*b);
  }
  const magnitude=Math.hypot(lengthSlope,widthSlope);
  if (!Number.isFinite(magnitude) || magnitude>.024) return null;
  const scale=magnitude>.012?.012/magnitude:1;
  const [ax,az]=plan.axis,[cx,cz]=plan.center;
  const slopeX=(ax*lengthSlope-az*widthSlope)*scale;
  const slopeZ=(az*lengthSlope+ax*widthSlope)*scale;
  const offset=(x,z)=>(x-cx)*slopeX+(z-cz)*slopeZ;
  const {side}=terrain,dx=(east-west)/(side-1),dz=(south-north)/(side-1);
  let high=-Infinity,low=Infinity,bottom=Infinity;
  const measure=(x,z)=>{
    const y=ground(x,z), residual=y-offset(x,z);
    high=Math.max(high,residual);low=Math.min(low,residual);bottom=Math.min(bottom,y);
  };
  // The difference between two planes is linear on each clipped DEM triangle.
  // Its extrema occur at a DEM vertex or where the court cuts a triangle edge.
  for (let j=Math.floor((n-north)/dz);j<=Math.ceil((s-north)/dz);j++) {
    for (let i=Math.floor((w-west)/dx);i<=Math.ceil((e-west)/dx);i++) {
      const x=west+i*dx,z=north+j*dz;
      if (insidePolygon(x,z,plan.outline)) measure(x,z);
    }
  }
  const ring=plan.outline.outer;
  for (let i=0;i<ring.length;i++) {
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
    const gx=(x-west)/dx,gz=(z-north)/dz,stepX=(u-x)/dx,stepZ=(v-z)/dz;
    measure(x,z);
    for (const [start,step] of [[gx,stepX],[gz,stepZ],[gx+gz,stepX+stepZ]]) {
      if (Math.abs(step)<1e-7) continue;
      const end=start+step;
      for (let line=Math.ceil(Math.min(start,end));line<=Math.floor(Math.max(start,end));line++) {
        const t=(line-start)/step;
        measure(x+(u-x)*t,z+(v-z)*t);
      }
    }
  }
  if (!Number.isFinite(high) || high-low>.42) return null;
  const elevation=high+.045;
  return {height:(x,z)=>elevation+offset(x,z),bottom:bottom-.08,
    slope:Math.hypot(slopeX,slopeZ),maxRaise:high-low+.045};
}
