// EDGE 2023-24. Five bytes per school, grouped by whole degrees. A visit
// owns the choice for each cell. Workers, including replacements, cannot
// disagree when a range arrives late or the host ignores Range.
const HEAD=4+1054*10;
// How long the first who needs a cell waits for it, ms. It comes from where the game itself comes from, in two small pieces. While nobody
// waited, a cell a moment late was missing for the whole visit, and no tile standing in that degree was ever kept for the next one.
const WAIT=5000;
// A read that has not answered by then is asked for a second time beside the first, ms: whichever comes first is taken, so a slow line keeps
// the read it has. Index and cell, each asked twice, fit into WAIT; a stalled read was only given up after 8 s, when all tiles went without.
const AGAIN=1700;
export class SchoolCells {
  constructor(base,wait=WAIT,again=AGAIN) {
    this.wait=wait;
    this.again=again;
    this.url=new URL('buildings/schools-2324.bin',base);
    this.cells=new Map();
  }
  async range(start,size) {
    const first=this.piece(start,size).catch(()=>null);
    let timer;
    const late=await Promise.race([first.then(()=>false),new Promise(done=>{timer=setTimeout(done,this.again,true);})]);
    clearTimeout(timer);
    if (!late) return first;
    // Past the browser's own store, where the same request would stand in line behind the first.
    const second=this.piece(start,size,{cache:'no-store'}).catch(()=>null);
    return await Promise.race([first,second]) ?? await first ?? await second;
  }
  async piece(start,size,how={}) {
    if (!this.whole) {
      const r=await fetch(this.url,{...how,headers:{Range:`bytes=${start}-${start+size-1}`},signal:AbortSignal.timeout(8000)});
      if (!r.ok) return null;
      const data=await r.arrayBuffer();
      if (r.status===206) return data.byteLength===size?data:null;
      this.whole=data;
    }
    return this.whole.byteLength>=start+size?this.whole.slice(start,start+size):null;
  }
  async read(key) {
    // An index that did not come is asked for again: kept as it was, one slow answer lost every cell for the whole visit.
    const coming=this.head ??= this.range(0,HEAD),head=await coming.catch(()=>null);
    if (!head) {if (this.head===coming) this.head=null;return null;}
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
  /** Three tries: a cell that never comes keeps every tile in its degree from being kept. */
  async found(key) {
    let data=null;
    for (let n=0;n<3 && !data;n++) data=await this.read(key).catch(()=>null);
    return data;
  }
  warm(keys) {
    for (const key of keys) if (!this.cells.has(key)) {
      const entry={data:null};
      this.cells.set(key,entry);
      entry.coming=this.found(key).then(data=>{if (!entry.fixed) entry.data=data;});
    }
  }
  /** To a worker's line, which stays open until it has its answer. */
  async answer(port,key,cached) {
    let found=null;
    try {found=await this.take(key,cached);} finally {port.postMessage(found);port.close();}
  }
  // A complete cached tile can supply the same version's cell immediately.
  // Whoever asks while another waits gets the same answer, and a tile's own cell ends the wait for all.
  async take(key,cached) {
    if (!cached) this.warm([key]);
    else if (!this.cells.has(key)) this.cells.set(key,{data:null});
    const entry=this.cells.get(key);
    if (!cached && !entry.fixed && entry.data===null && this.wait>0) {
      let timer;
      await Promise.race([entry.coming,new Promise(done=>{timer=setTimeout(done,this.wait);entry.settle=done;})]);
      clearTimeout(timer);
    }
    if (!entry.fixed) {
      entry.data ??= cached ?? null;
      entry.fixed=true;
      entry.settle?.();
    }
    return entry.data;
  }
}
