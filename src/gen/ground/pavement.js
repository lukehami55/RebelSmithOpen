// Finds unmapped lots: paved-looking ground that can be reached from a mapped
// service road or aisle without leaving pavement. Support is under the 64 m
// halo, so adjoining tiles find the same outline.
import {createGrid,distanceTo} from './raster.js';
import * as clip from './clip.js';

const REACH=52;

/** Pavement statistics from the streets this tile knows about. */
function calibrate(imagery,streets,codes) {
  const ndvi=[],c=[0,0,0],lum=[];
  const {bounds:[w,n],step,cols,rows}=codes;
  for (let r=2;r<rows;r+=3) for (let k=2;k<cols;k+=3) {
    if (!streets[r*cols+k]) continue;
    const x=w+(k+.5)*step,z=n+(r+.5)*step,v=imagery.ndvi(x,z);
    if (v==null || !imagery.color(x,z,c)) continue;
    ndvi.push(v);lum.push((c[0]+c[1]+c[2])/3);
  }
  if (ndvi.length<40) return {ndvi:.0,spread:.06,lum:135};
  ndvi.sort((a,b)=>a-b);lum.sort((a,b)=>a-b);
  // Crowns hang over streets, so read the low side of the distribution.
  return {ndvi:ndvi[Math.floor(ndvi.length*.35)],spread:.06,lum:lum[Math.floor(lum.length/2)]};
}

/**
 * blocked: Uint8 grid (1 m) of streets, buildings and water; seeds: Uint8 grid of service pavement.
 * Returns a region (rings) or [].
 */
export function detectPavement(tile,blocked,seeds,streets) {
  const {imagery}=tile;
  if (!imagery) return [];
  const {cols,rows,step,bounds:[w,n]}=blocked,c=[0,0,0];
  const cal=calibrate(imagery,streets.data,streets);
  const paved=new Uint8Array(cols*rows);
  for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
    const i=r*cols+k;
    if (blocked.data[i]) continue;
    const x=w+(k+.5)*step,z=n+(r+.5)*step,v=imagery.ndvi(x,z);
    if (v==null || !imagery.color(x,z,c)) continue;
    const max=Math.max(c[0],c[1],c[2]),min=Math.min(c[0],c[1],c[2]);
    const chroma=(max-min)/Math.max(30,max),warm=(c[0]-c[2])/Math.max(30,max);
    const grey=v<cal.ndvi+.075 && chroma<.2 && warm<.17;
    // Painted stalls and cars are bright or coloured; let them through when infrared is low.
    const car=v<cal.ndvi+.02 && warm<.12;
    if (grey || car) paved[i]=1;
  }
  // Close car-sized holes, then remove thin strips.
  const grid={...blocked,data:paved};
  const grow=(source,radius,value)=>{
    const d=distanceTo({...grid,data:source},v=>v===value);
    return d.data;
  };
  let d=grow(paved,1.6,1);
  const closed=Uint8Array.from(d,(v,i)=>v<=1.5 && !blocked.data[i]?1:0);
  d=grow(closed,1,0);
  let core=Uint8Array.from(d,v=>v>2.4?1:0);
  // Geodesic flood from service pavement through the core.
  const dist=new Float32Array(cols*rows).fill(Infinity);
  let front=[];
  for (let i=0;i<dist.length;i++) if (seeds.data[i]) {dist[i]=0;front.push(i);}
  for (let s=1;s<=REACH/step && front.length;s++) {
    const next=[];
    for (const i of front) {
      const x=i%cols;
      for (const j of [x>0?i-1:-1,x<cols-1?i+1:-1,i-cols,i+cols]) {
        if (j<0 || j>=dist.length || dist[j]!==Infinity || !(core[j] || seeds.data[j])) continue;
        dist[j]=s;
        next.push(j);
      }
    }
    front=next;
  }
  const reached=Uint8Array.from(core,(v,i)=>v && dist[i]<Infinity && !seeds.data[i]?1:0);
  d=grow(reached,2.4,1);
  const mask=Float32Array.from(d,(v,i)=>v<=2.6 && closed[i]?1:0);
  // Nothing to gain from tiny leftovers.
  return clip.dropSmall(contour(mask,cols,rows,w,n,step),120);
}

/** Marching squares on a blurred mask, returned as a clean region. */
function contour(mask,cols,rows,w,n,step) {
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
    if (ring.length>5) rings.push(clip.toRing(ring));
  }
  // Holes wind opposite, so non-zero union keeps them; then straighten the stairs.
  const region=clip.union(rings);
  return clip.clean(clip.offset(clip.offset(clip.clean(region,.45),-.8),.8),.35);
}
