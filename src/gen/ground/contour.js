// Outlines of a raster mask: marching squares on a lightly blurred field, then straightened.
import * as clip from './clip.js';

/** Rings (millimetres) around cells whose blurred value passes half. */
export function contour(mask,cols,rows,w,n,step) {
  // Blurred over five cells each way; beyond the grid nothing. A margin of one cell all round keeps the corners simple.
  const C=cols+2,soft=new Float32Array(C*(rows+2)),line=new Float64Array(cols+4),sum=new Float64Array(cols),G=[1,4,6,4,1];
  const across=new Float64Array(cols*5),ready=new Int32Array(5).fill(-9),live=new Uint8Array(rows);
  for (let r=0;r<rows;r++) for (let k=0,o=r*cols;k<cols;k++,o++) if (mask[o]) {live[r]=1;break;}
  const blurRow=r=>{
    const slot=r%5,at=slot*cols;
    if (ready[slot]===r) return at;
    ready[slot]=r;
    for (let k=0;k<cols;k++) line[k+2]=mask[r*cols+k];
    for (let k=0;k<cols;k++) across[at+k]=line[k]+line[k+1]*4+line[k+2]*6+line[k+3]*4+line[k+4];
    return at;
  };
  for (let r=0;r<rows;r++) {
    let any=false;
    sum.fill(0);
    for (let j=-2;j<=2;j++) {
      const y=r+j;
      if (y<0 || y>=rows || !live[y]) continue;
      any=true;
      const at=blurRow(y),g=G[j+2];
      for (let k=0;k<cols;k++) sum[k]+=across[at+k]*g;
    }
    if (any) for (let k=0,o=(r+1)*C+1;k<cols;k++,o++) soft[o]=sum[k]/256;
  }
  const at=(k,r)=>soft[(r+1)*C+k+1];
  const next=new Map(),points=new Map();
  const id=(k,r,h)=>(r+1)*(cols+3)*2+(k+1)*2+h;
  const node=(k,r,horizontal)=>{
    const key=id(k,r,horizontal);
    if (!points.has(key)) {
      const a=at(k,r),b=horizontal?at(k+1,r):at(k,r+1),t=(.5-a)/(b-a);
      points.set(key,[w+(k+.5+(horizontal?t:0))*step,n+(r+.5+(horizontal?0:t))*step]);
    }
    return key;
  };
  const link=(a,b)=>next.set(a,b);
  for (let r=-1;r<rows;r++) for (let k=-1,o=(r+1)*C,p=o+C;k<cols;k++,o++,p++) {
    const code=(soft[o]>.5?1:0)|(soft[o+1]>.5?2:0)|(soft[p+1]>.5?4:0)|(soft[p]>.5?8:0);
    if (!code || code===15) continue;
    const T=()=>node(k,r,1),B=()=>node(k,r+1,1),L=()=>node(k,r,0),R=()=>node(k+1,r,0);
    switch (code) {
      case 1:link(L(),T());break;case 2:link(T(),R());break;case 3:link(L(),R());break;case 4:link(R(),B());break;
      case 5:link(L(),T());link(R(),B());break;case 6:link(T(),B());break;case 7:link(L(),B());break;case 8:link(B(),L());break;
      case 9:link(B(),T());break;case 10:link(T(),R());link(B(),L());break;case 11:link(B(),R());break;case 12:link(R(),L());break;
      case 13:link(R(),T());break;case 14:link(T(),L());break;
    }
  }
  const rings=[],used=new Set();
  for (const start of next.keys()) {
    if (used.has(start)) continue;
    const ring=[];
    for (let key=start;key!==undefined && !used.has(key);key=next.get(key)) {used.add(key);ring.push(points.get(key));}
    if (ring.length>5) rings.push(clip.toRing(smooth(ring)));
  }
  return rings;
}

// Pavement edges run straight, bend gently, or turn a corner; pixels do none of these. Each metre of edge takes the direction
// of the stretch round it, listening only to neighbours that run much the same way, so corners stay. Then the edge is drawn
// to follow. All of it reaches some 40 m, so copies of an edge agree.
const SPACING=1,NEAR=14,SOFT=5.5,TURN=.42;
export function smooth(ring) {
  let length=0;
  ring.forEach((p,i)=>{const q=ring[(i+1)%ring.length];length+=Math.hypot(q[0]-p[0],q[1]-p[1]);});
  const n=Math.round(length/SPACING);
  if (n<12) return ring;
  // The stairs of the raster go first.
  let p=taubin(even(ring,n,length),6);
  let dir=directionsOf(p);
  for (let pass=0;pass<3;pass++) {
    const next=new Float64Array(n);
    for (let i=0;i<n;i++) {
      const own=dir[i];
      let sum=0,total=0;
      for (let k=-NEAR,j=((i-NEAR)%n+n)%n;k<=NEAR;k++,j=j+1===n?0:j+1) {
        const d=wrap(dir[j]-own),g=Math.exp(-k*k/(2*SOFT*SOFT)-d*d/(2*TURN*TURN));
        sum+=d*g;total+=g;
      }
      next[i]=own+sum/total;
    }
    dir=next;
  }
  // Each point moves onto the two directions that meet at it.
  const X=new Float64Array(n),Z=new Float64Array(n),U=new Float64Array(n),V=new Float64Array(n),sx=new Float64Array(n),sz=new Float64Array(n);
  for (let i=0;i<n;i++) {X[i]=p[i][0];Z[i]=p[i][1];sx[i]=-Math.sin(dir[i]);sz[i]=Math.cos(dir[i]);}
  for (let pass=0;pass<14;pass++) {
    U.set(X);V.set(Z);
    for (let i=0;i<n;i++) {
      const j=i+1===n?0:i+1,nx=sx[i],nz=sz[i],off=((X[j]-X[i])*nx+(Z[j]-Z[i])*nz)*.25;
      U[i]+=nx*off;V[i]+=nz*off;
      U[j]-=nx*off;V[j]-=nz*off;
    }
    X.set(U);Z.set(V);
  }
  p=Array.from(X,(x,i)=>[x,Z[i]]);
  // Points along a straight say nothing.
  return p.filter((q,i)=>{
    const a=p[(i+n-1)%n],b=p[(i+1)%n];
    return i%6===0 || Math.abs(wrap(Math.atan2(b[1]-q[1],b[0]-q[0])-Math.atan2(q[1]-a[1],q[0]-a[0])))>.02;
  });
}
const wrap=a=>a-Math.PI*2*Math.round(a/(Math.PI*2));
const directionsOf=p=>Float64Array.from(p,(q,i)=>{const b=p[(i+1)%p.length];return Math.atan2(b[1]-q[1],b[0]-q[0]);});
function even(ring,n,length) {
  const out=[],step=length/n;
  let k=0,from=0,seg=Math.hypot(ring[1][0]-ring[0][0],ring[1][1]-ring[0][1]);
  for (let i=0;i<n;i++) {
    const s=i*step;
    while (s>from+seg && k<ring.length-1) {
      from+=seg;k++;
      const a=ring[k],b=ring[(k+1)%ring.length];
      seg=Math.hypot(b[0]-a[0],b[1]-a[1]);
    }
    const a=ring[k],b=ring[(k+1)%ring.length],t=seg?(s-from)/seg:0;
    out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
  }
  return out;
}
function taubin(p,passes) {
  for (let pass=0;pass<passes;pass++) {
    const k=pass%2?-.53:.5,n=p.length;
    p=p.map((q,i)=>{
      const a=p[(i+n-2)%n],b=p[(i+n-1)%n],c=p[(i+1)%n],d=p[(i+2)%n];
      const mx=(a[0]+b[0]*2+c[0]*2+d[0])/6,mz=(a[1]+b[1]*2+c[1]*2+d[1])/6;
      return [q[0]+(mx-q[0])*k,q[1]+(mz-q[1])*k];
    });
  }
  return p;
}

/** Holes wind opposite, so a non-zero union keeps them; then the stairs are straightened. */
export function regionOfMask(rings) {
  const region=clip.union(rings);
  return clip.clean(clip.offset(clip.offset(clip.clean(region,.3),-.8),.8),.3);
}
