// Streams are mapped as bare lines. One is built only where the survey shows its
// channel, shifted sideways onto the bottom of that channel.
import {samples} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {corridor} from '../ground/clip.js';

const WIDTH={stream:2.4,river:8,canal:5,drain:1.6,ditch:1.5},STEP=5,REACH=7,SUNK=.28,RUN=5;

/** Runs of a line that lie in a surveyed channel, as point lists. height(x,z) is raw ground. */
export function channelRuns(points,width,height,inside=()=>false) {
  const list=samples(points,STEP),out=[];
  const read=list.map(p=>{
    let best=Infinity,o=0;
    for (let k=-REACH;k<=REACH;k++) {
      const y=height(p.x-p.dz*k,p.z+p.dx*k)+Math.abs(k)*.02;
      if (y<best) {best=y;o=k;}
    }
    const side=s=>Math.max(...[2.5,4,5.5].map(d=>height(p.x-p.dz*(o+s*(width/2+d)),p.z+p.dx*(o+s*(width/2+d)))));
    return {o,sunk:Math.min(side(1),side(-1))-height(p.x-p.dz*o,p.z+p.dx*o),p};
  });
  // A weak reading borrows from its neighbours; a wide gap ends the run.
  const smooth=read.map((r,i)=>{
    const w=read.slice(Math.max(0,i-2),i+3);
    return {p:r.p,sunk:w.map(q=>q.sunk).sort((a,b)=>a-b)[w.length>>1],o:w.reduce((s,q)=>s+q.o,0)/w.length};
  });
  let run=[];
  const flush=()=>{if (run.length>=RUN) out.push(run);run=[];};
  for (const {p,o,sunk} of smooth) {
    const x=p.x-p.dz*o,z=p.z+p.dx*o;
    if (sunk<SUNK || inside(x,z)) flush();
    else run.push([x,z]);
  }
  flush();
  return out;
}

/** Corridors of the streams in a window. inside(x,z): already mapped as open water. */
export function streamRegions(tile,inside) {
  const out=[];
  for (const line of tile.vectors.streams) {
    const width=WIDTH[line.kind];
    if (!width || !overlaps(line.box,tile.padded) || line.points.length<2) continue;
    for (const part of clipToWindow(line.points,tile.padded)) for (const run of channelRuns(part,width,tile.rawHeight,inside)) out.push(corridor(run,width/2,{cap:'round'}));
  }
  return out;
}

// Segments that touch the window, so a long river is not sampled end to end.
function clipToWindow(points,box) {
  const out=[];
  let run=[];
  for (let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i],hit=overlaps([Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0])+.01,Math.max(a[1],b[1])+.01],box,12);
    if (hit) {
      if (!run.length) run.push(a);
      run.push(b);
    } else if (run.length) {out.push(run);run=[];}
  }
  if (run.length) out.push(run);
  return out;
}

/** Downstream direction near a point, from mapped lines (drawn downstream), or null. */
export function flowLines(tile) {
  const list=[];
  for (const line of tile.vectors.streams) {
    if (!overlaps(line.box,tile.padded,60)) continue;
    for (let i=1;i<line.points.length;i++) {
      const [ax,az]=line.points[i-1],[bx,bz]=line.points[i],l=Math.hypot(bx-ax,bz-az);
      if (l>.5) list.push({ax,az,dx:(bx-ax)/l,dz:(bz-az)/l,l,k:line.kind==='river'?1:.6});
    }
  }
  if (!list.length) return null;
  return (x,z)=>{
    let sx=0,sz=0,w=0;
    for (const s of list) {
      const t=Math.max(0,Math.min(s.l,(x-s.ax)*s.dx+(z-s.az)*s.dz)),d=Math.hypot(x-s.ax-s.dx*t,z-s.az-s.dz*t);
      if (d>190) continue;
      const g=s.k*Math.min(s.l,60)/(40+d*d);
      sx+=s.dx*g;sz+=s.dz*g;w+=g;
    }
    const l=Math.hypot(sx,sz);
    return l>1e-6 && w>2e-4?[sx/l,sz/l]:null;
  };
}
