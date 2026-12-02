// Built surfaces are flat. Each pad is an outline and the plane it should lie on; the ground
// stage may blend its height field toward them with applyPads.
import {boundsOf,insideShape,ringDistance} from './geometry.js';

/** Least-squares plane of a height function over a ring, slope-limited: {x,z,y,sx,sz}. */
export function planeOf(height,ring,maxSlope=.02) {
  const [x0,z0,x1,z1]=boundsOf(ring),shape={outer:ring,holes:[]},step=Math.max(1,Math.max(x1-x0,z1-z0)/14),pts=[];
  for (let z=z0;z<=z1;z+=step) for (let x=x0;x<=x1;x+=step) if (insideShape(x,z,shape)) pts.push([x,z,height(x,z)]);
  for (const [x,z] of ring) pts.push([x,z,height(x,z)]);
  const n=pts.length,cx=pts.reduce((s,p)=>s+p[0],0)/n,cz=pts.reduce((s,p)=>s+p[1],0)/n,cy=pts.reduce((s,p)=>s+p[2],0)/n;
  let xx=0,zz=0,xz=0,xy=0,zy=0;
  for (const [x,z,y] of pts) {const a=x-cx,b=z-cz,h=y-cy;xx+=a*a;zz+=b*b;xz+=a*b;xy+=a*h;zy+=b*h;}
  const det=xx*zz-xz*xz;
  let sx=0,sz=0;
  if (Math.abs(det)>1e-6) {sx=(xy*zz-zy*xz)/det;sz=(zy*xx-xy*xz)/det;}
  const slope=Math.hypot(sx,sz),k=slope>maxSlope?maxSlope/slope:1;
  return {x:cx,z:cz,y:cy,sx:sx*k,sz:sz*k};
}
export const planeAt=(p,x,z)=>p.y+p.sx*(x-p.x)+p.sz*(z-p.z);

/** pads: [{outline:{outer,holes}, plane, ease}] -> height function that lies on each plane and eases away outside it. */
export function applyPads(height,pads) {
  if (!pads.length) return height;
  const list=pads.map(p=>({...p,ease:p.ease ?? 3,box:boundsOf(p.outline.outer)})),CELL=16,bins=new Map();
  for (const p of list) for (let j=Math.floor((p.box[1]-p.ease)/CELL);j<=Math.floor((p.box[3]+p.ease)/CELL);j++)
    for (let i=Math.floor((p.box[0]-p.ease)/CELL);i<=Math.floor((p.box[2]+p.ease)/CELL);i++) {const k=`${i},${j}`;if (!bins.has(k)) bins.set(k,[]);bins.get(k).push(p);}
  return (x,z)=>{
    const near=bins.get(`${Math.floor(x/CELL)},${Math.floor(z/CELL)}`),base=height(x,z);
    if (!near) return base;
    let sum=0,weight=0,best=0;
    for (const p of near) {
      if (x<p.box[0]-p.ease || x>p.box[2]+p.ease || z<p.box[1]-p.ease || z>p.box[3]+p.ease) continue;
      const d=insideShape(x,z,{outer:p.outline.outer,holes:[]})?0:ringDistance(x,z,p.outline.outer);
      if (d>=p.ease) continue;
      const t=1-d/p.ease,w=t*t*(3-2*t),q=d===0?1e4:w;
      sum+=planeAt(p.plane,x,z)*q;weight+=q;best=Math.max(best,w);
    }
    return weight?base+(sum/weight-base)*best:base;
  };
}
