// Where a slab of a walk or a drive lies along its own line. A surface knows its place in the world and no more; joints, slabs of another
// year, wheel tracks and the stain under a parked car run with the walk or the drive they are on. Every corner of those meshes says here how
// far along and how far across its line it lies, and which line that is; render/laid.js draws what years have left there. No mesh is added:
// a corner between two lines is there once for each.
import {hashPoint} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {canopyOf} from '../vegetation/read.js';

export const LAID={walk:1,front:2,drive:3};
export const LAID_WIDE=8; // metres of half width a byte says
const CELL=8,BESIDE=7,BY_DRIVE=2.5; // how far beyond its edge paving still goes with a line: a corner's all with its walks, a yard's not with a drive

/** The lines a tile's walks and drives were laid along: {points,half,kind,house,kerb,year}. */
export function laidLines(tile,fronts=[]) {
  const out=[],year=p=>tile.housing?.at?.(p[0],p[1])?.year ?? 1975;
  for (const l of tile.walkPlan?.lines ?? []) if (!l.crossing && l.kind==='walk' && l.points.length>1) out.push({id:l.path?.id,points:l.points,half:l.half,kind:LAID.walk,year:year(l.points[l.points.length>>1])});
  for (const l of fronts) out.push({...l,kind:LAID.front,year:year(l.points[0])});
  for (const d of tile.drivePlan?.drives ?? []) {
    let run=0,kerb=0;
    // How far it is from the house to where the apron begins.
    for (let i=1;i<d.points.length;i++) {
      const a=d.points[i-1],b=d.points[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;
      if (d.at) {const t=((d.at.x-a[0])*(b[0]-a[0])+(d.at.z-a[1])*(b[1]-a[1]))/l;if (t>=0 && t<=l+.01) kerb=run+t-(d.at.depth ?? 1.2);}
      run+=l;
    }
    out.push({id:d.id,points:d.points,half:Math.max(d.house,d.street)/2,kind:LAID.drive,kerb:Math.max(0,kerb),year:year(d.points[0])});
  }
  return out;
}

/** Says of each corner of a packet (walks: drive false) which line it was laid along. Corners shared by two lines are doubled. */
export function layOut(packet,lines,origin,crown=()=>0) {
  if (!packet || !lines.length) return packet;
  const cells=new Map(),runs=lines.map(l=>{let s=0;return l.points.map((p,i)=>i?s+=Math.hypot(p[0]-l.points[i-1][0],p[1]-l.points[i-1][1]):0);});
  lines.forEach((l,n)=>{
    for (let i=1;i<l.points.length;i++) {
      const [ax,az]=l.points[i-1],[bx,bz]=l.points[i],r=l.half+BESIDE;
      for (let c=Math.floor((Math.min(ax,bx)-r)/CELL);c<=Math.floor((Math.max(ax,bx)+r)/CELL);c++) for (let d=Math.floor((Math.min(az,bz)-r)/CELL);d<=Math.floor((Math.max(az,bz)+r)/CELL);d++) {
        const k=c*65536+d;
        if (!cells.has(k)) cells.set(k,[]);
        cells.get(k).push(n,i);
      }
    }
  });
  const nearest=(x,z)=>{
    let best=null,score=BESIDE;
    const list=cells.get(Math.floor(x/CELL)*65536+Math.floor(z/CELL)) ?? [];
    for (let q=0;q<list.length;q+=2) {
      const l=lines[list[q]],i=list[q+1],[ax,az]=l.points[i-1],[bx,bz]=l.points[i],dx=bx-ax,dz=bz-az,m=dx*dx+dz*dz;
      if (m<1e-6) continue;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/m)),d=Math.hypot(x-ax-dx*t,z-az-dz*t)-l.half;
      // Within two at once: the street's own walk goes through, a house's ends at it.
      const v=Math.max(d,-.3)+(l.kind===LAID.front?.5:0);
      if (v<score && (l.kind!==LAID.drive || d<BY_DRIVE)) {score=v;best=list[q];}
    }
    return best;
  };
  const P=packet.position,I=packet.index,count=P.length/3,made=new Map(),from=[],own=[],index=new Array(I.length);
  for (let t=0;t<I.length;t+=3) {
    const x=(P[I[t]*3]+P[I[t+1]*3]+P[I[t+2]*3])/3,z=(P[I[t]*3+2]+P[I[t+1]*3+2]+P[I[t+2]*3+2])/3,line=nearest(x,z) ?? -1;
    for (let k=0;k<3;k++) {
      const key=(line+1)*count+I[t+k];
      let v=made.get(key);
      if (v===undefined) {made.set(key,v=from.length);from.push(I[t+k]);own.push(line);}
      index[t+k]=v;
    }
  }
  const n=from.length,pick=(array,size)=>{const out=new array.constructor(n*size);for (let i=0;i<n;i++) for (let k=0;k<size;k++) out[i*size+k]=array[from[i]*size+k];return out;};
  const run=new Float32Array(n*2),laid=new Uint8Array(n*4),marks=lines.map(l=>{
    // By its name where it has one: two tiles may round a corner of it differently.
    const p=l.points[0],seed=(l.id==null?hashPoint(...fixedOf(p[0],p[1],origin).map(Math.round),91):[...String(l.id)].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261))%256;
    // What it is, and how old: homes of the 1920s have walks of the 1920s, much mended.
    return [Math.round(255*Math.min(1,l.half/LAID_WIDE)),seed,l.kind+4*Math.round(63*Math.max(0,Math.min(1,(2026-l.year)/110))),0];
  });
  for (let i=0;i<n;i++) if (own[i]>=0) {
    const l=lines[own[i]],s=runs[own[i]],x=P[from[i]*3],z=P[from[i]*3+2];
    let best=Infinity,u=0,v=0;
    for (let k=1;k<l.points.length;k++) {
      const [ax,az]=l.points[k-1],[bx,bz]=l.points[k],L=s[k]-s[k-1];
      if (L<1e-3) continue;
      const dx=(bx-ax)/L,dz=(bz-az)/L,a=(x-ax)*dx+(z-az)*dz,o=(z-az)*dx-(x-ax)*dz,t=Math.max(0,Math.min(L,a)),d=Math.hypot(x-ax-dx*t,z-az-dz*t);
      if (d>=best-1e-6) continue;
      // Beyond either end it runs on straight.
      const on=k===1 && a<0 || k===l.points.length-1 && a>L;
      best=d;u=on || t===a?o:Math.sign(o || 1)*d;v=s[k-1]+(on?a:t);
    }
    run[i*2]=u;run[i*2+1]=l.kind===LAID.drive?v-l.kerb:v;
    laid.set(marks[own[i]],i*4);
    laid[i*4+3]=Math.round(255*(l.kind===LAID.drive?Math.min(1,l.kerb/64):crown(x,z)));
  } else laid[i*4+3]=0;
  return {...packet,position:pick(P,3),normal:pick(packet.normal,3),...(packet.uv?{uv:pick(packet.uv,2)}:{}),index:n>65535?new Uint32Array(index):new Uint16Array(index),
    extra:{...packet.extra,aRun:{array:run,itemSize:2},aLaid:{array:laid,itemSize:4,normalized:true}}};
}

/** How much of the sky over a place the crowns take, 0..1. */
export function crownOver(tile) {
  const c=tile.imagery?canopyOf(tile):null;
  if (!c) return ()=>0;
  return (x,z)=>{
    let n=0;
    for (const [a,b] of [[0,0],[2,0],[-2,0],[0,2],[0,-2]]) {const q=c.grid.index(x+a,z+b);if (q>=0 && c.seg.mask[q]) n++;}
    return n/5;
  };
}
