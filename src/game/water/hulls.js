// Hulls against hulls, swimmers and pilings' worth of bodies: chains of discs along each length,
// one impulse per contact, both pushed apart by their masses. Pure.
export const MASS={runabout:1150,pontoon:1300,fishing:620,rowboat:160,sailboat:3200,cruiser:5200,jetski:340,kayak:105,canoe:125,paddleboard:95};

const discs=(length,width)=>{
  const r=width*.46,n=Math.max(2,Math.ceil((length-2*r)/(r*.75))+1),out=[];
  // The bow is finer than the beam.
  for (let k=0;k<n;k++) {const u=k/(n-1);out.push([(u-.5)*(length-2*r)+(u>.99?r*.3:0),u>.99?r*.7:r]);}
  return out;
};
const cache=new Map();
export function chainOf(length,width) {
  const key=`${length.toFixed(2)},${width.toFixed(2)}`;
  if (!cache.has(key)) cache.set(key,discs(length,width));
  return cache.get(key);
}

/** Deepest overlap of two bodies: {depth,nx,nz (from b to a),px,pz} or null. */
export function hullOverlap(a,b,out={}) {
  if (Math.hypot(a.x-b.x,a.z-b.z)>(a.length+b.length)/2+.2) return null;
  const A=chainOf(a.length,a.width),B=chainOf(b.length,b.width),ax=Math.sin(a.yaw),az=Math.cos(a.yaw),bx=Math.sin(b.yaw),bz=Math.cos(b.yaw);
  let depth=0;
  for (const [u,r] of A) for (const [v,q] of B) {
    const dx=a.x+ax*u-b.x-bx*v,dz=a.z+az*u-b.z-bz*v,d=Math.hypot(dx,dz),k=r+q-d;
    if (k<=depth) continue;
    depth=k;
    out.nx=d>1e-4?dx/d:az;out.nz=d>1e-4?dz/d:-ax;
    out.px=b.x+bx*v+out.nx*q;out.pz=b.z+bz*v+out.nz*q;
  }
  if (!depth) return null;
  out.depth=depth;
  return out;
}

const hit={};
/**
 * Resolve a against b (both {x,z,yaw,vx,vz,wy,length,width,mass}; wy optional). Returns the closing speed, 0 when apart.
 * Infinity mass is a thing that does not move.
 */
export function collideHulls(a,b,bounce=.25,pushOther=true) {
  const h=hullOverlap(a,b,hit);
  if (!h) return 0;
  const ia=1/a.mass,ib=pushOther?1/b.mass:0,total=ia+ib || 1;
  const Ia=12/(a.mass*(a.length*a.length+a.width*a.width)),Ib=ib?12/(b.mass*(b.length*b.length+b.width*b.width)):0;
  const rx=h.px-a.x,rz=h.pz-a.z,qx=h.px-b.x,qz=h.pz-b.z,wa=a.wy ?? 0,wb=b.wy ?? 0;
  // Yaw grows from +z toward +x: a point at (rx,rz) moves by wy*(rz,-rx).
  const vx=(a.vx ?? 0)+wa*rz-(b.vx ?? 0)-wb*qz,vz=(a.vz ?? 0)-wa*rx-(b.vz ?? 0)+wb*qx,vn=vx*h.nx+vz*h.nz;
  a.x+=h.nx*h.depth*ia/total;a.z+=h.nz*h.depth*ia/total;
  if (ib) {b.x-=h.nx*h.depth*ib/total;b.z-=h.nz*h.depth*ib/total;}
  if (vn>=0) return 0.001;
  const ta=rz*h.nx-rx*h.nz,tb=qz*h.nx-qx*h.nz,k=ia+ib+ta*ta*Ia+tb*tb*Ib,j=-(1+bounce)*vn/k;
  a.vx+=h.nx*j*ia;a.vz+=h.nz*j*ia;a.wy=wa+ta*j*Ia;
  if (ib) {b.vx=(b.vx ?? 0)-h.nx*j*ib;b.vz=(b.vz ?? 0)-h.nz*j*ib;b.wy=wb-tb*j*Ib;}
  return -vn;
}
