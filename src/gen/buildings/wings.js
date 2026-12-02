// Decomposes a rectilinear plan into overlapping rectangles ("wings"): the body
// first, then each projection extended back under the roof it dies into.
import {inside} from './poly.js';

const unique=list=>[...new Set(list.map(v=>Math.round(v*1000)/1000))].sort((a,b)=>a-b);

function grid(ring) {
  const us=unique(ring.map(p=>p[0])),vs=unique(ring.map(p=>p[1]));
  const nu=us.length-1,nv=vs.length-1,cells=[];
  for (let j=0;j<nv;j++) for (let i=0;i<nu;i++) {
    cells.push(inside((us[i]+us[i+1])/2,(vs[j]+vs[j+1])/2,ring)?1:0);
  }
  return {us,vs,nu,nv,cells};
}

/** -> [{rect:[u0,v0,u1,v1], core:[...], side:null|0..3, parent:index}] ; null when too intricate. */
export function decompose(ring,{maxWings=8}={}) {
  const g=grid(ring);
  if (g.nu*g.nv>400 || g.nu<1 || g.nv<1) return null;
  const {us,vs,nu,nv,cells}=g;
  const cellArea=(i,j)=>(us[i+1]-us[i])*(vs[j+1]-vs[j]);
  let total=0;
  for (let j=0;j<nv;j++) for (let i=0;i<nu;i++) if (cells[j*nu+i]) total+=cellArea(i,j);
  if (total<1) return null;
  const sum=new Int32Array((nu+1)*(nv+1));
  for (let j=0;j<nv;j++) for (let i=0;i<nu;i++) {
    sum[(j+1)*(nu+1)+i+1]=cells[j*nu+i]+sum[j*(nu+1)+i+1]+sum[(j+1)*(nu+1)+i]-sum[j*(nu+1)+i];
  }
  const full=(i0,j0,i1,j1)=>sum[j1*(nu+1)+i1]-sum[j0*(nu+1)+i1]-sum[j1*(nu+1)+i0]+sum[j0*(nu+1)+i0]===(i1-i0)*(j1-j0);
  const rects=[];
  for (let i0=0;i0<nu;i0++) for (let i1=i0+1;i1<=nu;i1++) for (let j0=0;j0<nv;j0++) {
    for (let j1=j0+1;j1<=nv;j1++) {
      if (!full(i0,j0,i1,j1)) break;
      rects.push([i0,j0,i1,j1]);
    }
  }
  const covered=new Uint8Array(nu*nv),wings=[];
  let left=total;
  while (wings.length<maxWings && left>Math.max(1.2,total*.006)) {
    let best=null,top=0;
    for (const r of rects) {
      let gain=0;
      for (let j=r[1];j<r[3];j++) for (let i=r[0];i<r[2];i++) if (!covered[j*nu+i]) gain+=cellArea(i,j);
      if (gain<.8) continue;
      const w=us[r[2]]-us[r[0]],d=vs[r[3]]-vs[r[1]],short=Math.min(w,d);
      // Prefer a plump body; afterwards prefer the piece that covers most with least overlap.
      const score=wings.length?gain*(.75+.25*gain/(w*d)):gain*Math.min(1,.55+short/16);
      if (score>top) {top=score;best=r;}
    }
    if (!best) break;
    // Bounds of the part not yet covered.
    let i0=nu,i1=0,j0=nv,j1=0;
    for (let j=best[1];j<best[3];j++) for (let i=best[0];i<best[2];i++) if (!covered[j*nu+i]) {
      i0=Math.min(i0,i);i1=Math.max(i1,i+1);j0=Math.min(j0,j);j1=Math.max(j1,j+1);
    }
    for (let j=best[1];j<best[3];j++) for (let i=best[0];i<best[2];i++) {
      const k=j*nu+i;
      if (!covered[k]) {covered[k]=1;left-=cellArea(i,j);}
    }
    wings.push({rect:[us[best[0]],vs[best[1]],us[best[2]],vs[best[3]]],core:[us[i0],vs[j0],us[i1],vs[j1]]});
  }
  attach(wings);
  return {wings,coverage:1-left/total,total};
}

// Which side of which earlier wing a projection grows from (side index = outward
// direction of the projection: 0 +u, 1 +v, 2 -u, 3 -v).
function attach(wings) {
  wings.forEach((w,k)=>{
    w.parent=-1;w.side=null;
    if (!k) return;
    let best=0;
    const c=w.core;
    for (let p=0;p<k;p++) {
      const r=wings[p].rect,e=.02;
      const overU=Math.min(c[2],r[2])-Math.max(c[0],r[0]),overV=Math.min(c[3],r[3])-Math.max(c[1],r[1]);
      const options=[[Math.abs(c[0]-r[2])<e,overV,0],[Math.abs(c[1]-r[3])<e,overU,1],
        [Math.abs(c[2]-r[0])<e,overV,2],[Math.abs(c[3]-r[1])<e,overU,3]];
      for (const [touch,shared,side] of options) if (touch && shared>best+.3) {best=shared;w.parent=p;w.side=side;w.shared=shared;}
    }
  });
}
