// Stalls offered from several readings: the surest stand, none overlap, and strays are dropped.
// Stall: {x,z,fx,fz (into the stall),ux,uz (along the row),pitch,depth,score,angled}.
const CELL=8;

/** Corners of a stall, optionally shrunk. The sides follow the painted lines. */
export function corners(p,shrink=0,ahead=0) {
  const h=p.depth/2-shrink,w=p.pitch/2-shrink;
  return [[-h-ahead,-w],[h,-w],[h,w],[-h-ahead,w]].map(([f,u])=>[p.x+p.fx*f+p.ux*u,p.z+p.fz*f+p.uz*u]);
}
/** Do two convex rings overlap? */
export function collide(a,b) {
  for (const ring of [a,b]) for (let i=0;i<ring.length;i++) {
    const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length],nx=bz-az,nz=ax-bx;
    let a0=Infinity,a1=-Infinity,b0=Infinity,b1=-Infinity;
    for (const [x,z] of a) {const d=x*nx+z*nz;a0=Math.min(a0,d);a1=Math.max(a1,d);}
    for (const [x,z] of b) {const d=x*nx+z*nz;b0=Math.min(b0,d);b1=Math.max(b1,d);}
    if (a1<=b0 || b1<=a0) return false;
  }
  return true;
}

export class Bins {
  constructor(cell=CELL) {this.cell=cell;this.map=new Map();}
  add(p) {
    const k=`${Math.floor(p.x/this.cell)},${Math.floor(p.z/this.cell)}`,list=this.map.get(k);
    if (list) list.push(p);else this.map.set(k,[p]);
  }
  *near(x,z,r) {
    const c=this.cell;
    for (let j=Math.floor((z-r)/c);j<=Math.floor((z+r)/c);j++) for (let i=Math.floor((x-r)/c);i<=Math.floor((x+r)/c);i++) yield* this.map.get(`${i},${j}`) ?? [];
  }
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
