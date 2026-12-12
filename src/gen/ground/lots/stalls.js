// Stalls offered from several readings: the surest stand, none overlap, and strays are dropped.
// Stall: {x,z,fx,fz (into the stall),ux,uz (along the row),pitch,depth,score,angled}.
const CELL=8;

/** Corners of a stall, optionally shrunk. The sides follow the painted lines. */
export function corners(p,shrink=0,ahead=0) {
  const h=p.depth/2-shrink,w=p.pitch/2-shrink;
  if (p.kitQuad && !p.curvature) {
    // A varying bend or a slanted row has no single radius. Interpolate
    // between the same four paint ends used by the renderer.
    const [a,b,c,d]=p.kitQuad;
    const point=(u,v)=>a.map((x,i)=>(x*(1-u)+b[i]*u)*v+(d[i]*(1-u)+c[i]*u)*(1-v));
    const u=shrink/p.pitch,v=shrink/p.depth,t=v-ahead/p.depth;
    return [point(u,t),point(u,1-v),point(1-u,1-v),point(1-u,t)];
  }
  if (p.curvature) {
    // A bay on a bend is a sector. Offset its two dividers by angle,
    // so the inner and outer edges have different lengths.
    const r=1/p.curvature;
    return [[-h-ahead,-w],[h,-w],[h,w],[-h-ahead,w]].map(([f,u])=>{
      const a=u/r,d=(r+f)*Math.cos(a)-r,t=(r+f)*Math.sin(a);
      return [p.x+p.fx*d+p.ux*t,p.z+p.fz*d+p.uz*t];
    });
  }
  return [[-h-ahead,-w],[h,-w],[h,w],[-h-ahead,w]].map(([f,u])=>[p.x+p.fx*f+p.ux*u,p.z+p.fz*f+p.uz*u]);
}
export function onBend(p,curvature) {
  p.curvature=curvature;
  const [a,b,c,d]=corners(p);
  p.kitQuad=[b,c,d,a];
  return p;
}
/** Do two convex rings overlap? */
export function collide(a,b) {return !parted(a,b,a) && !parted(a,b,b);}
function parted(a,b,ring) {
  const n=ring.length;
  for (let i=0;i<n;i++) {
    const p=ring[i],q=ring[i+1===n?0:i+1],nx=q[1]-p[1],nz=p[0]-q[0];
    let a0=Infinity,a1=-Infinity,b0=Infinity,b1=-Infinity;
    for (let k=0;k<a.length;k++) {const d=a[k][0]*nx+a[k][1]*nz;if (d<a0) a0=d;if (d>a1) a1=d;}
    for (let k=0;k<b.length;k++) {const d=b[k][0]*nx+b[k][1]*nz;if (d<b0) b0=d;if (d>b1) b1=d;}
    if (a1<=b0 || b1<=a0) return true;
  }
  return false;
}

// Cells by one small number: no two of a window share it.
const keyOf=(i,j)=>((i&32767)<<15)|(j&32767);
export class Bins {
  constructor(cell=CELL) {this.cell=cell;this.map=new Map();}
  add(p) {
    const k=keyOf(Math.floor(p.x/this.cell),Math.floor(p.z/this.cell)),list=this.map.get(k);
    if (list) list.push(p);else this.map.set(k,[p]);
  }
  /** Is there one within the cells that passes? */
  some(x,z,r,test) {
    const c=this.cell,i0=Math.floor((x-r)/c),i1=Math.floor((x+r)/c),j1=Math.floor((z+r)/c);
    for (let j=Math.floor((z-r)/c);j<=j1;j++) for (let i=i0;i<=i1;i++) {
      const list=this.map.get(keyOf(i,j));
      if (list) for (let k=0;k<list.length;k++) if (test(list[k])) return true;
    }
    return false;
  }
  /** What lies in the cells within r: a list of its own. */
  near(x,z,r) {
    const c=this.cell,out=[],i0=Math.floor((x-r)/c),i1=Math.floor((x+r)/c),j1=Math.floor((z+r)/c);
    for (let j=Math.floor((z-r)/c);j<=j1;j++) for (let i=i0;i<=i1;i++) {
      const list=this.map.get(keyOf(i,j));
      if (list) for (let k=0;k<list.length;k++) out.push(list[k]);
    }
    return out;
  }
}

/** Does a line come nearer to a point than `least`? (project(...).distance<least, without the rest) */
export function comesNear(points,x,z,least) {
  const bar=(least+1e-3)*(least+1e-3);
  for (let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz;
    if (l2<.99e-12) continue;
    const t0=((x-a[0])*dx+(z-a[1])*dz)/l2,t=t0<0?0:t0>1?1:t0,ex=x-a[0]-dx*t,ez=z-a[1]-dz*t;
    if (ex*ex+ez*ez>bar) continue;
    // Near enough to be measured as project does.
    const l=Math.hypot(dx,dz);
    if (l<1e-6) continue;
    const s=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(l*l)));
    if (Math.hypot(x-(a[0]+dx*s),z-(a[1]+dz*s))<least) return true;
  }
  return false;
}

export class StallSet {
  constructor(stalls=[]) {this.offers=[];this.bins=new Bins();this.kept=[];for (const p of stalls) this.keep(p);}
  offer(p) {this.offers.push(p);}
  keep(p) {p.ring=corners(p,.22);p.reach=Math.hypot(p.depth,p.pitch)/2+(p.angled?1.2:0);p.gone=false;this.kept.push(p);this.bins.add(p);}
  free(ring,x,z,r=9) {
    let reach=0;
    for (const [a,b] of ring) reach=Math.max(reach,Math.hypot(a-x,b-z));
    for (const q of this.bins.near(x,z,r)) if (!q.gone && Math.hypot(q.x-x,q.z-z)<reach+q.reach && collide(ring,q.ring)) return false;
    return true;
  }
  /** Takes the offers, surest first, then drops runs shorter than `least`. */
  settle(least) {
    for (const p of this.offers.sort((a,b)=>b.score-a.score || a.x-b.x || a.z-b.z)) if (this.free(corners(p,.22),p.x,p.z)) this.keep(p);
    this.offers=[];
    const short=this.kept.filter(p=>!p.gone && this.run(p,least)<least);
    for (const p of short) p.gone=true;
    return this.list();
  }
  list() {return this.kept.filter(p=>!p.gone);}
  /** The stall beside p in its row on one side, or null. */
  beside(p,k) {
    for (const q of this.bins.near(p.x+p.ux*p.pitch*k,p.z+p.uz*p.pitch*k,1.6)) {
      if (q===p || q.gone || p.fx*q.fx+p.fz*q.fz<.8) continue;
      const dx=q.x-p.x,dz=q.z-p.z,u=(dx*p.ux+dz*p.uz)*k,v=Math.abs(-dx*p.uz+dz*p.ux);
      if (u>.8 && u<p.pitch*1.45 && v<1.3) return q;
    }
    return null;
  }
  /** Stalls in the row through p, counted up to `limit`. */
  run(p,limit) {
    let n=1;
    for (const k of [1,-1]) {
      let q=p,side=k;
      for (let i=0;i<limit && n<limit;i++) {
        const o=this.beside(q,side);
        if (!o) break;
        if (o.ux*q.ux+o.uz*q.uz<0) side=-side;
        q=o;n++;
      }
    }
    return n;
  }
}
