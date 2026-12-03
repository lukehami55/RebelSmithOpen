/** 8 m buckets for neighbour queries. */
export class Near {
  constructor(items=[]) {
    this.cells=new Map();
    for (const i of items) this.add(i);
  }
  key(x,z) {return Math.floor(x/8)*100003+Math.floor(z/8);}
  add(t) {
    const k=this.key(t.x,t.z),list=this.cells.get(k);
    if (list) list.push(t);else this.cells.set(k,[t]);
  }
  some(x,z,test) {
    for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++) {
      for (const t of this.cells.get(this.key(x+a*8,z+b*8)) ?? []) if (test(t,Math.hypot(t.x-x,t.z-z))) return true;
    }
    return false;
  }
  nearest(x,z,reach) {
    let best=null,distance=reach;
    this.some(x,z,(t,d)=>{if (d<distance) {distance=d;best=t;}return false;});
    return best;
  }
}
