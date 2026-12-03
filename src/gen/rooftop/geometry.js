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
  const poly=rectangle(x,z,w+margin*2,d+margin*2,angle);
  if (!poly.every(([a,b])=>contains(ring,holes,a,b))) return false;
  for (const loop of [ring,...holes]) for (let i=0;i<loop.length;i++) {
    const a=loop[i],b=loop[(i+1)%loop.length];
    if (inside(...a,poly)) return false;
    for (let j=0;j<4;j++) if (crosses(a,b,poly[j],poly[(j+1)%4])) return false;
  }
  return true;
}
export function crosses(a,b,c,d) {
  const side=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  return side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0;
}
export function overlapsRect(p,q,space=.15) {
  const a=rectangle(p.x,p.z,p.w+space,p.d+space,p.angle),b=rectangle(q.x,q.z,q.w+space,q.d+space,q.angle);
  for (const ang of [p.angle,q.angle]) for (const t of [ang,ang+Math.PI/2]) {
    const project=r=>r.map(([x,z])=>x*Math.cos(t)+z*Math.sin(t)),u=project(a),v=project(b);
    if (Math.max(...u)<=Math.min(...v) || Math.max(...v)<=Math.min(...u)) return false;
  }
  return true;
}
export const nearEdge=(x,z,ring,r)=>ring.some((a,i)=>segmentDistance(x,z,a,ring[(i+1)%ring.length])<r);
