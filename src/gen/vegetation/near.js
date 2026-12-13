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
  // A raster queries many points in the same bucket. Collect its search
  // neighbourhood once in the same order as some(), including ties.
  neighbours(x,z) {
    const k=this.key(x,z),out=[];
    for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++) {
      const list=this.cells.get(k+a*100003+b);
      if (list) for (const t of list) out.push(t);
    }
    return out;
  }
  some(x,z,test) {
    const k=this.key(x,z);
    for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++) {
      const list=this.cells.get(k+a*100003+b);
      if (list) for (const t of list) if (test(t,Math.hypot(t.x-x,t.z-z))) return true;
    }
    return false;
  }
  nearest(x,z,reach) {
    let best=null,distance=reach;
    this.some(x,z,(t,d)=>{if (d<distance) {distance=d;best=t;}return false;});
    return best;
  }
}
