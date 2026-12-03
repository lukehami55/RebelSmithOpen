import {frame} from '../buildings/poly.js';
import {bounds} from './geometry.js';

// A mapped generator can cover several bays with service aisles between them.
// Sample its extent on the world lattice; zero means outside or unphotographed.
export function readSolarBlocks(im,site,p) {
  if (!im) return [];
  const step=.8,shape=site.outer,loops=[shape,...(site.holes ?? [])];
  const [w,n,e,s]=site.box,x0=Math.floor(w/step)*step,z0=Math.floor(n/step)*step;
  const nx=Math.ceil((e-x0)/step)+2,nz=Math.ceil((s-z0)/step)+2;
  const tone=new Uint8Array(nx*nz),hist=new Uint32Array(256),scratch=[];
  let count=0;
  for (let j=0;j<nz;j++) {
    const z=z0+j*step,spans=[];
    for (const ring of loops) for (let a=0,b=ring.length-1;a<ring.length;b=a++) {
      const A=ring[a],B=ring[b];
      if ((A[1]>z)!==(B[1]>z)) spans.push(A[0]+(B[0]-A[0])*(z-A[1])/(B[1]-A[1]));
    }
    spans.sort((a,b)=>a-b);
    for (let k=1;k<spans.length;k+=2) {
      const end=Math.ceil((spans[k]-x0)/step);
      for (let i=Math.ceil((spans[k-1]-x0)/step);i<end;i++) {
        const c=im.color(x0+i*step,z,scratch);if (!c) continue;
        const l=Math.max(1,Math.round((c[0]+2*c[1]+c[2])/4));
        tone[j*nx+i]=l;hist[l]++;count++;
      }
    }
  }
  if (count<12) return [];
  const quantile=q=>{let sum=0;for (let i=0;i<256;i++) if ((sum+=hist[i])>=count*q) return i;};
  const mid=quantile(.5),upper=quantile(.94),cut=Math.min(upper,mid+Math.max(18,(upper-mid)*.58));
  let C=0,S=0,X=0,Y=0,energy=0;
  for (let j=1;j<nz-1;j+=2) for (let i=1;i<nx-1;i+=2) {
    const k=j*nx+i,nw=tone[k-nx-1],ne=tone[k-nx+1],sw=tone[k+nx-1],se=tone[k+nx+1];
    if (!tone[k] || !nw || !ne || !sw || !se || !tone[k-1] || !tone[k+1] || !tone[k-nx] || !tone[k+nx]) continue;
    const a=ne+se-nw-sw+2*(tone[k+1]-tone[k-1]),b=sw+se-nw-ne+2*(tone[k+nx]-tone[k-nx]);
    const power=a*a+b*b;if (power<16) continue;
    const u=a*a-b*b,v=2*a*b;X+=(u*u-v*v)/power;Y+=2*u*v/power;
    if (tone[k]<=cut) {C+=u;S+=v;energy+=power;}
  }
  let angle=Math.hypot(C,S)>energy*.08?Math.atan2(S,C)/2+Math.PI/2:p.reg.angle;
  if (Math.hypot(X,Y)>energy*.18) {
    const axis=Math.atan2(Y,X)/4;angle=axis+Math.round((angle-axis)/(Math.PI/2))*Math.PI/2;
  }
  const f=frame(p.reg.cx,p.reg.cz,angle),[u0,v0,u1,v1]=bounds(shape.map(q=>f.local(...q))),out=[];
  const cell=1.1,depth=3.5,pitch=4.1;
  for (let v=v0+depth/2;v<v1;v+=pitch) {
    let start=null;
    for (let u=u0+cell/2;u<=u1+cell;u+=cell) {
      let dark=0,valid=u<u1;
      for (let vj=-1;valid && vj<=1;vj++) {
        const V=v+vj*1.4,i=Math.round((f.cx+u*f.c-V*f.s-x0)/step),j=Math.round((f.cz+u*f.s+V*f.c-z0)/step);
        const l=i>=0 && i<nx && j>=0 && j<nz?tone[j*nx+i]:0;
        valid=l>0;if (l && l<=cut) dark++;
      }
      valid=valid && dark>=2;
      if (valid && start==null) start=u-cell/2;
      if (valid || start==null) continue;
      const length=u-cell/2-start,count=Math.ceil(length/26);
      if (length>5.4) for (let k=0;k<count;k++) {
        const W=length/count,[x,z]=f.world(start+(k+.5)*W,v);
        out.push({type:'solar',block:true,x,z,w:W-.12,d:depth,angle,cols:W>16?24:W>7.7?12:6,blue:false,confidence:.97});
      }
      start=null;
    }
  }
  return out;
}
