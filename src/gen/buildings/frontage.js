// The point that first reached the street in the search may be either corner of a
// garage. The fitted strip, several metres out from the eave, is a better centre.
import {SIDE} from './roof.js';
import {ringEdges} from './flat.js';

/** Project the approach into wall coordinates (s along the wall, out in front). */
export function approach(hint,x,z,nx,nz) {
  if (!hint?.strong || !(hint.points?.length>=2) || hint.length<4) return null;
  const [a,b]=hint.points,dx=a[0]-x,dz=a[1]-z,out=dx*nx+dz*nz,dot=nx*hint.dirX+nz*hint.dirZ;
  if (dot<.6 || out< -3 || out>7) return null;
  const along=Math.min(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.max(0,(3.5-out)/dot));
  return {s:(dx+hint.dirX*along)*nz-(dz+hint.dirZ*along)*nx,out,dot};
}

/** On a corner, a drive running squarely into a wall on the other street
 * outweighs which street passes closest. A back alley is not the front. */
export function driveFront(reg,side,hint) {
  if (!hint?.strong || hint.length<5 || hint.edge<.35 || hint.road?.service || !/^(residential|living_street|unclassified)$/.test(hint.road?.cls)) return side;
  const f=reg.frame,[u,v]=f.localDir(hint.dirX,hint.dirZ),i=Math.abs(u)>Math.abs(v)?u>0?0:2:v>0?1:3;
  if (i%2===side%2 || Math.max(Math.abs(u),Math.abs(v))<.9) return side;
  const [nx,nz]=f.dir(...SIDE[i]),ring=reg.ring;
  for (let k=0;k<ring.length;k++) {
    const [x,z]=ring[k],[a,b]=ring[(k+1)%ring.length],len=Math.hypot(a-x,b-z);
    if (len<5 || (b-z)*nx-(a-x)*nz<.94*len) continue;
    const h=approach(hint,a,b,(b-z)/len,(x-a)/len);
    if (h && h.dot>.86 && h.out>-.5 && h.out<4 && h.s>1.3 && h.s<len-1.3) return i;
  }
  return side;
}

// A pinched throat or a car obscuring one end alone cannot rule out a double.
export const singleLane=h=>h.house<=3.3 && h.street<=3.9 && h.edge>.6;

/** Leave room for the jambs and for an entry on at least one side of a lone wall. */
export function bayCentre(len,w,s,lone) {
  const margin=w/2+.5,room=lone?w/2+2.4:margin;
  const low=s<len/2?margin:room,high=len-(s<len/2?room:margin);
  return low>high?null:Math.max(low,Math.min(high,s));
}

export const mainFront=edges=>edges.filter(e=>e.role==='front').sort((a,b)=>b.len-a.len)[0];

/** A footpath that ends at the shop is a better clue than the middle of its
 * frontage. Keep the whole portal, including its cheeks, on the same wall. */
export function shopDoor(p,paths) {
  const box=p.kind==='bigbox',e=mainFront(ringEdges(p.reg.ring,p));
  if (!e || e.len<=(box?14:5)) return null;
  const margin=box?Math.min(e.len*.18,10)+1:Math.min(e.len*.21,4)+.4;
  let s=e.len/2,best=Infinity,path=null;
  for (const q of paths ?? []) {
    if (q.bridge || q.crosswalk || q.sidewalk || q.indoor || q.cls==='cycleway' || !q.points || q.points.length<2) continue;
    if (q.box && p.b && (q.box[0]>p.b.box[2]+5 || q.box[2]<p.b.box[0]-5 || q.box[1]>p.b.box[3]+5 || q.box[3]<p.b.box[1]-5)) continue;
    for (const end of [0,q.points.length-1]) {
      const [x,z]=q.points[end],dx=x-e.b[0],dz=z-e.b[1],out=dx*e.nx+dz*e.nz,t=dx*e.rx+dz*e.rz;
      if (out< -1 || out>3 || t<margin || t>e.len-margin) continue;
      const [a,b]=q.points[end?end-1:1],len=Math.hypot(a-x,b-z),dot=((a-x)*e.nx+(b-z)*e.nz)/(len || 1);
      if (dot<.65) continue;
      const cost=Math.abs(out)+2*(1-dot)+Math.abs(t/e.len-.5);
      if (cost<best) {s=t;best=cost;path=[x,z];}
    }
  }
  const [x,z]=e.at(s);
  return {x,z,dirX:e.nx,dirZ:e.nz,s,path};
}
