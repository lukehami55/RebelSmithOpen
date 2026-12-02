// Plane polygon helpers. Points are [x,z] (or [u,v] in a building frame).
export function area(ring) {
  let s=0;
  for (let i=0,n=ring.length;i<n;i++) {
    const a=ring[i],b=ring[(i+1)%n];
    s+=a[0]*b[1]-b[0]*a[1];
  }
  return s/2;
}
export function centroid(ring) {
  let s=0,x=0,z=0;
  const [ox,oz]=ring[0];
  for (let i=0,n=ring.length;i<n;i++) {
    const ax=ring[i][0]-ox,az=ring[i][1]-oz,b=ring[(i+1)%n],bx=b[0]-ox,bz=b[1]-oz,k=ax*bz-bx*az;
    s+=k;x+=(ax+bx)*k;z+=(az+bz)*k;
  }
  return Math.abs(s)<1e-9?[ox,oz]:[ox+x/(3*s),oz+z/(3*s)];
}
export function inside(x,z,ring) {
  let r=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[i],b=ring[j];
    if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) r=!r;
  }
  return r;
}
export function segmentDistance(x,z,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;
  const t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l)):0;
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
}
export function edgeDistance(x,z,ring) {
  let best=Infinity;
  for (let i=0;i<ring.length;i++) best=Math.min(best,segmentDistance(x,z,ring[i],ring[(i+1)%ring.length]));
  return best;
}
export function nearestOnLine(x,z,points) {
  let best=null;
  for (let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;
    const t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l)):0;
    const px=a[0]+dx*t,pz=a[1]+dz*t,d=Math.hypot(x-px,z-pz);
    if (!best || d<best.d) best={x:px,z:pz,d,tx:dx/Math.sqrt(l || 1),tz:dz/Math.sqrt(l || 1)};
  }
  return best;
}
/** Drops closing, duplicate and collinear points; orients to positive area. */
export function cleanRing(ring,eps=.06) {
  let out=ring.map(p=>[p[0],p[1]]);
  for (let pass=0;pass<4;pass++) {
    const next=[];
    for (let i=0;i<out.length;i++) {
      const p=out[i],q=next.at(-1);
      if (!q || Math.hypot(p[0]-q[0],p[1]-q[1])>.05) next.push(p);
    }
    while (next.length>1 && Math.hypot(next[0][0]-next.at(-1)[0],next[0][1]-next.at(-1)[1])<=.05) next.pop();
    const kept=next.filter((p,i)=>{
      if (next.length<4) return true;
      return segmentDistance(p[0],p[1],next[(i+next.length-1)%next.length],next[(i+1)%next.length])>eps;
    });
    // Removing every second point of a fine arc would collapse it.
    const same=kept.length===out.length;
    out=kept.length>=3?kept:next;
    if (same) break;
  }
  if (area(out)<0) out.reverse();
  return out;
}
/** Minimum-area rectangle: {angle, cx, cz, w (along angle), d}. */
export function orientedBox(ring) {
  let best=null;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (l<.4) continue;
    const c=(b[0]-a[0])/l,s=(b[1]-a[1])/l;
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for (const [x,z] of ring) {
      const u=x*c+z*s,v=-x*s+z*c;
      u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
    }
    const A=(u1-u0)*(v1-v0);
    if (!best || A<best.area-1e-6) {
      const u=(u0+u1)/2,v=(v0+v1)/2;
      best={area:A,angle:Math.atan2(s,c),cx:u*c-v*s,cz:u*s+v*c,w:u1-u0,d:v1-v0};
    }
  }
  if (!best) {const [cx,cz]=ring[0];best={area:0,angle:0,cx,cz,w:0,d:0};}
  if (best.d>best.w) {best.angle+=Math.PI/2;[best.w,best.d]=[best.d,best.w];}
  return best;
}
/** Rigid frame: local (u,v) with u along `angle`. A rotation, so orientation is preserved. */
export function frame(cx,cz,angle) {
  const c=Math.cos(angle),s=Math.sin(angle);
  return {cx,cz,c,s,angle,
    world:(u,v)=>[cx+u*c-v*s,cz+u*s+v*c],
    local:(x,z)=>[(x-cx)*c+(z-cz)*s,-(x-cx)*s+(z-cz)*c],
    dir:(u,v)=>[u*c-v*s,u*s+v*c],
    localDir:(x,z)=>[x*c+z*s,-x*s+z*c]};
}
/** Keep the part of a convex polygon where a*u+b*v+c>=0. */
export function clip(poly,a,b,c,eps=1e-7) {
  const out=[];
  for (let i=0;i<poly.length;i++) {
    const p=poly[i],q=poly[(i+1)%poly.length],dp=a*p[0]+b*p[1]+c,dq=a*q[0]+b*q[1]+c;
    if (dp>=-eps) out.push(p);
    if (dp>eps && dq<-eps || dp<-eps && dq>eps) {
      const t=dp/(dp-dq);
      out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);
    }
  }
  return out;
}
/** Convex polygon minus the convex set {a*u+b*v+c>=0 for all}. Returns convex pieces. */
export function subtract(poly,planes) {
  // Only planes that bound the part taken away may cut; an empty part cuts nothing.
  let taken=poly;
  for (const [a,b,c] of planes) {
    taken=clip(taken,a,b,c);
    if (taken.length<3 || Math.abs(area(taken))<1e-4) return [poly];
  }
  const out=[];
  let rest=poly;
  for (const [a,b,c] of planes) {
    const scale=Math.hypot(a,b) || 1;
    if (!taken.some((p,i)=>{const q=taken[(i+1)%taken.length];return Math.abs(a*p[0]+b*p[1]+c)<1e-5*scale && Math.abs(a*q[0]+b*q[1]+c)<1e-5*scale;})) continue;
    const outside=clip(rest,-a,-b,-c);
    if (outside.length>2 && Math.abs(area(outside))>1e-4) out.push(outside);
    rest=clip(rest,a,b,c);
    if (rest.length<3 || Math.abs(area(rest))<1e-4) return out;
  }
  return out;
}
export const rectPoly=([u0,v0,u1,v1])=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
export const rectPlanes=([u0,v0,u1,v1])=>[[1,0,-u0],[-1,0,u1],[0,1,-v0],[0,-1,v1]];
export const inRect=([u0,v0,u1,v1],u,v,e=0)=>u>=u0-e && u<=u1+e && v>=v0-e && v<=v1+e;

/** Offset a positive-area ring outwards (d>0) or inwards (d<0) with mitred corners. */
export function offset(ring,d) {
  const n=ring.length;
  return ring.map((p,i)=>{
    const a=ring[(i+n-1)%n],b=ring[(i+1)%n];
    let l1=Math.hypot(p[0]-a[0],p[1]-a[1]) || 1,l2=Math.hypot(b[0]-p[0],b[1]-p[1]) || 1;
    const n1=[(p[1]-a[1])/l1,-(p[0]-a[0])/l1],n2=[(b[1]-p[1])/l2,-(b[0]-p[0])/l2];
    const k=1+n1[0]*n2[0]+n1[1]*n2[1];
    if (k<.25) return [p[0]+(n1[0]+n2[0])*d*1.2,p[1]+(n1[1]+n2[1])*d*1.2];
    return [p[0]+(n1[0]+n2[0])*d/k,p[1]+(n1[1]+n2[1])*d/k];
  });
}
