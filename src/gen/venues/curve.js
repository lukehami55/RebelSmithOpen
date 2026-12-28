// The ground round a field by how far out and which way: the line the front rows follow, cut into sections as wide as a block of seats.
import {area,cleanRing} from '../buildings/poly.js';

function hull(points) {
  const s=points.slice().sort((a,b)=>a[0]-b[0] || a[1]-b[1]),half=list=>{const o=[];for (const p of list) {while (o.length>1 && (o.at(-1)[0]-o.at(-2)[0])*(p[1]-o.at(-2)[1])-(o.at(-1)[1]-o.at(-2)[1])*(p[0]-o.at(-2)[0])<=0) o.pop();o.push(p);}o.pop();return o;};
  return [...half(s),...half(s.reverse())];
}
/** Convex ring with corners that hardly turn taken out. */
function plain(ring,tol) {
  let out=cleanRing(ring,.2);
  for (let done=false;!done && out.length>4;) {
    done=true;
    let best=tol,at=-1;
    out.forEach((q,i)=>{const a=out[(i+out.length-1)%out.length],b=out[(i+1)%out.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,d=Math.abs((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]))/l;if (d<best) {best=d;at=i;}});
    if (at>=0) {out.splice(at,1);done=false;}
  }
  return out;
}
/**
 * curveOf(field ring): {pieces:[edge|turn],rays:[{x,z,nx,nz}],n,locate(x,z)->{k,t,d}}. Section k lies between rays k and k+1 (round again),
 * t 0..1 across it, d metres out from the line. radius: how round its corners are. The rays never cross.
 */
export function curveOf(field,{radius=9,wide=12.5,out=30}={}) {
  let ring=plain(hull(field),1.2);
  if (area(ring)<0) ring.reverse();
  // Positive area in x,z with z south: the outside is on the right of a->b turned (dz,-dx).
  const m=ring.length,edges=ring.map((a,i)=>{const b=ring[(i+1)%m],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return {a,b,l,ux:(b[0]-a[0])/l,uz:(b[1]-a[1])/l};});
  for (const e of edges) {e.nx=e.uz;e.nz=-e.ux;}
  // Each corner is rounded as far as its edges allow.
  const turn=edges.map((e,i)=>{const p=edges[(i+m-1)%m],w=Math.atan2(p.ux*e.uz-p.uz*e.ux,p.ux*e.ux+p.uz*e.uz),r=Math.min(radius,Math.min(p.l,e.l)*.45/Math.max(.05,Math.tan(w/2)));return {w,r,cut:r*Math.tan(w/2)};});
  const pieces=[],rays=[];
  edges.forEach((e,i)=>{
    const t=turn[i],q=turn[(i+1)%m],cx=e.a[0]+e.ux*t.cut-e.nx*t.r,cz=e.a[1]+e.uz*t.cut-e.nz*t.r,p=edges[(i+m-1)%m],a0=Math.atan2(p.nz,p.nx),n0=Math.max(1,Math.round(t.w*(t.r+out)/wide));
    if (t.w>.02) {
      pieces.push({turn:true,cx,cz,r:t.r,a0,w:t.w,k0:rays.length,n:n0});
      for (let k=0;k<n0;k++) {const a=a0+t.w*k/n0,nx=Math.cos(a),nz=Math.sin(a);rays.push({x:cx+nx*t.r,z:cz+nz*t.r,nx,nz});}
    }
    const s0=t.cut,s1=e.l-q.cut,len=s1-s0,n1=Math.max(1,Math.round(len/wide));
    pieces.push({e,s0,s1,k0:rays.length,n:n1});
    for (let k=0;k<n1;k++) {const s=s0+len*k/n1;rays.push({x:e.a[0]+e.ux*s,z:e.a[1]+e.uz*s,nx:e.nx,nz:e.nz});}
  });
  const n=rays.length;
  const locate=(x,z)=>{
    let best=null;
    for (const p of pieces) {
      if (p.turn) {
        const dx=x-p.cx,dz=z-p.cz,l=Math.hypot(dx,dz);
        let a=Math.atan2(dz,dx)-p.a0;
        while (a<-Math.PI) a+=2*Math.PI;while (a>Math.PI) a-=2*Math.PI;
        if (a<0 || a>p.w) continue;
        const d=l-p.r,u=Math.min(p.n-1e-6,a/p.w*p.n);
        if (!best || Math.abs(d)<Math.abs(best.d)) best={k:p.k0+Math.floor(u),t:u%1,d};
      } else {
        const {e}=p,s=(x-e.a[0])*e.ux+(z-e.a[1])*e.uz,d=(x-e.a[0])*e.nx+(z-e.a[1])*e.nz;
        if (s<p.s0-1e-6 || s>p.s1+1e-6) continue;
        const u=Math.max(0,Math.min(p.n-1e-6,(s-p.s0)/Math.max(.01,p.s1-p.s0)*p.n));
        if (!best || Math.abs(d)<Math.abs(best.d)) best={k:p.k0+Math.floor(u),t:u%1,d};
      }
    }
    return best;
  };
  return {ring,pieces,rays,n,locate};
}
/** A place d metres out on ray k (k may pass the end). */
export const along=(c,k,d)=>{const r=c.rays[((k%c.n)+c.n)%c.n];return [r.x+r.nx*d,r.z+r.nz*d];};
