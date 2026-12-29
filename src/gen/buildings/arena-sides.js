// Which walls of an arena face people. A wall is judged with what lies before it: a street with walks, a walk that ends at it, an open place;
// or an alley, a yard and its service drive. One long curve is one side, so what speaks for a part of it speaks for the parts beside it.
import {inside} from './poly.js';

const STREET=/^(trunk|primary|secondary|tertiary|residential|unclassified|living_street|pedestrian)$/,MINOR=/^(service|track|unknown)$/,STEP=5,REACH=66;
const BIG={trunk:.8,primary:1.15,secondary:1.1,tertiary:1,unclassified:.9,residential:.9,living_street:1,pedestrian:1.2};
/** How far along a ray from (x,z) a line is crossed, or Infinity. */
const crossed=(x,z,nx,nz,p,q)=>{const ux=q[0]-p[0],uz=q[1]-p[1],D=nx*uz-nz*ux;if (Math.abs(D)<1e-9) return Infinity;const t=((p[0]-x)*uz-(p[1]-z)*ux)/D,k=((p[0]-x)*nz-(p[1]-z)*nx)/D;return t>0 && k>=0 && k<=1?t:Infinity;};

/**
 * [{x,z,nx,nz,s (metres along the ring),bend,open}] every few metres of a ring that runs with its outside on the right of ringEdges' normals.
 * open: over .55 people come to this wall, under .1 goods do. bend: 1 where the wall is part of a long curve.
 */
export function sidesOf(edges,ring,vectors,ends=[]) {
  const list=[];
  let run=0;
  for (const e of edges) {const n=Math.max(1,Math.round(e.len/STEP));for (let i=0;i<n;i++) {const s=e.len*(i+.5)/n,[x,z]=e.at(s);list.push({x,z,s:run+e.len-s,w:e.len/n,ex:e.nx,ez:e.nz,i:e.i});}run+=e.len;}
  list.sort((a,b)=>a.s-b.s);
  const N=list.length,gap=(a,b)=>{const d=Math.abs(a.s-b.s);return Math.min(d,run-d);};
  for (const q of list) {let u=0,v=0;for (const o of list) if (Math.hypot(o.x-q.x,o.z-q.z)<13) {u+=o.ex*o.w;v+=o.ez*o.w;}const l=Math.hypot(u,v) || 1;q.nx=u/l;q.nz=v/l;q.nook=[4,9,15].some(d=>inside(q.x+q.nx*d,q.z+q.nz*d,ring));}
  const X=list.map(q=>q.x),Z=list.map(q=>q.z),box=[Math.min(...X)-REACH,Math.min(...Z)-REACH,Math.max(...X)+REACH,Math.max(...Z)+REACH];
  const lines=(l,f)=>{const out=[];for (const r of l ?? []) if (!r.bridge && !r.tunnel && f(r)) for (let i=1;i<(r.points?.length ?? 0);i++) {const p=r.points[i-1],q=r.points[i];if (Math.max(p[0],q[0])>box[0] && Math.min(p[0],q[0])<box[2] && Math.max(p[1],q[1])>box[1] && Math.min(p[1],q[1])<box[3]) out.push([p,q,BIG[r.cls] ?? 1]);}return out;};
  const streets=lines(vectors.roads,r=>STREET.test(r.cls)),drives=lines(vectors.roads,r=>MINOR.test(r.cls)),walks=lines(vectors.paths,()=>true);
  const others=(vectors.nearBuildings ?? []).filter(b=>b.area>30 && !b.part && b.box[0]<box[2] && b.box[2]>box[0] && b.box[1]<box[3] && b.box[3]>box[1] && !inside((b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2,ring)).flatMap(b=>b.outer.map((p,i)=>[p,b.outer[(i+1)%b.outer.length],1]));
  const lots=(vectors.parking ?? []).filter(p=>p.outer);
  const first=(q,l)=>{let t=Infinity,w=1;for (const [a,b,k] of l) {const d=crossed(q.x+q.nx*.5,q.z+q.nz*.5,q.nx,q.nz,a,b);if (d<t) {t=d;w=k;}}return [t,w];};
  for (const q of list) {
    const [wall]=first(q,others),[ts,big]=first(q,streets),[td]=first(q,drives),[tw]=first(q,walks);
    let v=0;
    if (ts<wall && ts<REACH) v+=big*(1-Math.max(0,ts-14)/70);
    if (tw<wall && tw<48) v+=.4*(1-Math.max(0,tw-18)/50);
    for (const p of ends) v+=1.2*Math.max(0,1-Math.max(0,Math.hypot(p.x-q.x,p.z-q.z)-8)/22);
    // A drive before any walk is where lorries come; a wall close by shuts the view.
    if (td<Math.min(ts,wall,16) && tw>td) v-=.7;
    if (wall<14) v-=.5;
    if (lots.some(p=>inside(q.x+q.nx*9,q.z+q.nz*9,p.outer))) v-=.4;
    q.v=v;q.walk=Math.min(tw,ts-4);q.clear=wall;
  }
  for (const q of list) {
    let all=0,sum=0,turn=0,most=0;
    for (const o of list) {
      const d=gap(o,q);
      if (d<120 && !o.nook) {const c=Math.max(0,o.nx*q.nx+o.nz*q.nz)**2*Math.exp(-((d/42)**2));all+=c;sum+=c*o.v;}
    }
    q.score=all>.01?sum/all:0;
    // A curve: the wall turns evenly over fifty metres, always outward, with no corner in it.
    const at=k=>list[(list.indexOf(q)+k+N)%N];
    for (let k=-5;k<5;k++) {const a=at(k),b=at(k+1);turn+=Math.atan2(a.nx*b.nz-a.nz*b.nx,a.nx*b.nx+a.nz*b.nz);most=Math.max(most,Math.abs(Math.atan2(a.ex*b.ez-a.ez*b.ex,a.ex*b.ex+a.ez*b.ez)));}
    q.bend=Math.abs(turn)>.26 && most<.5?1:0;
  }
  // The shoulders of a curve belong to it, and a break of a sample or two in one is none.
  const bends=list.map((q,i)=>[-3,-2,-1,0,1,2,3].filter(k=>list[(i+k+N)%N].bend).length>=3?1:0);
  const share=bends.reduce((a,b)=>a+b,0)/N;
  list.forEach((q,i)=>{q.bend=bends[i];q.open=q.score+(q.bend && q.score>.3 && share<.75?.25:0);});
  return {list,oval:share>=.75};
}
/** The place along the outline a piece of wall belongs to, or null inside of it. */
export function sideAt(sides,x,z,nx,nz,far=9) {
  let best=null,top=far;
  for (const q of sides.list) {const d=Math.hypot(q.x-x,q.z-z)+(q.nx*nx+q.nz*nz<.3?8:0);if (d<top) {top=d;best=q;}}
  return best;
}

/**
 * The stretches of wall that face people, each one side however it bends: [{from,n,len,mid (sample),bent,tall,ends}], and on every sample
 * q.run. A break of a few metres is none, nor is a stretch shorter than a door is worth.
 */
export function openRuns(sides,ends=[]) {
  const {list}=sides,N=list.length,at=i=>list[(i+N*4)%N],on=list.map(q=>q.open>.55),runs=[];
  for (let i=0;i<N;i++) if (!on[i] && (list[i].open>.3 || list[i].nook) && [1,2].some(k=>on[(i+N-k)%N]) && [1,2].some(k=>on[(i+k)%N])) on[i]=true;
  // A corner parts two sides: the wall runs one way for a while before it, and another way after it.
  const corner=i=>{const a=at(i-4),b=at(i+3),c=at(i-1),d=at(i);return a.nx*b.nx+a.nz*b.nz<.6 && c.ex*d.ex+c.ez*d.ez<.82;};
  let start=0;
  while (start<N && on[start] && on[(start+N-1)%N] && !corner(start)) start++;
  start%=N;
  let run=null;
  for (let k=0;k<N;k++) {
    const i=(start+k)%N,q=list[i];
    if (!on[i]) {run=null;continue;}
    if (!run || corner(i) && run.len>10) runs.push(run={from:i,n:0,len:0,open:0,bend:0});
    run.n++;run.len+=q.w;run.open+=q.open*q.w;run.bend+=q.bend*q.w;q.run=run;
  }
  const whole=list.reduce((t,q)=>t+q.w,0);
  for (const r of runs) {
    r.open/=r.len;let turn=0;for (let j=2;j<r.n-3;j++) {const a=at(r.from+j),b=at(r.from+j+1);turn+=Math.atan2(a.nx*b.nz-a.nz*b.nx,a.nx*b.nx+a.nz*b.nz);}
    // Bent from end to end, or in a good part of it.
    r.bent=r.len>30 && Math.abs(turn)>.5 || r.bend>Math.max(24,r.len*.35);r.round=r.len>whole*.45;
    const part=t=>{let s=0,k=0;while (k<r.n-1 && (s+=at(r.from+k).w)<r.len*t) k++;return at(r.from+k);};
    [r.early,r.mid,r.late]=[.18,.5,.82].map(part);
    r.ends=ends.map(p=>({p,q:Array.from({length:r.n},(_,j)=>at(r.from+j)).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]})).filter(o=>Math.hypot(o.p.x-o.q.x,o.p.z-o.q.z)<9).map(o=>({...o.q,x:o.p.x,z:o.p.z}));
    // The show side: a curve on the street, or a wall right at it.
    r.tall=r.len>18 && (r.bent || r.open>1.1);r.worth=Math.min(1.6,r.open)*Math.min(1,r.len/36)+(r.bent?.35:0);
  }
  for (const q of list) if (q.run && q.run.len<11) q.run=null;
  return runs.filter(r=>r.len>=11).sort((a,b)=>b.worth-a.worth);
}
