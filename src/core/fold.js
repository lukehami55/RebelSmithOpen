// Close detail at rest. Trim, frames and fittings are drawn only within a hundred metres or two, yet every tile carries them:
// in a city they outweigh all else. Folded, corners that coincide are kept once, what neighbours share (normal, colour, finish)
// is kept once a run, and the index of plain quads not at all. Unfolding gives back the same numbers, bit for bit.

const LEAST=1500;
const names=packet=>{
  const out=[];
  for (const k of ['normal','uv','color']) if (packet[k]) out.push([k,packet[k]]);
  for (const [k,a] of Object.entries(packet.extra ?? {})) out.push(['.'+k,a.array]);
  return out;
};

/** {n, ...} or null where it would not pay. Reads the packet; changes nothing. */
export function fold(packet) {
  const {position,index}=packet,n=position.length/3;
  if (n<LEAST) return null;
  const list=names(packet).map(([name,array])=>({name,array,size:array.length/n,bytes:new Uint8Array(array.buffer,array.byteOffset,array.byteLength),step:array.byteLength/n}));
  if (list.some(a=>!Number.isInteger(a.size))) return null;
  // Corners, once each.
  const bits=new Int32Array(position.buffer,position.byteOffset,position.length),cap=1<<Math.ceil(Math.log2(n*2)),table=new Int32Array(cap).fill(-1),first=new Int32Array(n),which=new Uint32Array(n);
  let points=0;
  for (let v=0;v<n;v++) {
    const a=bits[v*3],b=bits[v*3+1],c=bits[v*3+2];
    let h=(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791))>>>0;
    h=(h^h>>>15)&cap-1;
    for (;;) {
      const e=table[h];
      if (e<0) {table[h]=points;first[points]=v;which[v]=points++;break;}
      const q=first[e]*3;
      if (bits[q]===a && bits[q+1]===b && bits[q+2]===c) {which[v]=e;break;}
      h=h+1&cap-1;
    }
  }
  if (points>n*.8) return null;
  const corner=new Float32Array(points*3);
  for (let p=0;p<points;p++) {const q=first[p]*3;corner[p*3]=position[q];corner[p*3+1]=position[q+1];corner[p*3+2]=position[q+2];}
  // Runs of vertices that share everything else.
  const same=v=>{for (const {bytes,step} of list) for (let k=v*step,e=k+step;k<e;k++) if (bytes[k]!==bytes[k-step]) return false;return true;};
  const starts=[];
  for (let v=0;v<n;v++) if (!v || !same(v)) {starts.push(v);if (starts.length>n*.5) return null;}
  // Both starts and loose indices address vertices, even when a cell has
  // more than 65535 indices. Span lengths and the original GPU type are independent.
  const VertexIndex=n<=65536?Uint16Array:Uint32Array;
  const runs=VertexIndex.from(starts),shared=list.map(({name,array,size})=>{
    const out=new array.constructor(runs.length*size);
    for (let r=0;r<runs.length;r++) for (let k=0;k<size;k++) out[r*size+k]=array[runs[r]*size+k];
    return {name,size,array:out};
  });
  // The index: stretches of plain quads, and the triangles between them as they are.
  const spans=[],loose=[];
  let cursor=0,quads=0,bare=0;
  const close=()=>{if (quads || bare) spans.push(quads,bare);quads=bare=0;};
  for (let i=0;i<index.length;) {
    const v=index[i];
    if (i+5<index.length && v===cursor && index[i+1]===v+1 && index[i+2]===v+2 && index[i+3]===v && index[i+4]===v+2 && index[i+5]===v+3) {
      if (bare) close();
      quads++;cursor+=4;i+=6;
      continue;
    }
    bare++;
    loose.push(v,index[i+1],index[i+2]);
    cursor=Math.max(cursor,v+1,index[i+1]+1,index[i+2]+1);
    i+=3;
  }
  close();
  return {n,corner,which:points<=65536?Uint16Array.from(which):which,runs,shared,spans:Uint32Array.from(spans),loose:VertexIndex.from(loose),
    count:index.length,wide:index instanceof Uint32Array,extra:Object.fromEntries(Object.entries(packet.extra ?? {}).map(([k,a])=>[k,{itemSize:a.itemSize,normalized:a.normalized}]))};
}

/** The arrays a packet was folded from: {position, index, normal?, uv?, color?, extra?}. */
export function unfold(f) {
  const {n,corner,which,runs,shared,spans,loose}=f,position=new Float32Array(n*3),index=new (f.wide?Uint32Array:Uint16Array)(f.count),out={position,index};
  for (let v=0;v<n;v++) {const q=which[v]*3;position[v*3]=corner[q];position[v*3+1]=corner[q+1];position[v*3+2]=corner[q+2];}
  for (const {name,size,array} of shared) {
    const a=new array.constructor(n*size);
    for (let r=0;r<runs.length;r++) {
      const end=(r+1<runs.length?runs[r+1]:n)*size;
      for (let o=runs[r]*size;o<end;o+=size) for (let k=0;k<size;k++) a[o+k]=array[r*size+k];
    }
    if (name[0]!=='.') out[name]=a;
    else (out.extra ??={})[name.slice(1)]={array:a,...f.extra[name.slice(1)]};
  }
  let i=0,cursor=0,l=0;
  for (let s=0;s<spans.length;s+=2) {
    for (let k=spans[s];k--;) {index[i]=cursor;index[i+1]=cursor+1;index[i+2]=cursor+2;index[i+3]=cursor;index[i+4]=cursor+2;index[i+5]=cursor+3;i+=6;cursor+=4;}
    for (let k=spans[s+1]*3;k--;) {const v=loose[l++];index[i++]=v;if (v>=cursor) cursor=v+1;}
  }
  return out;
}

const CELL=64,BIG=16000;
/**
 * Cuts a large packet into pieces of 64 m, each with its own corners: less to bring out at a time, less drawn. The first
 * takes the packet's place in the list, the others follow at the end (the surface index knows packets by their place).
 */
export function cutNear(packet) {
  const {position:p,index,parts}=packet,n=p.length/3;
  if (n<BIG) return [packet];
  const cells=new Map();
  let part=0;
  const sorted=parts?[...parts].sort((a,b)=>a.start-b.start):null;
  for (let i=0;i<index.length;i+=3) {
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3,key=Math.floor((p[a]+p[b]+p[c])/3/CELL)*65536+Math.floor((p[a+2]+p[b+2]+p[c+2])/3/CELL);
    let cell=cells.get(key);
    if (!cell) cells.set(key,cell={tris:[],parts:[]});
    if (sorted) {
      while (part<sorted.length && i>=sorted[part].start+sorted[part].count) part++;
      const id=part<sorted.length && i>=sorted[part].start?sorted[part].id:null,last=cell.parts.at(-1);
      if (id!==null) {
        if (last && last.id===id && last.start+last.count===cell.tris.length*3) last.count+=3;
        else cell.parts.push({id,start:cell.tris.length*3,count:3});
      }
    }
    cell.tris.push(i);
  }
  if (cells.size<2) return [packet];
  const arrays=names(packet).map(([name,array])=>({name,array,size:array.length/n})),seat=new Int32Array(n),out=[];
  for (const {tris,parts:own} of cells.values()) {
    seat.fill(-1);
    const order=[],ix=new Uint32Array(tris.length*3);
    let o=0;
    for (const i of tris) for (let k=0;k<3;k++) {
      const v=index[i+k];
      if (seat[v]<0) {seat[v]=order.length;order.push(v);}
      ix[o++]=seat[v];
    }
    const m=order.length,bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],take=(array,size)=>{
      const to=new array.constructor(m*size);
      for (let v=0;v<m;v++) for (let k=0;k<size;k++) to[v*size+k]=array[order[v]*size+k];
      return to;
    };
    const piece={...packet,position:take(p,3),index:m>65535?ix:Uint16Array.from(ix),bounds};
    for (let q=0;q<m*3;q+=3) for (let k=0;k<3;k++) {const v=piece.position[q+k];if (v<bounds[k]) bounds[k]=v;if (v>bounds[k+3]) bounds[k+3]=v;}
    if (packet.extra) piece.extra={};
    for (const {name,array,size} of arrays) {
      if (name[0]!=='.') piece[name]=take(array,size);
      else {const k=name.slice(1);piece.extra[k]={...packet.extra[k],array:take(array,size)};}
    }
    if (sorted) piece.parts=own;
    out.push(piece);
  }
  return out;
}
/** Folds what a tile carries only for close by, in place: such a packet has empty arrays and `folded`. */
export function foldNear(packets) {
  for (let i=0,end=packets.length;i<end;i++) {
    if (!packets[i].fade || packets[i].castShadow) continue;
    const [first,...rest]=cutNear(packets[i]);
    packets[i]=first;
    packets.push(...rest);
    for (const p of [first,...rest]) {const f=fold(p);if (f) tuck(p,f);}
  }
}
/** Leaves a packet with its folded form only. */
export function tuck(p,f=p.folded) {
  p.folded=f;p.open=false;
  p.position=new Float32Array(0);p.index=new Uint16Array(0);
  for (const k of ['normal','uv','color']) if (p[k]) p[k]=null;
  if (p.extra) p.extra=null;
}
/** Its arrays again. */
export function spread(p) {
  Object.assign(p,unfold(p.folded));
  p.open=true;
}
/** Bytes a folded packet holds. */
export const foldedBytes=f=>f.corner.byteLength+f.which.byteLength+f.runs.byteLength+f.spans.byteLength+f.loose.byteLength+f.shared.reduce((n,s)=>n+s.array.byteLength,0);
