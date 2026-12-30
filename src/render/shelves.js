// The still meshes of one look, end to end in a few large buffers.
//
// What a draw costs the graphics driver is mostly the change of buffers before it: 1,200 meshes from 1,200 sets of buffers take
// four to five times as long as the same meshes out of six. So once a mesh has stood unchanged for a while it is copied, with others
// of its look, onto a shelf: one buffer of corners and one of indices, made at one go and never written again. Its own buffers are
// let go of. When it changes it leaves its shelf and three sends it anew; a shelf half empty is copied together with what waits.
//
// A kind of which there is little never fills a large shelf: after a longer wait it gets a small one, and the next of its layout takes
// that one's meshes along, so that there is never more than one small shelf or two of a layout.
//
// Three short numbers or three bytes are laid down as four: no card here reads three, and the browser keeps a second, widened copy of the
// whole buffer for them.
//
// Copying is done a little each frame, and a shelf is drawn from only when all of it is on the card.
const KINDS=new Map([[Float32Array,5126],[Int16Array,5122],[Uint16Array,5123],[Int8Array,5120],[Uint8Array,5121],[Uint8ClampedArray,5121]]);
const ONE=new Map([[Int16Array,32767],[Uint16Array,65535],[Int8Array,127],[Uint8Array,255],[Uint8ClampedArray,255]]);
const FULL=6e6,LEAST=1.2e6,PATIENCE=90,LONG=600,WORK=.5,SEND=5e5,FREE=6; // bytes of a shelf, below which it is a small one; frames to wait for more, and for a small one; ms of copying, bytes sent and meshes let go of a frame

/** How a geometry's corners lie on a shelf, or null where it cannot go on one. The same object for the same set of attributes. */
const layouts=new Map();
export function layoutOf(g) {
  if (!g.index?.array || g.isInstancedBufferGeometry || Object.keys(g.morphAttributes).length) return null;
  const n=g.attributes.position?.count,parts=[];
  let stride=0,key='';
  for (const name in g.attributes) {
    const a=g.attributes[name],type=a.array && KINDS.get(a.array.constructor);
    if (!type || a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || a.count!==n || a.gpuType!==undefined && a.gpuType!==1015) return null; // 1015: FloatType, as every shader here reads them
    const {constructor:Kind}=a.array,fourth=a.itemSize===3 && Kind!==Float32Array?a.normalized?ONE.get(Kind):1:null; // what a shader that wants four gets for a missing one
    parts.push({name,type,size:a.itemSize,normalized:a.normalized,at:stride,Kind,fourth});
    stride+=a.itemSize*a.array.BYTES_PER_ELEMENT+3&~3;
    key+=`${name}:${type}:${a.itemSize}:${a.normalized}|`;
  }
  if (!parts.length) return null;
  let l=layouts.get(key);
  if (!l) layouts.set(key,l={key,parts,stride});
  return l;
}

/**
 * n corners of one attribute into their places on a shelf, a word of four bytes at a time: into[o] is the first of them, step words lie
 * between two. Whatever the numbers are, only words are moved: one loop that knows its arrays is many times faster than one for all kinds.
 * False: this one cannot be read in words.
 */
export function lay({size,Kind,fourth},from,into,o,step,n) {
  const wide=Kind.BYTES_PER_ELEMENT,words=size*wide/4;
  if (fourth!==null && size===3) {
    if (wide===2) {
      const a=new Uint16Array(from.buffer,from.byteOffset,n*3),last=(fourth&65535)<<16;
      for (let v=0,k=0;v<n;v++,k+=3,o+=step) {into[o]=a[k]|a[k+1]<<16;into[o+1]=a[k+2]|last;}
      return true;
    }
    const a=new Uint8Array(from.buffer,from.byteOffset,n*3),last=(fourth&255)<<24;
    for (let v=0,k=0;v<n;v++,k+=3,o+=step) into[o]=a[k]|a[k+1]<<8|a[k+2]<<16|last;
    return true;
  }
  if (words%1 || from.byteOffset%4) return false;
  const a=new Uint32Array(from.buffer,from.byteOffset,n*words);
  if (words===1) for (let v=0;v<n;v++,o+=step) into[o]=a[v];
  else if (words===2) for (let v=0,k=0;v<n;v++,k+=2,o+=step) {into[o]=a[k];into[o+1]=a[k+1];}
  else if (words===3) for (let v=0,k=0;v<n;v++,k+=3,o+=step) {into[o]=a[k];into[o+1]=a[k+1];into[o+2]=a[k+2];}
  else for (let v=0,k=0;v<n;v++,o+=step) for (let c=0;c<words;c++) into[o+c]=a[k++];
  return true;
}

export class Shelves {
  /** clean(member): is all it holds on the card as it stands? A member: {mesh, geometry, look, turn: raised at each change}.
   *  moved(): other vertex arrays than three's are bound now. */
  constructor(renderer,clean,moved=()=>{}) {
    const gl=this.gl=renderer.getContext();
    this.clean=clean;this.moved=moved;
    this.multi=gl.getExtension?.('WEBGL_multi_draw') ?? null;
    this.on=true;  // are shelves made?
    this.use=true; // are they drawn from (A/B in one page)?
    this.waiting=new Map(); // look -> members, all of one layout
    this.shelves=new Set();
    this.specks=new Map(); // layout -> a shelf of three corners
    this.making=null;
    this.shed=[];
    this.ticks=0;this.more=false; // more: one was just done, so look at once whether another is due
    this.since=new Map(); // layout -> the tick from which its meshes wait
    this.least=LEAST;this.long=LONG;
    this.stats={shelved:0,made:0,bytes:0,left:0};
  }
  /** A mesh that has stood still for a while. */
  offer(m) {
    if (m.waits || m.shut) return;
    const layout=m.layout=layoutOf(m.geometry);
    if (!layout) {m.shut=true;return;}
    m.waits=true;
    const list=this.waiting.get(m.look);
    if (list) list.push(m);else this.waiting.set(m.look,[m]);
  }
  /** It changed, or is gone. */
  drop(m) {
    const {shelf}=m;
    m.waits=false;
    if (!shelf) return;
    m.shelf=null;shelf.members.delete(m);shelf.live-=m.bytes;
    this.stats.shelved--;this.stats.left++;
    if (!shelf.members.size) this.remove(shelf);
  }
  remove(shelf) {
    if (!this.shelves.delete(shelf)) return;
    const {gl}=this;
    for (const v of shelf.arrays.values()) gl.deleteVertexArray(v);
    gl.deleteBuffer(shelf.corners);gl.deleteBuffer(shelf.index);
    this.stats.bytes-=shelf.size;
  }
  /** Once a picture, before anything of it is drawn. */
  tick() {
    for (let k=0;k<FREE && this.shed.length;k++) {const m=this.shed.pop();if (m.shelf) this.release(m);}
    if (!this.on) return;
    if (this.making) {this.make(this.making);return;}
    if (++this.ticks%15 && !this.more) return;
    this.more=false;
    const by=new Map(),{since,ticks}=this;
    for (const [look,list] of this.waiting) {
      const kept=list.filter(m=>m.waits);
      if (!kept.length) {this.waiting.delete(look);continue;}
      this.waiting.set(look,kept);
      const met=new Set();
      for (const m of kept) {
        let q=by.get(m.layout);
        if (!q) by.set(m.layout,q={bytes:0,two:false});
        q.bytes+=bytesOf(m);q.two||=met.has(m.layout);met.add(m.layout); // two of one look: they will be one draw
      }
    }
    for (const l of since.keys()) if (!by.has(l)) since.delete(l);
    let layout=null,most=0;
    for (const [l,{bytes,two}] of by) {
      if (!since.has(l)) since.set(l,ticks);
      const waited=ticks-since.get(l);
      if (bytes>most && (bytes>=FULL || bytes>=this.least && waited>=PATIENCE || two && waited>=this.long)) {layout=l;most=bytes;}
    }
    if (layout) {since.delete(layout);this.begin(layout);}
  }
  /** The next shelf: what waits of a layout, and what lies on small shelves of it. */
  begin(layout) {
    for (const s of this.shelves) if (s.layout===layout && s.size<this.least) for (const m of s.members) this.offer(m);
    // The looks with most waiting, each whole: the fewer shelves a look lies on, the fewer changes it takes to draw.
    const looks=[],members=[];
    for (const list of this.waiting.values()) {
      const those=list.filter(m=>m.waits && m.layout===layout);
      if (those.length) looks.push([those.reduce((n,m)=>n+bytesOf(m),0),those]);
    }
    let size=0;
    for (const [,those] of looks.sort((a,b)=>b[0]-a[0])) for (const m of those) if (size<FULL) {members.push(m);size+=bytesOf(m);}
    let corners=0,indices=0;
    for (const m of members) {corners+=m.geometry.attributes.position.count;indices+=m.geometry.index.count;}
    const data=new ArrayBuffer(corners*layout.stride);
    this.making={layout,members,next:0,corner:0,at:0,data,words:new Uint32Array(data),index:new Uint32Array(indices),starts:new Map(),shelf:null,sent:0};
  }
  make(job) {
    const {gl}=this;
    if (job.next<job.members.length) {
      const until=performance.now()+WORK;
      do this.copy(job,job.members[job.next++]);while (job.next<job.members.length && performance.now()<until);
      return;
    }
    if (!job.shelf) {
      const size=job.data.byteLength+job.index.byteLength;
      job.shelf={layout:job.layout,corners:gl.createBuffer(),index:gl.createBuffer(),arrays:new Map(),members:new Set(),live:0,size,starts:null,counts:null,n:0,list:[]};
      // A buffer must be known for one of indices before anything else is done with it.
      gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,job.shelf.index);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
      this.moved();
      for (const [b,l] of [[job.shelf.corners,job.data.byteLength],[job.shelf.index,job.index.byteLength]]) {gl.bindBuffer(gl.COPY_WRITE_BUFFER,b);gl.bufferData(gl.COPY_WRITE_BUFFER,l,gl.STATIC_DRAW);}
      gl.bindBuffer(gl.COPY_WRITE_BUFFER,null);
      this.shelves.add(job.shelf);this.stats.bytes+=size;this.stats.made++;
      return;
    }
    const first=job.data.byteLength,all=first+job.index.byteLength;
    if (job.sent<all) {
      const inCorners=job.sent<first,from=inCorners?job.sent:job.sent-first,n=Math.min(SEND,(inCorners?first:all-first)-from);
      gl.bindBuffer(gl.COPY_WRITE_BUFFER,inCorners?job.shelf.corners:job.shelf.index);
      gl.bufferSubData(gl.COPY_WRITE_BUFFER,from,new Uint8Array(inCorners?job.data:job.index.buffer,from,n));
      gl.bindBuffer(gl.COPY_WRITE_BUFFER,null);
      job.sent+=n;
      return;
    }
    // All there: from this frame on they are drawn from here, those that have not changed meanwhile.
    this.making=null;this.more=true;
    const {shelf}=job;
    for (const [m,s] of job.starts) {
      if (!m.waits || m.turn!==s.turn || !this.clean(m,m.geometry)) {if (m.waits) {m.waits=false;m.quiet=0;}continue;}
      if (m.shelf) this.drop(m);
      m.waits=false;m.shelf=shelf;m.start=s.at;m.bytes=s.bytes;
      shelf.members.add(m);shelf.live+=s.bytes;
      this.shed.push(m);
      this.stats.shelved++;
    }
    for (const [look,list] of this.waiting) {const kept=list.filter(m=>m.waits);if (kept.length) this.waiting.set(look,kept);else this.waiting.delete(look);}
    if (!shelf.members.size) this.remove(shelf);
    // What is left on a shelf mostly empty waits for the next one.
    for (const s of this.shelves) if (s!==shelf && s.live<s.size*.45) for (const m of s.members) this.offer(m);
  }
  copy(job,m) {
    if (!m.waits || !m.geometry.index.array) return;
    const g=m.geometry,{parts,stride}=job.layout,n=g.attributes.position.count,ix=g.index.array,base=job.corner;
    parts.forEach(p=>{
      const from=g.attributes[p.name].array;
      if (lay(p,from,job.words,(base*stride+p.at)/4,stride/4,n)) return;
      const to=new p.Kind(job.data),w=to.BYTES_PER_ELEMENT,step=stride/w,{size,fourth}=p;
      let o=(base*stride+p.at)/w;
      for (let v=0,k=0;v<n;v++,o+=step) {for (let c=0;c<size;c++) to[o+c]=from[k++];if (fourth!==null) to[o+3]=fourth;}
    });
    for (let k=0;k<ix.length;k++) job.index[job.at+k]=ix[k]+base;
    job.starts.set(m,{at:job.at,turn:m.turn,bytes:bytesOf(m)});
    job.corner+=n;job.at+=ix.length;
  }
  /** Its own buffers go. */
  release(m) {m.releasing=true;m.arrays.length=0;m.geometry.dispose();m.releasing=false;}
  /** The vertex array of a shelf for a program, as three would make it. */
  arrays(shelf,program) {
    let v=shelf.arrays.get(program);
    if (v) return v;
    const {gl}=this,at=program.getAttributes();
    shelf.arrays.set(program,v=gl.createVertexArray());
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER,shelf.corners);
    for (const p of shelf.layout.parts) {
      const location=at[p.name]?.location ?? -1,size=p.fourth===null?p.size:4;
      if (location<0) continue;
      gl.enableVertexAttribArray(location);
      if (at[p.name].type===gl.INT || at[p.name].type===gl.UNSIGNED_INT) gl.vertexAttribIPointer(location,size,p.type,shelf.layout.stride,p.at);
      else gl.vertexAttribPointer(location,size,p.type,p.normalized,shelf.layout.stride,p.at);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,shelf.index);
    return v;
  }
  /** Three corners in one spot from a shelf of such corners, with the program in use: a mesh is met first from its own buffers, and as it
   *  moved to a shelf, a second into play, the driver had to make each program ready once more, for numbers that lie otherwise. */
  speck(layout,program) {
    const {gl,specks}=this;
    let s=specks.get(layout);
    if (!s) {
      specks.set(layout,s={layout,corners:gl.createBuffer(),index:gl.createBuffer(),arrays:new Map()});
      gl.bindVertexArray(null);
      for (const [target,b,data] of [[gl.ELEMENT_ARRAY_BUFFER,s.index,new Uint32Array(3)],[gl.ARRAY_BUFFER,s.corners,new Uint8Array(3*layout.stride)]]) {gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);gl.bindBuffer(target,null);}
    }
    gl.bindVertexArray(this.arrays(s,program));
    gl.drawElements(gl.TRIANGLES,3,gl.UNSIGNED_INT,0);
    gl.bindVertexArray(null);gl.deleteVertexArray(s.arrays.get(program));s.arrays.clear();
  }
  /** What a draw of this shelf takes: set down with put(), drawn at once. */
  put(shelf,start,count) {
    if (!shelf.starts || shelf.n===shelf.starts.length) {
      const grow=a=>{const b=new Int32Array(Math.max(32,shelf.n*2));if (a) b.set(a);return b;};
      shelf.starts=grow(shelf.starts);shelf.counts=grow(shelf.counts);
    }
    shelf.starts[shelf.n]=start*4;shelf.counts[shelf.n++]=count;
  }
  draw(shelf) {
    const {gl,multi}=this,{starts,counts,n}=shelf;
    shelf.n=0;
    if (!n) return 0;
    if (multi && n>1) {multi.multiDrawElementsWEBGL(gl.TRIANGLES,counts,0,gl.UNSIGNED_INT,starts,0,n);return 1;}
    for (let i=0;i<n;i++) gl.drawElements(gl.TRIANGLES,counts[i],gl.UNSIGNED_INT,starts[i]);
    return n;
  }
}
const bytesOf=m=>m.geometry.attributes.position.count*m.layout.stride+m.geometry.index.count*4;
