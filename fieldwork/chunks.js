// Nearest-first chunk scheduling and bounded worker requests adapted from
// World Explorer src/main.js (_updateStreamingChunks, _loadSingleChunk).
export const SIZE = 512;
export const HALF = SIZE / 2;
export const boundsFor = (cx, cz) => [cx * SIZE - HALF, cz * SIZE - HALF, cx * SIZE + HALF, cz * SIZE + HALF];
export const chunkAt = (x, z) => [Math.floor((x + HALF) / SIZE), Math.floor((z + HALF) / SIZE)];
export const chunkKey = (cx, cz) => `${cx},${cz}`;
const MAX_READS = 3;
const LOOKAHEAD_SECONDS = 6;
const RETAIN_MS = 4500;

function distanceToBounds(x,z,[w,n,e,s]) {
  return Math.hypot(Math.max(w-x,0,x-e),Math.max(n-z,0,z-s));
}

export class ChunkStream {
  constructor(worker, origin, callbacks) {
    this.worker = worker;
    this.origin = origin;
    this.callbacks = callbacks;
    this.chunks = new Map();
    this.pending = new Map();
    this.revision = 0;
    this.sequence = 0;
    this.worker.onmessage = ({data}) => this.receive(data);
    this.worker.onerror = error => callbacks.error(error.message || 'Data worker stopped');
  }

  reset(origin) {
    for (const item of this.chunks.values()) this.callbacks.drop(item);
    this.chunks.clear();
    this.pending.clear();
    this.origin = origin;
    this.revision++;
    this.worker.postMessage({type:'reset'});
    this.focus = null;
    this.lead = null;
    this.leadUntil = 0;
  }

  update(x, z, {vx=0,vz=0,forwardX=0,forwardZ=-1,priority=[],now=0}={}) {
    const [px,pz] = chunkAt(x,z);
    const nextFocus = chunkKey(px,pz);
    const [west,north,east,south]=boundsFor(px,pz);
    const timeX=Math.abs(vx)<1 ? Infinity : ((vx<0?west:east)-x)/vx;
    const timeZ=Math.abs(vz)<1 ? Infinity : ((vz<0?north:south)-z)/vz;
    const firstEdge=Math.min(timeX,timeZ);
    if (firstEdge<=LOOKAHEAD_SECONDS) {
      this.lead=[timeX<=firstEdge+1.2 ? Math.sign(vx) : 0,timeZ<=firstEdge+1.2 ? Math.sign(vz) : 0];
      this.leadUntil=now+2000;
    } else if (this.focus !== nextFocus || now > this.leadUntil ||
        this.lead && vx*this.lead[0]+vz*this.lead[1]<-1) {
      this.lead=null;
    }
    this.focus=nextFocus;
    this.position=[x,z];
    this.forward=[forwardX,forwardZ];
    this.priority=priority;
    this.now=now;

    const nearby=new Map();
    for (let dz=-1; dz<=1; dz++) for (let dx=-1; dx<=1; dx++) {
      nearby.set(chunkKey(px+dx,pz+dz),[px+dx,pz+dz]);
    }
    this.nearby=nearby;
    const wanted=new Map(nearby);
    if (this.lead) {
      const [lx,lz]=this.lead, ahead=[];
      for (let dz=-1;dz<=1;dz++) for (let dx=-1;dx<=1;dx++) {
        const cx=px+lx+dx,cz=pz+lz+dz,key=chunkKey(cx,cz);
        if (!nearby.has(key)) ahead.push({cx,cz,key});
      }
      const aimX=(px+lx)*SIZE,aimZ=(pz+lz)*SIZE;
      const distance=({cx,cz})=>{
        const dx=cx*SIZE-aimX,dz=cz*SIZE-aimZ;
        return Math.hypot(dx,dz)-.26*(dx*lx+dz*lz);
      };
      ahead.sort((a,b)=>distance(a)-distance(b));
      for (const {key,cx,cz} of ahead.slice(0,3)) wanted.set(key,[cx,cz]);
    }
    // Hold finished work briefly across a boundary so a turn can reuse it.
    // Any departed chunk with outstanding work still cancels immediately.
    const recent=[];
    for (const item of this.chunks.values()) {
      if (wanted.has(item.key)) item.keepUntil=now+RETAIN_MS;
      else if (item.keepUntil>now && item.complete && (item.aerialApplied || item.aerial==='unavailable')) {
        const distance=distanceToBounds(x,z,item.bounds);
        if (distance<=760) recent.push({item,distance});
      }
    }
    recent.sort((a,b)=>a.distance-b.distance);
    for (const {item} of recent.slice(0,3)) wanted.set(item.key,[item.cx,item.cz]);
    for (const [key,item] of this.chunks) {
      if (item.prefetch && nearby.has(key)) {
        item.prefetch=false;
        this.worker.postMessage({type:'refine',id:item.id});
      }
    }
    this.wanted=wanted;
    for (const [key,item] of this.chunks) {
      if (wanted.has(key)) continue;
      this.callbacks.drop(item);
      this.chunks.delete(key);
      this.pending.delete(item.id);
      this.worker.postMessage({type:'cancel',id:item.id});
    }
    this.fill();
  }

  fill() {
    if (this.focus == null || this.pending.size >= MAX_READS) return;
    const [x,z]=this.position, [fx,fz]=this.forward;
    const needed=[];
    for (const [key,[cx,cz]] of this.wanted) {
      if (this.chunks.has(key)) continue;
      const dx=cx*SIZE-x, dz=cz*SIZE-z, first=this.priority.indexOf(key);
      const prefetch=!this.nearby.has(key);
      const distance=key===this.focus ? -10000 : first>=0 ? -9000+first :
        Math.hypot(dx,dz)-(dx*fx+dz*fz)*.32+(prefetch ? 350 : 0);
      needed.push({cx,cz,key,distance,prefetch});
    }
    needed.sort((a,b)=>a.distance-b.distance);
    for (const item of needed.slice(0,MAX_READS-this.pending.size)) {
      item.id=`${this.revision}:${item.key}:${++this.sequence}`;
      item.bounds=boundsFor(item.cx,item.cz);
      item.keepUntil=this.now+RETAIN_MS;
      this.pending.set(item.id,item);
      this.chunks.set(item.key,item);
      this.worker.postMessage({type:'load',id:item.id,bounds:item.bounds,origin:this.origin,prefetch:item.prefetch});
    }
  }

  receive(data) {
    if (data.type === 'bytes') {
      if (data.revision === this.revision) this.callbacks.bytes(data);
      return;
    }
    if (!data.id.startsWith(`${this.revision}:`)) return;
    const item=this.chunks.get(data.id.split(':')[1]);
    if (item?.id !== data.id) return;
    if (data.type === 'base' || data.type === 'failed') {
      this.pending.delete(item.id);
      this.callbacks[data.type === 'base' ? 'base' : 'error'](data,item);
      this.fill();
    } else this.callbacks[data.type]?.(data,item);
  }
}
