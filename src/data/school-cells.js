// EDGE 2023-24. Five bytes per school, grouped by whole degrees. A visit
// owns the choice for each cell. Workers, including replacements, cannot
// disagree when a range arrives late or the host ignores Range.
const HEAD=4+1054*10;
export class SchoolCells {
  constructor(base) {
    this.url=new URL('buildings/schools-2324.bin',base);
    this.cells=new Map();
  }
  async range(start,size) {
    if (!this.whole) {
      const r=await fetch(this.url,{headers:{Range:`bytes=${start}-${start+size-1}`},priority:'low',signal:AbortSignal.timeout(8000)});
      if (!r.ok) return null;
      const data=await r.arrayBuffer();
      if (r.status===206) return data.byteLength===size?data:null;
      this.whole=data;
    }
    return this.whole.byteLength>=start+size?this.whole.slice(start,start+size):null;
  }
  async read(key) {
    const head=await (this.head ??= this.range(0,HEAD));
    if (!head) return null;
    const v=new DataView(head),count=v.getUint32(0,true);
    if (4+10*count!==HEAD) return null;
    const [x,y]=key.split(',').map(Number);
    let i=0,j=count;
    while (i<j) {
      const m=(i+j)>>1,k=4+10*m,a=v.getInt16(k,true),b=v.getInt16(k+2,true);
      if (a===x && b===y) return this.range(HEAD+v.getUint32(k+4,true),5*v.getUint16(k+8,true));
      if (a<x || a===x && b<y) i=m+1;
      else j=m;
    }
    return new ArrayBuffer(0);
  }
  warm(keys) {
    for (const key of keys) if (!this.cells.has(key)) {
      const entry={data:null};
      this.cells.set(key,entry);
      this.read(key).then(data=>{if (!entry.fixed) entry.data=data;},()=>{});
    }
  }
  // A complete cached tile can supply the same version's cell immediately.
  take(key,cached) {
    const entry=this.cells.get(key) ?? {data:null};
    if (!entry.fixed) {
      entry.data ??= cached ?? null;
      entry.fixed=true;
      this.cells.set(key,entry);
    }
    return entry.data;
  }
}
