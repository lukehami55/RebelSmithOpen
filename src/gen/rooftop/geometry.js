import {inside,segmentDistance} from '../buildings/poly.js';

export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const owns=([w,n,e,s],x,z)=>x>=w && x<e && z>=n && z<s;
export const hits=(a,b)=>a[0]<b[2] && a[2]>b[0] && a[1]<b[3] && a[3]>b[1];
export const bounds=ring=>ring.reduce(([w,n,e,s],[x,z])=>[Math.min(w,x),Math.min(n,z),Math.max(e,x),Math.max(s,z)],[Infinity,Infinity,-Infinity,-Infinity]);
export const corners=(w,d)=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];
export function rectangle(x,z,w,d,angle=0) {
  const c=Math.cos(angle),s=Math.sin(angle);
  return corners(w,d).map(([u,v])=>[x+c*u-s*v,z+s*u+c*v]);
}
export const contains=(ring,holes,x,z)=>inside(x,z,ring) && !holes.some(h=>inside(x,z,h));
// Also catch concave notches and holes entirely enclosed by the proposed rectangle.
export function fits(x,z,w,d,angle,ring,holes=[],margin=.4) {
  const c=Math.cos(angle),s=Math.sin(angle),hw=w/2+margin,hd=d/2+margin;
  if (!contains(ring,holes,x,z)) return false;
  // Clip each boundary segment against the open rectangle in its own axes.
  for (let k=-1;k<holes.length;k++) {
    const loop=k<0?ring:holes[k];
    let a=loop.at(-1),ax=(a[0]-x)*c+(a[1]-z)*s,az=(a[1]-z)*c-(a[0]-x)*s;
    for (const b of loop) {
      const bx=(b[0]-x)*c+(b[1]-z)*s,bz=(b[1]-z)*c-(b[0]-x)*s;
      if (Math.min(ax,bx)<hw && Math.max(ax,bx)>-hw && Math.min(az,bz)<hd && Math.max(az,bz)>-hd) {
        const dx=bx-ax,dz=bz-az;
        if (Math.abs(ax*dz-az*dx)<hw*Math.abs(dz)+hd*Math.abs(dx)) return false;
      }
      ax=bx;az=bz;
    }
  }
  return true;
}
export function crosses(a,b,c,d) {
  const side=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  return side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0;
}
export function overlapsRect(p,q,space=.15) {
  const dx=p.x-q.x,dz=p.z-q.z,aw=(p.w+space)/2,ad=(p.d+space)/2,bw=(q.w+space)/2,bd=(q.d+space)/2;
  const c=Math.cos(p.angle),s=Math.sin(p.angle),u=dx*c+dz*s,v=dz*c-dx*s;
  const C=Math.cos(q.angle-p.angle),S=Math.sin(q.angle-p.angle),ac=Math.abs(C),as=Math.abs(S);
  return Math.abs(u)<aw+ac*bw+as*bd && Math.abs(v)<ad+as*bw+ac*bd &&
    Math.abs(u*C+v*S)<bw+ac*aw+as*ad && Math.abs(v*C-u*S)<bd+as*aw+ac*ad;
}
export const nearEdge=(x,z,ring,r)=>ring.some((a,i)=>segmentDistance(x,z,a,ring[(i+1)%ring.length])<r);


// Loaded photos cover complete 512 m blocks. Check the footprint as well as
// its centre so a table cannot bridge into a neighbouring unloaded block.
export function photographed(im,q) {
  if (!im || !im.color(q.x,q.z)) return false;
  return rectangle(q.x,q.z,q.w*.98,q.d*.98,q.angle).every(pt=>im.color(...pt));
}
