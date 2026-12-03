// Outlines of a raster mask: marching squares on a lightly blurred field, then straightened.
import * as clip from './clip.js';

/** Rings (millimetres) around cells whose blurred value passes half. */
export function contour(mask,cols,rows,w,n,step) {
  const soft=new Float32Array(mask.length);
  for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    let s=0,t=0;
    for (let j=-2;j<=2;j++) for (let i=-2;i<=2;i++) {
      const x=k+i,y=r+j,g=[6,4,1][Math.abs(i)]*[6,4,1][Math.abs(j)];
      t+=g;
      if (x>=0 && y>=0 && x<cols && y<rows) s+=mask[y*cols+x]*g;
    }
    soft[r*cols+k]=s/t;
  }
  const at=(k,r)=>k<0 || r<0 || k>=cols || r>=rows?0:soft[r*cols+k];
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
  for (let r=-1;r<rows;r++) for (let k=-1;k<cols;k++) {
    const a=at(k,r)>.5,b=at(k+1,r)>.5,c=at(k+1,r+1)>.5,d=at(k,r+1)>.5,code=(a?1:0)|(b?2:0)|(c?4:0)|(d?8:0);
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

// Pavement edges run straight or bend gently. Each vertex moves to the middle of its neighbours a few
// times (and back out a little, so shapes do not shrink); local, so copies of an edge agree.
function smooth(ring) {
  if (ring.length<12) return ring;
  let p=ring;
  for (let pass=0;pass<8;pass++) {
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
