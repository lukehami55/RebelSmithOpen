// Faces of rock have two indices over the same corners (gen/rock/thin.js): all of a face near by, half of it far off, where what is left
// out is less than a pixel. Which of the two is drawn is a matter of the drawn range alone; nothing is sent to the card for it.
const FAR=380,BAND=30;

export class FarIndex {
  constructor() {this.held=new Set();}
  /** The one index the card gets. */
  static of({index,far}) {
    if (!far || far.length>index.length*.85) return index;
    const all=new (far.BYTES_PER_ELEMENT>index.BYTES_PER_ELEMENT?far.constructor:index.constructor)(index.length+far.length);
    all.set(index);all.set(far,index.length);
    return all;
  }
  join(mesh,packet) {
    const {length}=packet.index;
    if (mesh.geometry.index.count===length) return;
    mesh.geometry.setDrawRange(0,length);
    const entry={mesh,near:length,far:mesh.geometry.index.count-length,box:packet.bounds,out:false};
    this.held.add(entry);
    mesh.geometry.addEventListener('dispose',()=>this.held.delete(entry));
  }
  update({x,y,z}) {
    for (const e of this.held) {
      const [x0,y0,z0,x1,y1,z1]=e.box,d=Math.hypot(Math.max(x0-x,0,x-x1),Math.max(y0-y,0,y-y1),Math.max(z0-z,0,z-z1)),out=d>(e.out?FAR-BAND:FAR);
      if (out===e.out) continue;
      e.out=out;
      e.mesh.geometry.setDrawRange(out?e.near:0,out?e.far:e.near);
    }
  }
}
