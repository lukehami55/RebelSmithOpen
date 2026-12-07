// Plane geometry shared by the recreation and yard kits. x east, z south, metres.
import * as clip from '../ground/clip.js';

export const FEET=.3048;

export function ringArea(ring) {
  let sum=0;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) sum+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];
  return sum/2;
}
export const areaOf=p=>Math.abs(ringArea(p.outer))-(p.holes ?? []).reduce((s,h)=>s+Math.abs(ringArea(h)),0);

export function centroid(ring) {
  let a=0,x=0,z=0;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const c=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];
    a+=c;x+=(ring[j][0]+ring[i][0])*c;z+=(ring[j][1]+ring[i][1])*c;
  }
  return Math.abs(a)<1e-9?ring[0].slice():[x/(3*a),z/(3*a)];
}

export function insideRing(x,z,ring) {
  let result=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[i],b=ring[j],ax=a[0],az=a[1],bx=b[0],bz=b[1];
    if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) result=!result;
  }
  return result;
}
export const insideShape=(x,z,p)=>{
  if (!insideRing(x,z,p.outer)) return false;
  const holes=p.holes;
  if (holes) for (let k=0;k<holes.length;k++) if (insideRing(x,z,holes[k])) return false;
  return true;
};

export function segmentDistance(x,z,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz || 1)));
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
}
export function ringDistance(x,z,ring) {
  let best=Infinity;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) best=Math.min(best,segmentDistance(x,z,ring[j],ring[i]));
  return best;
}
export function lineDistance(x,z,points) {
  let best=Infinity;
  for (let i=1;i<points.length;i++) best=Math.min(best,segmentDistance(x,z,points[i-1],points[i]));
  return best;
}
/** Positive inside. */
export const depthInside=(x,z,p)=>{
  let d=ringDistance(x,z,p.outer);
  for (const h of p.holes ?? []) d=Math.min(d,ringDistance(x,z,h));
  return insideShape(x,z,p)?d:-d;
};

export function convexHull(points) {
  const list=points.slice().sort((a,b)=>a[0]-b[0] || a[1]-b[1]),half=seq=>{
    const out=[];
    for (const p of seq) {
      while (out.length>1 && (out.at(-1)[0]-out.at(-2)[0])*(p[1]-out.at(-2)[1])-(out.at(-1)[1]-out.at(-2)[1])*(p[0]-out.at(-2)[0])<=0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return list.length<3?list:[...half(list),...half(list.reverse())];
}

/** A local frame: u along (ux,uz), v to its right (-uz,ux). */
export function makeFrame(x,z,ux,uz,hu=0,hv=0) {
  return {x,z,ux,uz,hu,hv,
    at:(u,v)=>[x+ux*u-uz*v,z+uz*u+ux*v],
    local:(px,pz)=>[(px-x)*ux+(pz-z)*uz,(pz-z)*ux-(px-x)*uz],
    rect(u0,v0,u1,v1) {return [this.at(u0,v0),this.at(u1,v0),this.at(u1,v1),this.at(u0,v1)];},
    shift(u,v,hu2=hu,hv2=hv) {const p=this.at(u,v);return makeFrame(p[0],p[1],ux,uz,hu2,hv2);},
    turn(quarter) {
      const q=((quarter%4)+4)%4,[a,b]=[[ux,uz],[-uz,ux],[-ux,-uz],[uz,-ux]][q];
      return makeFrame(x,z,a,b,q%2?hv:hu,q%2?hu:hv);
    }};
}

/** Smallest enclosing rectangle; u is the long side. Direction is made canonical so it never depends on ring order. */
export function rectFrame(ring) {
  const hull=convexHull(ring);
  let best=null;
  for (let i=0;i<hull.length;i++) {
    const a=hull[i],b=hull[(i+1)%hull.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (l<.2) continue;
    const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for (const [x,z] of hull) {
      const u=x*ux+z*uz,v=z*ux-x*uz;
      u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
    }
    const area=(u1-u0)*(v1-v0);
    if (!best || area<best.area-1e-6) best={area,ux,uz,u0,u1,v0,v1};
  }
  if (!best) {const c=ring[0] ?? [0,0];return makeFrame(c[0],c[1],1,0,0,0);}
  let {ux,uz,u0,u1,v0,v1}=best;
  const cu=(u0+u1)/2,cv=(v0+v1)/2,x=ux*cu-uz*cv,z=uz*cu+ux*cv;
  let hu=(u1-u0)/2,hv=(v1-v0)/2;
  if (hv>hu) {[ux,uz]=[-uz,ux];[hu,hv]=[hv,hu];}
  if (ux<-1e-6 || Math.abs(ux)<1e-6 && uz<0) {ux=-ux;uz=-uz;}
  return makeFrame(x,z,ux,uz,hu,hv);
}

/** Yaw that turns a piece's +z toward (dx,dz). */
export const yawZ=(dx,dz)=>Math.atan2(dx,dz);
/** Yaw that turns a piece's +x toward (dx,dz). */
export const yawX=(dx,dz)=>Math.atan2(-dz,dx);

// --- Region helpers (metres in, metres out) --------------------------------
export const region=shape=>clip.polygonRegion(Array.isArray(shape)?shape:[shape]);
export const shapes=reg=>clip.toPolygons(reg).map(p=>({outer:clip.fromRing(p.outer),holes:p.holes.map(clip.fromRing)}))
  .filter(p=>Math.abs(ringArea(p.outer))>.05);
export const grow=(shape,d,options)=>shapes(clip.offset(region(shape),d,options));
export const cut=(shape,...others)=>shapes(clip.subtract(region(shape),...others.filter(o=>o && (!Array.isArray(o) || o.length)).map(region)));
export const meet=(a,b)=>shapes(clip.intersect(region(a),region(b)));
export const join=list=>shapes(clip.union(...list.map(region)));
export const biggest=list=>list.reduce((best,p)=>!best || areaOf(p)>areaOf(best)?p:best,null);
export const circleRing=(x,z,r,n=28)=>Array.from({length:n},(_,i)=>[x+Math.cos(i/n*Math.PI*2)*r,z+Math.sin(i/n*Math.PI*2)*r]);
export function smoothShape(shape,r) {return shapes(clip.offset(clip.offset(clip.offset(region(shape),r),-2*r),r));}

/** Arc points from angle a to b about (x,z). */
export function arc(x,z,r,a,b,step=.9) {
  const n=Math.max(2,Math.ceil(Math.abs(b-a)*r/step)),out=[];
  for (let i=0;i<=n;i++) {const t=a+(b-a)*i/n;out.push([x+Math.cos(t)*r,z+Math.sin(t)*r]);}
  return out;
}

/** Oriented boxes {x,z,ux,uz,hu,hv}: do they overlap (separating axes)? */
export function boxesOverlap(a,b,gap=0) {
  const dx=b.x-a.x,dz=b.z-a.z;
  for (const [p,q] of [[a,b],[b,a]]) for (const [ax,az,h] of [[p.ux,p.uz,p.hu],[-p.uz,p.ux,p.hv]]) {
    const reach=Math.abs(q.ux*ax+q.uz*az)*q.hu+Math.abs(-q.uz*ax+q.ux*az)*q.hv;
    if (Math.abs(dx*ax+dz*az)>=h+reach+gap) return false;
  }
  return true;
}
export const boxCorners=(b,pad=0)=>makeFrame(b.x,b.z,b.ux,b.uz).rect(-b.hu-pad,-b.hv-pad,b.hu+pad,b.hv+pad);
/** Corners and edge midpoints all at least `margin` inside the shape. */
export function boxInside(b,shape,margin=0) {
  const f=makeFrame(b.x,b.z,b.ux,b.uz);
  for (const u of [-1,0,1]) for (const v of [-1,0,1]) {
    const [x,z]=f.at(u*b.hu,v*b.hv);
    if (depthInside(x,z,shape)<margin) return false;
  }
  return true;
}
export const boundsOf=ring=>{
  const b=[Infinity,Infinity,-Infinity,-Infinity];
  for (const [x,z] of ring) {b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],z);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],z);}
  return b;
};
