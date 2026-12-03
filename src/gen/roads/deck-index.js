// Every deck's surface with the stretch of street behind each abutment, in a grid: where a point lies on each, quickly.
import {lengthOf,pointAt} from '../../core/line.js';

const CELL=12,BESIDE=10;

/** extension(edge,end) -> {line,list}; yAt(edge,s). reach(edge): how far from its middle a deck's surface counts. */
export function deckIndex(edges,{extension,yAt,reach}) {
  const cells=new Map(),records=new Map(),list=[];
  for (const edge of edges) {
    const pts=[],total=lengthOf(edge.points),cuts=[0];
    let run=0;
    for (let i=1;i<edge.points.length;i++) {run+=Math.hypot(edge.points[i][0]-edge.points[i-1][0],edge.points[i][1]-edge.points[i-1][1]);cuts.push(run);}
    const n=Math.max(1,Math.round(total/4));
    for (let k=1;k<n;k++) cuts.push(total*k/n);
    cuts.sort((a,b)=>a-b);
    const ext=end=>(extension(edge,end)?.list ?? []).map((p,i)=>({p:extension(edge,end).line[i] ?? null,s:p.s,y:p.y})).filter(q=>q.p && q.s>.02);
    for (const q of ext('a').reverse()) pts.push([q.p[0],q.p[1],-q.s,q.y]);
    let last=-1;
    for (const s of cuts) {
      if (s-last<.02) continue;
      const p=pointAt(edge.points,Math.min(total,Math.max(1e-6,s)));
      pts.push([p.x,p.z,s*(edge.length/(total || 1)),yAt(edge,s*(edge.length/(total || 1)))]);
      last=s;
    }
    for (const q of ext('b')) pts.push([q.p[0],q.p[1],edge.length+q.s,q.y]);
    const r={edge,k:list.length,pts,d:0,s:0,y:0,dx:1,dz:0,at:-1};
    records.set(edge,r);list.push(r);
    const R=Math.max(reach(edge),edge.half+(edge.middle ?? 0)+BESIDE)+1;
    for (let i=1;i<pts.length;i++) {
      const [a,b]=[pts[i-1],pts[i]];
      for (let z=Math.floor((Math.min(a[1],b[1])-R)/CELL);z<=Math.floor((Math.max(a[1],b[1])+R)/CELL);z++) for (let x=Math.floor((Math.min(a[0],b[0])-R)/CELL);x<=Math.floor((Math.max(a[0],b[0])+R)/CELL);x++) {
        const key=x*100003+z,held=cells.get(key);
        if (held) held.push(r,i);else cells.set(key,[r,i]);
      }
    }
  }
  let X=NaN,Z=NaN,found=[],stamp=0;
  /** Records near a point, each with d, side (1 right), s (below 0 and past its length on the streets behind), y, dx, dz. Valid until the next call. */
  const at=(x,z)=>{
    if (x===X && z===Z) return found;
    X=x;Z=z;found=[];stamp++;
    const held=cells.get(Math.floor(x/CELL)*100003+Math.floor(z/CELL));
    if (!held) return found;
    for (let k=0;k<held.length;k+=2) {
      const r=held[k],i=held[k+1],a=r.pts[i-1],b=r.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz || 1e-9,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l2)),ex=x-a[0]-dx*t,ez=z-a[1]-dz*t,d=ex*ex+ez*ez;
      if (r.at!==stamp) {r.at=stamp;r.d=Infinity;found.push(r);}
      if (d<r.d) {r.d=d;r.side=ez*dx-ex*dz>0?1:-1;r.s=a[2]+(b[2]-a[2])*t;r.y=a[3]+(b[3]-a[3])*t;r.i=i;}
    }
    for (const r of found) {
      const a=r.pts[r.i-1],b=r.pts[r.i],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;
      r.d=Math.sqrt(r.d);r.dx=(b[0]-a[0])/l;r.dz=(b[1]-a[1])/l;
    }
    return found;
  };
  return {at,records,stamp:()=>stamp};
}
