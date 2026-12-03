// Cells of a raster to smooth outlines: the boundary is walked edge by edge, then rounded.
import {ringArea} from '../recreation/geometry.js';

/** cells: indices into a cols-wide grid. -> [{outer,holes}] in world metres. `r` is how far corners are rounded, in metres. */
export function cellShapes(cells,{cols,step,origin},r=1) {
  const set=new Set(cells),next=new Map(),put=(a,b)=>{if (!next.has(a)) next.set(a,[]);next.get(a).push(b);};
  // Lattice corners, keyed on a grid one wider than the raster. Each border edge keeps its cell on the same side.
  const w=cols+1,key=(i,j)=>j*w+i;
  for (const o of cells) {
    const i=o%cols,j=(o-i)/cols;
    if (!set.has(o-cols)) put(key(i,j),key(i+1,j));
    if (i===cols-1 || !set.has(o+1)) put(key(i+1,j),key(i+1,j+1));
    if (!set.has(o+cols)) put(key(i+1,j+1),key(i,j+1));
    if (i===0 || !set.has(o-1)) put(key(i,j+1),key(i,j));
  }
  const rings=[];
  while (next.size) {
    const [start]=next.keys(),ring=[];
    let at=start,from=null;
    for (let guard=0;guard<1e6;guard++) {
      const list=next.get(at);
      if (!list) break;
      // Where two corners touch, turn right: diagonal neighbours stay apart.
      let k=0;
      if (list.length>1 && from!==null) {
        const d=[at%w-from%w,Math.floor(at/w)-Math.floor(from/w)];
        k=list.findIndex(q=>{const e=[q%w-at%w,Math.floor(q/w)-Math.floor(at/w)];return e[0]===-d[1] && e[1]===d[0];});
        if (k<0) k=0;
      }
      const to=list.splice(k,1)[0];
      if (!list.length) next.delete(at);
      ring.push([origin[0]+at%w*step,origin[1]+Math.floor(at/w)*step]);
      from=at;at=to;
      if (at===start) break;
    }
    if (ring.length>=4) rings.push(round(ring,r,step));
  }
  const outers=rings.filter(q=>ringArea(q)>0 || rings.length===1),holes=rings.filter(q=>!outers.includes(q));
  return outers.map(outer=>({outer,holes:holes.filter(h=>inside(h[0],outer))}));
}

/** Moving average along the ring, then every redundant point dropped. */
export function round(ring,r,step=1) {
  const n=ring.length,k=Math.max(1,Math.min(Math.floor(n/5),Math.round(r*1.6/step)));
  let out=ring;
  for (let pass=0;pass<2;pass++) out=out.map((_,i)=>{
    let x=0,z=0;
    for (let q=-k;q<=k;q++) {const p=out[(i+q+n*4)%n];x+=p[0];z+=p[1];}
    return [x/(2*k+1),z/(2*k+1)];
  });
  return simplify(out,.12+r*.05);
}
export function simplify(ring,tolerance) {
  const keep=[],n=ring.length,step=(a,b)=>{
    // Farthest point from the chord a..b.
    let best=-1,far=tolerance;
    const p=ring[a%n],q=ring[b%n],dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz) || 1;
    for (let i=a+1;i<b;i++) {const c=ring[i%n],d=Math.hypot(dx,dz)<1e-9?Math.hypot(c[0]-p[0],c[1]-p[1]):Math.abs(dx*(c[1]-p[1])-dz*(c[0]-p[0]))/l;if (d>far) {far=d;best=i;}}
    if (best>=0) {step(a,best);step(best,b);} else keep.push(p);
  };
  const half=n>>1;
  step(0,half);step(half,n);
  return keep.length>=3?keep:ring;
}
/** Corner cutting for coarse mapped outlines: twice round, sharp corners of real boxes kept. */
export function soften(ring,passes=2,keepAngle=null) {
  let r=ring;
  for (let pass=0;pass<passes && r.length<160;pass++) r=r.flatMap((p,i)=>{
    const a=r[(i+r.length-1)%r.length],b=r[(i+1)%r.length];
    if (keepAngle!==null) {
      const u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]],c=(u[0]*v[0]+u[1]*v[1])/(Math.hypot(...u)*Math.hypot(...v) || 1);
      if (c<keepAngle) return [p];
    }
    return [[p[0]+(a[0]-p[0])*.25,p[1]+(a[1]-p[1])*.25],[p[0]+(b[0]-p[0])*.25,p[1]+(b[1]-p[1])*.25]];
  });
  return r;
}
function inside([x,z],ring) {
  let r=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [a,b]=ring[i],[c,d]=ring[j];if ((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a) r=!r;}
  return r;
}
