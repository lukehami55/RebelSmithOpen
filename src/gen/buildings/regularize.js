// Squares up machine-traced outlines. Walls move at most LIMIT metres; a ring
// that cannot be squared within that is returned simplified and flagged.
import {area,cleanRing,edgeDistance,frame,centroid,orientedBox} from './poly.js';

export const LIMIT=.6;
const QUARTER=Math.PI/2;

/** Length-weighted dominant direction modulo 90 degrees, refined on near-aligned edges. */
export function dominantAngle(ring) {
  const edges=[];
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (l>.2) edges.push([Math.atan2(b[1]-a[1],b[0]-a[0]),l]);
  }
  const score=t=>edges.reduce((s,[a,l])=>{
    let d=Math.abs((a-t)%QUARTER);
    d=Math.min(d,QUARTER-d);
    return s+l*Math.max(0,1-d/.3);
  },0);
  let best=0,top=-1;
  for (const [a] of edges) {const s=score(a);if (s>top) {top=s;best=a;}}
  let x=0,y=0;
  for (const [a,l] of edges) {
    let d=(a-best)%QUARTER;
    if (d>QUARTER/2) d-=QUARTER;if (d<-QUARTER/2) d+=QUARTER;
    if (Math.abs(d)<.26) {x+=l*l*Math.cos(d*4);y+=l*l*Math.sin(d*4);}
  }
  return best+Math.atan2(y,x)/4;
}

function simplify(ring,eps) {
  let out=ring.slice();
  for (;;) {
    if (out.length<=4) return out;
    let worst=-1,least=eps;
    for (let i=0;i<out.length;i++) {
      const a=out[(i+out.length-1)%out.length],b=out[(i+1)%out.length],p=out[i];
      const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz) || 1;
      const d=Math.abs((p[0]-a[0])*dz-(p[1]-a[1])*dx)/l;
      if (d<least) {least=d;worst=i;}
    }
    if (worst<0) return out;
    out.splice(worst,1);
  }
}

// Alternating horizontal/vertical runs: {h:boolean, at:coordinate, len}
function toRuns(points) {
  const runs=[],n=points.length;
  for (let i=0;i<n;i++) {
    const a=points[i],b=points[(i+1)%n],du=b[0]-a[0],dv=b[1]-a[1],l=Math.hypot(du,dv);
    if (l<1e-6) continue;
    const h=Math.abs(du)>=Math.abs(dv),last=runs.at(-1),at=h?(a[1]+b[1])/2:(a[0]+b[0])/2;
    if (last && last.h===h) {last.at=(last.at*last.len+at*l)/(last.len+l);last.len+=l;}
    else runs.push({h,at,len:l});
  }
  if (runs.length>1 && runs[0].h===runs.at(-1).h) {
    const last=runs.pop(),first=runs[0];
    first.at=(first.at*first.len+last.at*last.len)/(first.len+last.len);
    first.len+=last.len;
  }
  return runs;
}

function mergeShort(runs,least) {
  for (;;) {
    if (runs.length<=4) return;
    let pick=-1,short=least;
    for (let i=0;i<runs.length;i++) {
      const step=Math.abs(runs[(i+1)%runs.length].at-runs[(i+runs.length-1)%runs.length].at);
      if (step<short) {short=step;pick=i;}
    }
    if (pick<0) return;
    const n=runs.length,a=runs[(pick+n-1)%n],b=runs[(pick+1)%n];
    const merged={h:a.h,len:a.len+b.len,at:(a.at*a.len+b.at*b.len)/(a.len+b.len)};
    const drop=new Set([pick,(pick+1)%n]);
    runs[(pick+n-1)%n]=merged;
    runs.splice(0,n,...runs.filter((_,i)=>!drop.has(i)));
  }
}

// Walls that nearly line up across the plan become one line, which keeps roofs free of slivers.
function align(runs,tolerance) {
  for (const h of [true,false]) {
    const set=runs.filter(r=>r.h===h).sort((a,b)=>a.at-b.at);
    for (let i=0;i<set.length;) {
      let j=i+1,sum=set[i].at*set[i].len,len=set[i].len;
      while (j<set.length && set[j].at-set[i].at<tolerance) {sum+=set[j].at*set[j].len;len+=set[j].len;j++;}
      for (let k=i;k<j;k++) set[k].at=sum/len;
      i=j;
    }
  }
}

function orthogonal(local,least) {
  const runs=toRuns(local);
  if (runs.length<4 || runs.length%2) return null;
  mergeShort(runs,least);
  align(runs,.4);
  if (runs.length<4) return null;
  const ring=runs.map((r,i)=>{
    const p=runs[(i+runs.length-1)%runs.length];
    return r.h?[p.at,r.at]:[r.at,p.at];
  });
  return cleanRing(ring,.01);
}

/** -> {ring (world, positive area), local (building frame), frame, orthogonal, moved} */
export function regularize(outer) {
  const base=simplify(cleanRing(outer),.16);
  const angle=dominantAngle(base),[cx,cz]=centroid(base);
  let f=frame(cx,cz,angle);
  const perimeter=base.reduce((s,p,i)=>s+Math.hypot(p[0]-base[(i+1)%base.length][0],p[1]-base[(i+1)%base.length][1]),0);
  let off=0;
  for (let i=0;i<base.length;i++) {
    const a=base[i],b=base[(i+1)%base.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const t=Math.atan2(b[1]-a[1],b[0]-a[0])-angle,d=Math.abs(t-Math.round(t/QUARTER)*QUARTER);
    if (d>.3) off+=l;
  }
  if (off<perimeter*.24) {
    const local=base.map(p=>f.local(...p));
    for (const least of [.85,.5,.25]) {
      const ring=orthogonal(local,least);
      if (!ring || ring.length<4) continue;
      const moved=Math.max(...ring.map(p=>edgeDistance(p[0],p[1],local)),...local.map(p=>edgeDistance(p[0],p[1],ring)));
      const A=area(ring),B=area(local);
      // Corners of a skewed trace travel further than its walls do.
      if (moved<=LIMIT*1.45 && Math.abs(A-B)<Math.max(5,B*.09)) {
        // The long side becomes local u.
        const w=extentOf(ring);
        if (w[3]-w[1]>w[2]-w[0]) {
          f=frame(cx,cz,angle+QUARTER);
          const turned=ring.map(([u,v])=>[v,-u]);
          return {ring:turned.map(p=>f.world(...p)),local:turned,frame:f,orthogonal:true,moved};
        }
        return {ring:ring.map(p=>f.world(...p)),local:ring,frame:f,orthogonal:true,moved};
      }
    }
  }
  const box=orientedBox(base);
  f=frame(cx,cz,box.angle);
  return {ring:base,local:base.map(p=>f.local(...p)),frame:f,orthogonal:false,moved:0};
}

export function extentOf(ring) {
  const o=[Infinity,Infinity,-Infinity,-Infinity];
  for (const [x,z] of ring) {o[0]=Math.min(o[0],x);o[1]=Math.min(o[1],z);o[2]=Math.max(o[2],x);o[3]=Math.max(o[3],z);}
  return o;
}
