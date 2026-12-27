// Built surfaces are flat. Each pad is an outline and the plane it should lie on; the ground
// stage may blend its height field toward them with applyPads.
import {boundsOf,insideShape,meet,ringDistance} from './geometry.js';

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

// A synthetic field can extend beyond the elevation halo of the tile
// containing one goal. Fit the same patch on both sides of every seam.
// Reject steep ground and irregular cuts rather than levelling a hillside.
export function turfPad(tile,outline) {
  const [w,n,e,s]=tile.bounds,[left,top]=tile.padded,box=boundsOf(outline.outer);
  const span=(lo,hi,origin,step,halo)=>{
    const last=origin+step*Math.floor((hi+14-origin)/step);
    const first=origin+step*Math.floor((lo-14-origin)/step);
    return [Math.max(lo,last-halo+2),Math.min(hi,first+step+halo-2)];
  };
  const [x0,x1]=span(box[0],box[2],w,e-w,w-left),[z0,z1]=span(box[1],box[3],n,s-n,n-top);
  if (x1-x0<12 || z1-z0<12) return [];
  const sample=meet(outline,{outer:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],holes:[]});
  if (sample.length!==1) return [];
  // The stands and banks outside the touchlines can bleed into the
  // survey at the corners. Fit the middle, but also bound the cut or
  // fill at the outside of the shared sample.
  const rim=sample[0].outer;
  if (rim.length!==4 || outline.holes?.length) return [];
  const cx=rim.reduce((sum,p)=>sum+p[0],0)/4,cz=rim.reduce((sum,p)=>sum+p[1],0)/4;
  const ring=rim.map(([x,z])=>[cx+(x-cx)*.64,cz+(z-cz)*.64]);
  const plane=planeOf(tile.rawHeight,ring,.013);
  const error=([x,z])=>Math.abs(planeAt(plane,x,z)-tile.rawHeight(x,z));
  if (!Number.isFinite(plane.y) || ring.some(p=>error(p)>.45) || rim.some(p=>error(p)>2.25)) return [];
  return [{outline,plane,ease:9}];
}
