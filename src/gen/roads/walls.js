// Where walls stand along streets.
import {samples} from '../../core/line.js';

const CELL=24,REACH=12;
/** Solid outlines at street level, in bins: query(x,z) -> {d (negative inside), nx, nz (away from the wall)} or null. */
export function wallIndex(outlines) {
  const bins=new Map(),put=(k,e)=>{const l=bins.get(k);if (l) l.push(e);else bins.set(k,[e]);};
  outlines.forEach(ring=>{
    const box=ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]),shape={ring,box};
    for (let j=Math.floor((box[1]-REACH)/CELL);j<=Math.floor((box[3]+REACH)/CELL);j++) for (let i=Math.floor((box[0]-REACH)/CELL);i<=Math.floor((box[2]+REACH)/CELL);i++) put(`${i},${j}`,shape);
  });
  return (x,z)=>{
    let best=null;
    for (const {ring,box} of bins.get(`${Math.floor(x/CELL)},${Math.floor(z/CELL)}`) ?? []) {
      if (x<box[0]-REACH || z<box[1]-REACH || x>box[2]+REACH || z>box[3]+REACH) continue;
      let inside=false,d=Infinity,nx=0,nz=0;
      for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const [ax,az]=ring[j],[bx,bz]=ring[i];
        if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
        const ux=bx-ax,uz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz || 1))),px=x-ax-ux*t,pz=z-az-uz*t,l=Math.hypot(px,pz);
        if (l<d) {d=l;if (l>1e-4) {nx=px/l;nz=pz/l;} else {const m=Math.hypot(ux,uz) || 1;nx=uz/m;nz=-ux/m;}}
      }
      const signed=inside?-d:d;
      if (inside) {nx=-nx;nz=-nz;}
      if (d<REACH || inside) if (!best || signed<best.d) best={d:signed,nx,nz};
    }
    return best;
  };
}

const indexes=new WeakMap();
/** Half width the walls beside a street allow (Infinity where none are near). buildings: [{outer,area}] known all along it. */
export function wallRoom(points,buildings) {
  if (!buildings?.length) return Infinity;
  if (!indexes.has(buildings)) indexes.set(buildings,wallIndex(buildings.filter(b=>b.outer && b.solid).map(b=>b.outer)));
  const wall=indexes.get(buildings),near=[];
  for (const p of samples(points,3)) {const q=wall(p.x,p.z);if (q && q.d>2.4) near.push(q.d);}
  if (near.length<3) return Infinity;
  near.sort((a,b)=>a-b);
  return near[Math.max(1,Math.floor(near.length*.08))]-.4;
}
