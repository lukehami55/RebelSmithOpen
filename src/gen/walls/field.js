// The ground at a wall. The lattice is levelled up to the wall on either side, and a height is read only from the nodes on the reader's own
// side of it: what lies across is taken as level with the ground on this side. So the step is as sharp as the wall, and a few metres away
// nothing has changed. Steps cut into the ground behind a wall are a ramp of their own.
import {THICK,smooth} from './plan.js';

const NEAR=1.1,FAR=3.5,CHEEK=.24;
const lerp=(a,b,t)=>a+(b-a)*t;

/** The pieces of all walls, by the lattice node they are near: {of(o) -> pieces | undefined, pieces}. */
function byNode(walls,{bounds:[w,n],side,step},reach) {
  const nodes=new Map(),pieces=[];
  const put=(piece,x0,z0,x1,z1)=>{
    const i0=Math.max(0,Math.ceil((x0-reach-w)/step)),i1=Math.min(side-1,Math.floor((x1+reach-w)/step)),j0=Math.max(0,Math.ceil((z0-reach-n)/step)),j1=Math.min(side-1,Math.floor((z1+reach-n)/step));
    for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) {const o=j*side+i,list=nodes.get(o);if (list) list.push(piece);else nodes.set(o,[piece]);}
  };
  for (const wall of walls) for (let i=1;i<wall.line.length;i++) {
    const a=wall.line[i-1],b=wall.line[i],piece={a,b,wall};
    pieces.push(piece);put(piece,Math.min(a.x,b.x),Math.min(a.z,b.z),Math.max(a.x,b.x),Math.max(a.z,b.z));
  }
  return {nodes,pieces,put};
}

/** Levels the nodes beside each wall to the ground they belong to. */
export function gradeYardWalls(walls,out,lattice) {
  if (!walls.length) return;
  const {bounds:[w,n],side,step}=lattice,{nodes}=byNode(walls,lattice,FAR);
  for (const [o,list] of nodes) {
    const x=w+o%side*step,z=n+Math.floor(o/side)*step;
    let best=null;
    for (const {a,b} of list) {
      const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz || 1))),px=a.x+dx*t,pz=a.z+dz*t,d=Math.hypot(x-px,z-pz);
      if (d<FAR && (!best || d<best.d)) best={d,a,b,t,up:(x-px)*lerp(a.nx,b.nx,t)+(z-pz)*lerp(a.nz,b.nz,t)>=0};
    }
    if (!best) continue;
    const {a,b,t,d,up}=best,k=(1-smooth(NEAR,FAR,d))*lerp(a.taper,b.taper,t);
    out[o]=lerp(out[o],up?lerp(a.yHigh,b.yHigh,t):lerp(a.yLow,b.yLow,t),k);
  }
}

/** Is a place in the steps of a wall? -> how far up they are there, 0..1, or null. */
function onStairs(q,x,z,grow=0) {
  const rx=x-q.x,rz=z-q.z,along=rx*q.dx+rz*q.dz,across=Math.abs(-rx*q.dz+rz*q.dx);
  return across<=q.half+.06+grow && along>=-.02 && along<=q.long+grow?Math.max(0,Math.min(1,along/q.long)):null;
}

/** The field with a true step at every wall. base: the graded lattice the field was made from. */
export function withYardWalls(field,walls,base) {
  if (!walls.length) return field;
  const {bounds:[w,n],side,step,heights}=base,{nodes}=byNode(walls,base,step*1.6),steps=new Map();
  for (const wall of walls) for (const q of wall.stairs) {
    const r=q.long+2;
    for (let j=Math.floor((q.z-r-n)/step);j<=Math.ceil((q.z+r-n)/step);j++) for (let i=Math.floor((q.x-r-w)/step);i<=Math.ceil((q.x+r-w)/step);i++) if (i>=0 && j>=0 && i<side && j<side) {
      const o=j*side+i,list=steps.get(o);
      if (list) list.push(q);else steps.set(o,[q]);
    }
  }
  const near=(x,z)=>Math.max(1,Math.min(side-2,Math.round((z-n)/step)))*side+Math.max(1,Math.min(side-2,Math.round((x-w)/step)));
  // What the nodes across a wall add to the plain reading. (rx, rz): the place whose side counts.
  const across=(x,z,rx,rz,list)=>{
    const u=Math.max(1,Math.min(side-2.001,(x-w)/step)),v=Math.max(1,Math.min(side-2.001,(z-n)/step)),i=Math.round(u),j=Math.round(v),a=u-i,b=v-j;
    const wx=[.5*(.5-a)*(.5-a),.75-a*a,.5*(.5+a)*(.5+a)],wz=[.5*(.5-b)*(.5-b),.75-b*b,.5*(.5+b)*(.5+b)];
    let sum=0;
    for (let q=0;q<3;q++) for (let p=0;p<3;p++) {
      const nx=w+(i+p-1)*step,nz=n+(j+q-1)*step,o=(j+q-1)*side+i+p-1;
      let first=2,add=0;
      for (const {a:A,b:B} of list) {
        const ex=B.x-A.x,ez=B.z-A.z,sx=nx-rx,sz=nz-rz,den=sx*ez-sz*ex;
        if (Math.abs(den)<1e-9) continue;
        const t=((A.x-rx)*ez-(A.z-rz)*ex)/den,h=((A.x-rx)*sz-(A.z-rz)*sx)/den;
        if (t<=0 || t>=1 || t>=first || h<0 || h>1) continue;
        first=t;
        const up=-(sx*lerp(A.nx,B.nx,h)+sz*lerp(A.nz,B.nz,h))>0,level=up?lerp(A.yHigh,B.yHigh,h):lerp(A.yLow,B.yLow,h);
        add=(level-heights[o])*lerp(A.taper,B.taper,h);
      }
      if (first<2) sum+=wx[p]*wz[q]*add;
    }
    return sum;
  };
  const change=(x,z,rx=x,rz=z)=>{
    const o=near(rx,rz),list=nodes.get(o);
    if (!list) return 0;
    return across(x,z,rx,rz,list);
  };
  const ground=(x,z)=>{
    const flights=steps.get(near(x,z));
    if (flights) for (const q of flights) {const k=onStairs(q,x,z);if (k!==null) return lerp(q.y0,q.y1,k);}
    return field.base(x,z)+change(x,z);
  };
  return {...field,base:ground,height:(x,z,roadway=false)=>ground(x,z)+(field.height(x,z,roadway)-field.base(x,z)),
    normal(x,z,out=[0,1,0]) {
      if (!nodes.has(near(x,z))) return field.normal(x,z,out);
      const e=.75,h=(a,b)=>field.base(a,b)+change(a,b,x,z),dx=(h(x+e,z)-h(x-e,z))/(2*e),dz=(h(x,z+e)-h(x,z-e))/(2*e),l=Math.hypot(dx,1,dz);
      out[0]=-dx/l;out[1]=1/l;out[2]=-dz/l;
      return out;
    }};
}

const HALF=.5,BESIDE=1;
/** Half-metre squares of a tile beside a wall, one bit each, or null: blades stand on heights read every metre, and would hang between the two levels there. */
export function bladeless(walls,[w,n,e,s]) {
  const N=(e-w)/HALF,out=new Uint8Array(N*N/8);
  let any=false;
  for (const {line} of walls) for (let k=1;k<line.length;k++) {
    const a=line[k-1],b=line[k];
    if ((a.yHigh-a.yLow)*a.taper<.25 && (b.yHigh-b.yLow)*b.taper<.25) continue;
    const dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz || 1;
    for (let j=Math.max(0,Math.floor((Math.min(a.z,b.z)-BESIDE-n)/HALF));j<=Math.min(N-1,Math.floor((Math.max(a.z,b.z)+BESIDE-n)/HALF));j++)
      for (let i=Math.max(0,Math.floor((Math.min(a.x,b.x)-BESIDE-w)/HALF));i<=Math.min(N-1,Math.floor((Math.max(a.x,b.x)+BESIDE-w)/HALF));i++) {
        const x=w+(i+.5)*HALF,z=n+(j+.5)*HALF,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/l2)),o=j*N+i;
        if (Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<BESIDE) {out[o>>3]|=1<<(o&7);any=true;}
      }
  }
  return any?out:null;
}

/** What the walls and their steps stand on, as outlines: `wall` the ground gives way to (`line` and `flights`), `stairs` the walk does too. */
export function wallFootprints(walls) {
  const line=[],flights=[],stairs=[],h=THICK/2-.03;
  for (const {line:points,stairs:list} of walls) {
    for (let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i];
      if (a.taper<=0 && b.taper<=0) continue;
      line.push({outer:[[a.x-a.nx*h,a.z-a.nz*h],[b.x-b.nx*h,b.z-b.nz*h],[b.x+b.nx*h,b.z+b.nz*h],[a.x+a.nx*h,a.z+a.nz*h]]});
    }
    for (const q of list) {
      const rect=(w0,a,b)=>[[-w0,a],[w0,a],[w0,b],[-w0,b]].map(([s,t])=>[q.x-q.dz*s+q.dx*t,q.z+q.dx*s+q.dz*t]);
      flights.push({outer:rect(q.half+CHEEK,-.02,q.long)});stairs.push({outer:rect(q.half+.05,-THICK/2,q.long)});
    }
  }
  return {wall:[...line,...flights],line,flights,stairs};
}
