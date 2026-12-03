// What a map tile says of its features, left in the tile's own bytes until it is asked for. Decoded whole, the tags of
// one city tile are tens of thousands of strings, most of them provenance nobody reads, held by every worker.
const decoder=new TextDecoder(),KEPT=64,units=String.fromCharCode;

/** Text of some bytes. Plain text is made in the script's own heap: strings from a TextDecoder live outside it, with a handle each. */
export function textOf(buf,from,to) {
  const n=to-from;
  if (n<2048) {
    let plain=true;
    for (let i=from;i<to;i++) if (buf[i]>127) {plain=false;break;}
    if (plain) return n<12?short(buf,from,to):units.apply(null,buf.subarray(from,to));
  }
  return decoder.decode(buf.subarray(from,to));
}
function short(buf,from,to) {
  let s='';
  for (let i=from;i<to;i++) s+=units(buf[i]);
  return s;
}

/** The keys and values of one layer of one tile. */
export class Layer {
  /** keys: strings. spans: start and end of each value's bytes. */
  constructor(buf,keys,spans) {
    this.buf=buf;
    this.spans=Uint32Array.from(spans);
    this.index=new Map();
    this.same=null; // a key may stand twice in the table
    keys.forEach((key,i)=>{
      if (!this.index.has(key)) this.index.set(key,i);
      else (this.same ??= new Map()).set(i,this.index.get(key));
    });
    this.values=new Array(keys.length?spans.length/2:0);
  }
  value(i) {
    if (i*2>=this.spans.length) return undefined;
    const held=this.values[i];
    if (held!==undefined) return held;
    const from=this.spans[i*2],to=this.spans[i*2+1],v=readValue(this.buf,from,to);
    if (to-from<KEPT) this.values[i]=v;
    return v;
  }
  /** Value of a key in a feature whose tag pairs lie at [from,to), or undefined. The last of several counts. */
  find(key,from,to) {
    const want=this.index.get(key),{buf,same}=this;
    if (want===undefined) return undefined;
    let out;
    for (let p=from,found=-1;;) {
      if (p>=to) {if (found>=0) out=this.value(found);break;}
      let k=buf[p++],v;
      if (k>127) {k&=127;for (let s=128,b=128;b>127;s*=128) {b=buf[p++];k+=(b&127)*s;}}
      v=buf[p++];
      if (v>127) {v&=127;for (let s=128,b=128;b>127;s*=128) {b=buf[p++];v+=(b&127)*s;}}
      if ((k===want || same!==null && same.get(k)===want) && v*2<this.spans.length) found=v;
    }
    return out;
  }
}

function readValue(buf,from,to) {
  const p={i:from},view=new DataView(buf.buffer,buf.byteOffset,buf.byteLength);
  let val=null;
  while (p.i<to) {
    const tag=varint(buf,p),fn=tag>>>3,wire=tag&7;
    if (fn===1 && wire===2) {const n=varint(buf,p);val=textOf(buf,p.i,p.i+n);p.i+=n;}
    else if (fn===2 && wire===5) {val=view.getFloat32(p.i,true);p.i+=4;}
    else if (fn===3 && wire===1) {val=view.getFloat64(p.i,true);p.i+=8;}
    else if ((fn===4 || fn===5) && wire===0) val=varint(buf,p);
    else if (fn===6 && wire===0) {const n=varint(buf,p);val=n>>>1^-(n&1);}
    else if (fn===7 && wire===0) val=Boolean(varint(buf,p));
    else if (wire===0) varint(buf,p);
    else if (wire===1) p.i+=8;
    else if (wire===2) {const n=varint(buf,p);p.i+=n;}
    else if (wire===5) p.i+=4;
    else p.i=to;
  }
  return val;
}
function varint(buf,p) {
  let b=buf[p.i++];
  if (b<128) return b;
  let v=b&127,s=128;
  while (p.i<buf.length) {
    b=buf[p.i++];
    v+=(b&127)*s;
    if (b<128) return v;
    s*=128;
  }
  return v;
}

// One kind of tags object per layer name, with a property for every key met so far: t.class reads the tile's bytes.
const kinds=new Map();
function kindNamed(name) {
  let kind=kinds.get(name);
  if (!kind) kinds.set(name,kind={known:new Set(),Tags:class {
    constructor(layer,from,to) {this._layer=layer;this._from=from;this._to=to;}
  }});
  return kind;
}
// Apart from any layer: a getter made where one is in sight would hold its tile for good.
function property(kind,key) {
  kind.known.add(key);
  Object.defineProperty(kind.Tags.prototype,key,{configurable:true,enumerable:true,
    get() {return this._layer.find(key,this._from,this._to);},
    set(value) {Object.defineProperty(this,key,{value,writable:true,enumerable:true,configurable:true});}});
}
/** The kind of object that reads the tags of a layer: new (tagsOf(name,layer))(layer,from,to). */
export function tagsOf(name,layer) {
  const kind=kindNamed(name);
  for (const key of layer.index.keys()) if (!kind.known.has(key)) property(kind,key);
  return kind.Tags;
}
