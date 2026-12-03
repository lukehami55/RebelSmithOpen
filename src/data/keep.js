// What a worker keeps of what it has read, bounded by its weight. Several workers keep their own, so every megabyte here
// is paid a dozen times over: keep what the next tile reads again, no more.
const all=globalThis.keeps ??= new Map(); // for tools/look/memory.mjs

/** Bytes of the arrays an object holds, one level of objects deep. */
export function weigh(value) {
  if (!value || typeof value!=='object') return 16;
  if (ArrayBuffer.isView(value)) return value.byteLength;
  if (value instanceof ArrayBuffer) return value.byteLength;
  let n=64;
  for (const v of Object.values(value)) n+=ArrayBuffer.isView(v) || v instanceof ArrayBuffer?v.byteLength:16;
  return n;
}

/** A Map that lets go of what was used longest ago. of(value) -> bytes; gone(value) is called with what is let go. */
export class Keep {
  constructor(name,{bytes=Infinity,count=Infinity,of=weigh,gone=null}={}) {
    Object.assign(this,{name,most:bytes,count,of,gone,bytes:0,map:new Map()});
    all.set(name,this);
  }
  get size() {return this.map.size;}
  has(key) {return this.map.has(key);}
  get(key) {
    const e=this.map.get(key);
    if (!e) return undefined;
    this.map.delete(key);this.map.set(key,e);
    return e.value;
  }
  set(key,value) {
    this.delete(key);
    const size=this.of(value);
    this.map.set(key,{value,size});
    this.bytes+=size;
    for (const [old,e] of this.map) {
      if (old===key || this.bytes<=this.most && this.map.size<=this.count) break;
      this.map.delete(old);
      this.bytes-=e.size;
      this.gone?.(e.value);
    }
    return this;
  }
  delete(key) {
    const e=this.map.get(key);
    if (!e) return false;
    this.map.delete(key);
    this.bytes-=e.size;
    if (this.gone) this.gone(e.value);
    return true;
  }
}
