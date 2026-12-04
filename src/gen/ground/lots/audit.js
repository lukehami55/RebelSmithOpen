// For tools/look: is a stall outside any lot? Judged from the map alone, so it checks the planner rather than repeating it.
// Bits: 1 on a walk, 2 in a building, pitch or playground, 4 runs on past the end of a mapped lot, 8 no drivable way within 25 m.
import {inside,overlaps} from '../../../data/geography.js';
import {Bins} from './stalls.js';

const MARGIN=1.5,FAR=25;

export function auditStalls(tile,stalls) {
  const v=tile.vectors,lots=v.parkingFar ?? v.parking ?? [],box=tile.padded;
  const inLot=(x,z)=>lots.some(l=>x>l.box[0]-MARGIN && x<l.box[2]+MARGIN && z>l.box[1]-MARGIN && z<l.box[3]+MARGIN &&
    [[0,0],[MARGIN,0],[-MARGIN,0],[0,MARGIN],[0,-MARGIN]].some(([a,b])=>inside(x+a,z+b,l.outer)));
  const solid=[...(v.buildings ?? []).filter(b=>b.outer && !/carport|parking|garage|roof/.test(b.kind ?? '')),...(v.pitches ?? []),...(v.playgrounds ?? [])].filter(b=>overlaps(b.box,box));
  const lines=new Bins(16),ways=new Bins(16);
  for (const p of v.paths ?? []) if (!p.crosswalk && !p.bridge && !p.tunnel && overlaps(p.box,box,4)) segs(p.points,s=>lines.add(s));
  for (const r of v.roads) if (!r.bridge && !r.tunnel && overlaps(r.box,box,FAR)) segs(r.points,s=>ways.add(s));
  const near=(bins,x,z,r)=>{for (const s of bins.near(x,z,r+8)) if (distance(s,x,z)<r) return true;return false;};
  const lotted=stalls.map(p=>inLot(p.x,p.z)),bins=new Bins(8);
  stalls.forEach((p,k)=>bins.add({x:p.x,z:p.z,k}));
  for (const [k,p] of stalls.entries()) {
    let bits=0;
    if (!lotted[k]) {
      if (near(lines,p.x,p.z,1)) bits|=1;
      if (solid.some(b=>p.x>b.box[0] && p.x<b.box[2] && p.z>b.box[1] && p.z<b.box[3] && inside(p.x,p.z,b.outer))) bits|=2;
      for (const q of bins.near(p.x,p.z,p.pitch*1.3)) if (q.k!==k && lotted[q.k] && Math.hypot(q.x-p.x,q.z-p.z)<p.pitch*1.3 && Math.abs(stalls[q.k].fx*p.fx+stalls[q.k].fz*p.fz)>.9) {bits|=4;break;}
      if (!near(ways,p.x-p.fx*(p.depth/2+3),p.z-p.fz*(p.depth/2+3),FAR)) bits|=8;
    }
    p.audit=bits;
  }
}

function segs(points,add) {
  for (let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],l=Math.hypot(bx-ax,bz-az);
    // Pieces short enough that the bins find them by their middle.
    const n=Math.max(1,Math.ceil(l/8));
    for (let k=0;k<n;k++) {const a=k/n,b=(k+1)/n;add({ax:ax+(bx-ax)*a,az:az+(bz-az)*a,bx:ax+(bx-ax)*b,bz:az+(bz-az)*b,x:ax+(bx-ax)*(a+b)/2,z:az+(bz-az)*(a+b)/2});}
  }
}
function distance({ax,az,bx,bz},x,z) {
  const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz || 1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l));
  return Math.hypot(ax+dx*t-x,az+dz*t-z);
}
