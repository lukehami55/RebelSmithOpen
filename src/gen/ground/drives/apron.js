// Where a private drive meets the street: its apron is cut to the kerb line that is really there (straight, curved or a
// turning bulb), at whatever angle the drive comes, with wings that the kerb comes down along.
import {SCALE} from '../clip.js';

const BIN=8;
/** The outline of a paved region, for casting lines at it. */
export class Outline {
  constructor(region) {
    this.bins=new Map();
    for (const ring of region) for (let i=0;i<ring.length;i++) {
      const a=ring[i],b=ring[(i+1)%ring.length],s=[a.X/SCALE,a.Y/SCALE,b.X/SCALE,b.Y/SCALE];
      const x0=Math.floor(Math.min(s[0],s[2])/BIN),x1=Math.floor(Math.max(s[0],s[2])/BIN),z0=Math.floor(Math.min(s[1],s[3])/BIN),z1=Math.floor(Math.max(s[1],s[3])/BIN);
      for (let z=z0;z<=z1;z++) for (let x=x0;x<=x1;x++) {
        const k=x*65536+z,list=this.bins.get(k);
        if (list) list.push(s);else this.bins.set(k,[s]);
      }
    }
  }
  /** First place where a line from a to b comes onto the region: {x,z,t (0..1), tx,tz along the outline} or null. */
  enter([ax,az],[bx,bz]) {
    const dx=bx-ax,dz=bz-az,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/(BIN*.5))),seen=new Set();
    let best=null;
    for (let k=0;k<=n;k++) {
      const cx=Math.floor((ax+dx*k/n)/BIN),cz=Math.floor((az+dz*k/n)/BIN);
      for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) {
        const key=(cx+i)*65536+cz+j;
        if (seen.has(key)) continue;
        seen.add(key);
        for (const [px,pz,qx,qz] of this.bins.get(key) ?? []) {
          const ex=qx-px,ez=qz-pz,d=dx*ez-dz*ex;
          // Outward of a segment is (ez,-ex): coming in, the line runs against it.
          if (d>=-1e-9) continue;
          const t=((px-ax)*ez-(pz-az)*ex)/d,u=((px-ax)*dz-(pz-az)*dx)/d;
          if (t<0 || t>1 || u<0 || u>1 || best && best.t<=t) continue;
          const l=Math.hypot(ex,ez) || 1;
          best={x:ax+dx*t,z:az+dz*t,t,tx:ex/l,tz:ez/l};
        }
      }
    }
    return best;
  }
  /** Direction of the outline about a point, over a metre or two: a bulb drawn as short pieces has one. */
  along(x,z,tx,tz,reach=1.6) {
    let sx=tx*.01,sz=tz*.01;
    for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) for (const [px,pz,qx,qz] of this.bins.get((Math.floor(x/BIN)+i)*65536+Math.floor(z/BIN)+j) ?? []) {
      const ex=qx-px,ez=qz-pz,l2=ex*ex+ez*ez;
      if (l2<1e-8) continue;
      const t=Math.max(0,Math.min(1,((x-px)*ex+(z-pz)*ez)/l2)),d=Math.hypot(px+ex*t-x,pz+ez*t-z);
      if (d>reach || ex*tx+ez*tz<0) continue;
      const w=(1-d/reach)*Math.min(1,reach/Math.sqrt(l2));
      sx+=ex*w;sz+=ez*w;
    }
    const l=Math.hypot(sx,sz) || 1;
    return [sx/l,sz/l];
  }
}

/**
 * The apron at a mouth. x,z: where the middle of the drive meets the kerb line; ux,uz: the way out to the street; tx,tz: along the kerb.
 * -> {ring (the apron, run on under the pavement), opening (what the kerb is lowered for), depth}
 */
export function apronAt({x,z,ux,uz,tx,tz,width,wing=1.1,depth=1.7,under=1.3}) {
  // Sides of the drive, where they come to the kerb line.
  const cross=ux*tz-uz*tx,k=Math.abs(cross)<.35?Math.sign(cross || 1)*.35:cross,h=width/2;
  const side=s=>{const o=s*h/k;return {m:[x+tx*o,z+tz*o],o:Math.sign(o)};};
  const edge=s=>{
    const {m,o}=side(s),p=[m[0]-ux*depth,m[1]-uz*depth],q=[m[0]+tx*o*wing,m[1]+tz*o*wing],out=[];
    for (let i=0;i<=5;i++) {const t=i/5,v=1-t;out.push([p[0]*v*v+2*m[0]*v*t+q[0]*t*t,p[1]*v*v+2*m[1]*v*t+q[1]*t*t]);}
    out.push([q[0]+ux*under,q[1]+uz*under]);
    return out;
  };
  const open=s=>{const {m,o}=side(s),e=[m[0]+tx*o*.12,m[1]+tz*o*.12];return [[e[0]-ux*(depth+.6),e[1]-uz*(depth+.6)],[e[0]+ux*under,e[1]+uz*under]];};
  const [l0,l1]=open(-1),[r0,r1]=open(1);
  return {ring:[...edge(-1),...edge(1).reverse()],opening:[l0,l1,r1,r0],depth};
}
