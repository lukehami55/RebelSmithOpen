// Growable packet builders for this kit. Colours are linear and stored as their
// square root (gamma 2) so dark paint keeps precision in 8 bits; materials.js decodes them.
import {STRIDE} from '../../core/packets.js';

// Extra attribute per material: {name, itemSize}.
export const LAYOUT={
  bldgWall:{extra:'aWall',size:2},      // metres below the roof line, code*256+seed
  bldgRoof:{extra:'aRoof',size:1},      // code*256+seed
  bldgOpening:{extra:'aOpen',size:4,second:'aCase'},   // width, height, style*256+seed, reveal depth (m); aCase: casing colour (packed), kind*2+width
  bldgFacade:{extra:'aFacade',size:4},  // floor height, building height, bay width, style*256+seed
  bldgTrim:{extra:'aTrim',size:2},      // finish code, distance at which the piece has dithered away (0 never)
  bldgDetail:{extra:'aTrim',size:2},    // the same, dithered
  bldgSign:{extra:null,size:0},
  bldgFar:{extra:'aFar',size:4,bytes:true},   // window width, height, sill (fractions), kind
};
const UV=new Set(['bldgWall','bldgRoof','bldgOpening','bldgFacade','bldgSign','bldgFar']);

class Buffer {
  constructor(material,lod,castShadow,fade=0) {
    Object.assign(this,{material,lod,castShadow,fade,count:0,indices:0});
    const l=LAYOUT[material];
    this.size=l.size;this.name=l.extra;this.hasUV=UV.has(material);
    this.cap=512;this.icap=1024;
    this.p=new Float32Array(this.cap*3);this.n=new Int16Array(this.cap*3);
    this.t=this.hasUV?new Float32Array(this.cap*2):null;
    this.c=new Uint8Array(this.cap*3);
    this.bytes=Boolean(l.bytes);
    this.x=this.size?new (this.bytes?Uint8Array:Float32Array)(this.cap*this.size):null;
    this.second=l.second ?? null;
    this.y=this.second?new Float32Array(this.cap*2):null;
    this.i=new Uint32Array(this.icap);
    this.parts=[];this.owner='';
  }
  grow() {
    this.cap*=2;
    const g=(a,k)=>{const b=new a.constructor(this.cap*k);b.set(a);return b;};
    this.p=g(this.p,3);this.n=g(this.n,3);this.c=g(this.c,3);
    if (this.t) this.t=g(this.t,2);
    if (this.x) this.x=g(this.x,this.size);
    if (this.y) this.y=g(this.y,2);
  }
  vertex(x,y,z,nx,ny,nz,u,v,color,e) {
    if (this.count===this.cap) this.grow();
    const k=this.count++,q=k*3;
    this.p[q]=x;this.p[q+1]=y;this.p[q+2]=z;
    this.n[q]=nx*32767;this.n[q+1]=ny*32767;this.n[q+2]=nz*32767;
    for (let a=0;a<3;a++) this.c[q+a]=Math.round(Math.sqrt(Math.max(0,Math.min(1,color[a])))*255);
    if (this.t) {this.t[k*2]=u;this.t[k*2+1]=v;}
    if (this.x) for (let a=0;a<this.size;a++) this.x[k*this.size+a]=e?.[a] ?? 0;
    return k;
  }
  tri(a,b,c) {
    // A new part begins wherever the owner changes. Ranges are whole triangles.
    const id=this.sink?.owner ?? '';
    if (id!==this.owner || !this.parts.length) {this.owner=id;this.parts.push({id,start:this.indices,count:0});}
    this.parts[this.parts.length-1].count+=3;
    if (this.indices+3>this.icap) {const n=new Uint32Array(this.icap*=2);n.set(this.i);this.i=n;}
    this.i[this.indices++]=a;this.i[this.indices++]=b;this.i[this.indices++]=c;
  }
  packet() {
    if (!this.indices) return null;
    const n=this.count,bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    for (let k=0;k<n*3;k+=3) for (let a=0;a<3;a++) {
      const v=this.p[k+a];
      if (v<bounds[a]) bounds[a]=v;
      if (v>bounds[a+3]) bounds[a+3]=v;
    }
    const index=n>65535?this.i.slice(0,this.indices):Uint16Array.from(this.i.subarray(0,this.indices));
    const packet={material:this.material,position:this.p.slice(0,n*3),normal:this.n.slice(0,n*3),color:this.c.slice(0,n*3),
      index,castShadow:this.castShadow,receiveShadow:true,lod:this.lod,bounds};
    // The shader dithers these pieces out over the same distances, so the packet can be dropped beyond the end.
    const parts=this.parts.filter(q=>q.id);
    if (parts.length) packet.parts=parts;
    if (this.fade) packet.fade=[this.fade*.68,this.fade];
    if (this.t) packet.uv=this.t.slice(0,n*2);
    if (this.x) packet.extra={[this.name]:{array:this.x.slice(0,n*this.size),itemSize:this.size,normalized:this.bytes}};
    if (this.y) packet.extra[this.second]={array:this.y.slice(0,n*2),itemSize:2,normalized:false};
    return packet;
  }
}

// Close detail of a tile built in stages (world/worker.js): the structure pass counts what the detail would hold, so every
// decision that reads those counts is the same, but keeps none of it.
class Tally {
  constructor(material,fade) {Object.assign(this,{material,lod:'near',castShadow:false,fade,count:0,indices:0,parts:[],owner:''});}
  vertex() {return this.count++;}
  tri() {
    const id=this.sink?.owner ?? '';
    if (id!==this.owner || !this.parts.length) {this.owner=id;this.parts.push({id,start:this.indices,count:0});}
    this.parts[this.parts.length-1].count+=3;
    this.indices+=3;
  }
  packet() {return null;}
}

export class Sink {
  constructor() {this.buffers=new Map();this.kinds=new Map();this.colliders=[];this.stats={};this.kind='other';this.owner='';this.panes=null;}
  /** Everything emitted until the next call belongs to `id` ('' none): index ranges, and colliders with their material. */
  own(id,material) {
    for (let k=this.first ?? 0;k<this.colliders.length;k++) if (this.owner && !this.colliders[k].id) Object.assign(this.colliders[k],{id:this.owner,material:this.colliders[k].material ?? this.material});
    this.first=this.colliders.length;this.owner=id ?? '';this.material=material;
    this.panes=id?[]:null;
  }
  /** lod 'all' is always drawn; 'near' only adds detail on top and never repeats an 'all' surface. */
  buf(material,lod='all',castShadow=lod==='all') {
    const key=material+lod+castShadow;
    let b=this.buffers.get(key);
    if (!b) {this.buffers.set(key,b=new Buffer(material,lod,castShadow));b.sink=this;}
    return b;
  }
  /** Detail that dithers away by `fade` metres. Its material discards; the shell's never does. */
  near(material,fade) {
    if (material==='bldgTrim') material='bldgDetail';
    const key=material+'near'+fade;
    let b=this.buffers.get(key);
    if (!b) {this.buffers.set(key,b=this.tally?new Tally(material,fade):new Buffer(material,'near',false,fade));b.sink=this;}
    return b;
  }
  instance(kind,x,y,z,yaw,sx=1,sy=1,sz=1,variant=0,color=[1,1,1],extra=0) {
    let a=this.kinds.get(kind);
    if (!a) this.kinds.set(kind,a=[]);
    a.push(x,y,z,yaw,sx,sy,sz,variant,color[0],color[1],color[2],extra);
  }
  counts() {
    const o={all:0,near:0,far:0};
    for (const b of this.buffers.values()) o[b.lod]+=b.indices/3;
    return o;
  }
  output() {
    // extra: whole packets of other kits' materials (garage decks and their paint).
    return {meshes:[...[...this.buffers.values()].map(b=>b.packet()).filter(Boolean),...(this.extra ?? [])],
      instances:[...this.kinds].map(([kind,a])=>({kind,count:a.length/STRIDE,data:Float32Array.from(a)})),
      colliders:this.colliders,signs:this.signs,fuel:this.fuel};
  }
}

/** Flat polygon (3D points, counter-clockwise from the front). uv(point)->[u,v]; extra(point,i)->[...] or array. */
export function polygon(b,pts,color,uv=null,extra=null) {
  let nx=0,ny=0,nz=0;
  for (let i=0;i<pts.length;i++) {
    const a=pts[i],c=pts[(i+1)%pts.length];
    nx+=(a[1]-c[1])*(a[2]+c[2]);ny+=(a[2]-c[2])*(a[0]+c[0]);nz+=(a[0]-c[0])*(a[1]+c[1]);
  }
  const l=Math.hypot(nx,ny,nz);
  if (!(l>1e-7)) return;
  nx/=l;ny/=l;nz/=l;
  const base=b.count;
  pts.forEach((p,i)=>{
    const t=uv?uv(p,i):null;
    b.vertex(p[0],p[1],p[2],nx,ny,nz,t?t[0]:0,t?t[1]:0,color,typeof extra==='function'?extra(p,i):extra);
  });
  for (let i=1;i<pts.length-1;i++) b.tri(base,base+i,base+i+1);
}

/** Box in a face frame. F(s,y,o) -> world point; s right, o outward. Skips faces listed in `skip` (chars of "bflrud"). */
export function box(b,F,s0,s1,y0,y1,o0,o1,color,extra=null,skip='') {
  const q=(a,c,d,e)=>polygon(b,[a,c,d,e],color,null,extra);
  if (!skip.includes('f')) q(F(s0,y0,o1),F(s1,y0,o1),F(s1,y1,o1),F(s0,y1,o1));
  if (!skip.includes('b')) q(F(s1,y0,o0),F(s0,y0,o0),F(s0,y1,o0),F(s1,y1,o0));
  if (!skip.includes('l')) q(F(s0,y0,o0),F(s0,y0,o1),F(s0,y1,o1),F(s0,y1,o0));
  if (!skip.includes('r')) q(F(s1,y0,o1),F(s1,y0,o0),F(s1,y1,o0),F(s1,y1,o1));
  if (!skip.includes('u')) q(F(s0,y1,o1),F(s1,y1,o1),F(s1,y1,o0),F(s0,y1,o0));
  if (!skip.includes('d')) q(F(s0,y0,o0),F(s1,y0,o0),F(s1,y0,o1),F(s0,y0,o1));
}

/** Upright cylinder, n-sided, smooth. */
export function post(b,x,z,y0,y1,r0,r1,n,color,extra=null,cap=true) {
  const base=b.count;
  for (let i=0;i<=n;i++) {
    const a=i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
    b.vertex(x+c*r0,y0,z+s*r0,c,0,s,0,0,color,extra);
    b.vertex(x+c*r1,y1,z+s*r1,c,0,s,0,0,color,extra);
  }
  for (let i=0;i<n;i++) {
    const k=base+i*2;
    b.tri(k,k+1,k+3);b.tri(k,k+3,k+2);
  }
  if (cap) polygon(b,Array.from({length:n},(_,i)=>{const a=-i/n*Math.PI*2;return [x+Math.cos(a)*r1,y1,z+Math.sin(a)*r1];}),color,null,extra);
}
