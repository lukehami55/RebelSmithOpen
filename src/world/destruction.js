// Taking drawn things apart: which triangles belong to a thing, removing them from their packet,
// lifting them out as loose pieces, and cutting a convex hole through a wall. Pure.

/** A stable name for a collider: its own id, or its kind and place. */
export const keyOf=c=>c.id ?? `${c.kind}@${c.type==='cylinder'?`${c.x.toFixed(1)},${c.z.toFixed(1)}`:`${c.ring[0][0].toFixed(1)},${c.ring[0][1].toFixed(1)}`}`;

export function inRing(ring,x,z) {
  let inside=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[i],b=ring[j];
    if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) inside=!inside;
  }
  return inside;
}
/** Distance outside a ring, 0 within. */
export function ringGap(ring,x,z) {
  if (inRing(ring,x,z)) return 0;
  let best=Infinity;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[j],b=ring[i],ux=b[0]-a[0],uz=b[1]-a[1],l=ux*ux+uz*uz || 1,t=Math.max(0,Math.min(1,((x-a[0])*ux+(z-a[1])*uz)/l));
    best=Math.min(best,Math.hypot(x-a[0]-ux*t,z-a[1]-uz*t));
  }
  return best;
}
export const ringArea=ring=>{let a=0;for (let i=0,j=ring.length-1;i<ring.length;j=i++) a+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];return Math.abs(a/2);};

/** Triangle numbers of a packet that carry an id, or null when the packet has no parts. */
export function partTriangles(packet,id) {
  if (!packet.parts) return null;
  const out=[];
  for (const p of packet.parts) if (p.id===id) for (let t=p.start/3;t<(p.start+p.count)/3;t++) if (alive(packet,t)) out.push(t);
  return out;
}
const alive=(packet,t)=>packet.index[t*3]!==packet.index[t*3+1];

/** Triangles whose centre passes test(x,y,z), looked for only inside box [x0,y0,z0,x1,y1,z1]. `from` limits the search. */
export function findTriangles(packet,box,test,from=null) {
  const {position:p,index:ix,bounds:b}=packet,out=[];
  if (b && (b[0]>box[3] || b[3]<box[0] || b[1]>box[4] || b[4]<box[1] || b[2]>box[5] || b[5]<box[2])) return out;
  const n=from?from.length:ix.length/3;
  for (let k=0;k<n;k++) {
    const t=from?from[k]:k,a=ix[t*3]*3,c=ix[t*3+1]*3,d=ix[t*3+2]*3;
    if (a===c) continue;
    const x=(p[a]+p[c]+p[d])/3,y=(p[a+1]+p[c+1]+p[d+1])/3,z=(p[a+2]+p[c+2]+p[d+2])/3;
    if (x<box[0] || x>box[3] || y<box[1] || y>box[4] || z<box[2] || z>box[5]) continue;
    if (test(x,y,z,t)) out.push(t);
  }
  return out;
}
/** Triangles whose own box meets a box. */
export function touchingTriangles(packet,box,from=null) {
  const {position:p,index:ix,bounds:b}=packet,out=[];
  if (b && (b[0]>box[3] || b[3]<box[0] || b[1]>box[4] || b[4]<box[1] || b[2]>box[5] || b[5]<box[2])) return out;
  const n=from?from.length:ix.length/3;
  for (let k=0;k<n;k++) {
    const t=from?from[k]:k,a=ix[t*3]*3,c=ix[t*3+1]*3,d=ix[t*3+2]*3;
    if (a===c) continue;
    let meets=true;
    for (let i=0;i<3 && meets;i++) {const u=p[a+i],v=p[c+i],w=p[d+i];if (u<box[i] && v<box[i] && w<box[i] || u>box[i+3] && v>box[i+3] && w>box[i+3]) meets=false;}
    if (meets) out.push(t);
  }
  return out;
}

/** Remove triangles for good. Returns the index range touched [start,end) or null. */
export function collapse(packet,triangles) {
  if (!triangles.length) return null;
  const ix=packet.index;
  packet.touched=true; // close detail that was changed is not folded away again
  let lo=Infinity,hi=-1;
  for (const t of triangles) {ix[t*3+1]=ix[t*3+2]=ix[t*3];lo=Math.min(lo,t*3);hi=Math.max(hi,t*3+3);}
  return [lo,hi];
}

/** The attributes of a packet: [{name,array,size,normalized}], position first. */
export function attributesOf(packet) {
  const out=[{name:'position',array:packet.position,size:3,normalized:false}];
  if (packet.normal) out.push({name:'normal',array:packet.normal,size:3,normalized:!(packet.normal instanceof Float32Array)});
  if (packet.uv) out.push({name:'uv',array:packet.uv,size:2,normalized:false});
  if (packet.color) out.push({name:'color',array:packet.color,size:packet.colorSize ?? 3,normalized:!(packet.color instanceof Float32Array)});
  for (const [name,a] of Object.entries(packet.extra ?? {})) out.push({name,array:a.array,size:a.itemSize,normalized:Boolean(a.normalized)});
  return out;
}
/** A loose copy of some triangles: flat corners of `stride` numbers each, with the layout they came from. */
export function lift(packet,triangles) {
  const layout=attributesOf(packet),stride=layout.reduce((s,a)=>s+a.size,0),data=new Float32Array(triangles.length*3*stride);
  let o=0;
  for (const t of triangles) for (let k=0;k<3;k++) {
    const v=packet.index[t*3+k];
    for (const a of layout) for (let i=0;i<a.size;i++) data[o++]=a.array[v*a.size+i];
  }
  return {material:packet.material,layout:layout.map(({name,size,normalized,array})=>({name,size,normalized,type:array.constructor})),stride,data,count:triangles.length*3};
}
export function merge(pieces) {
  const total=pieces.reduce((s,p)=>s+p.count,0),first=pieces[0],data=new Float32Array(total*first.stride);
  let o=0;
  for (const p of pieces) {data.set(p.data.subarray(0,p.count*p.stride),o);o+=p.count*p.stride;}
  return {...first,data,count:total};
}

/** Cut a loose piece by a convex solid, planes [nx,ny,nz,d] with inside n.p<=d: {inside, outside}. */
export function cut(piece,planes) {
  const {stride:S,data,count}=piece,inside=[],outside=[],side=(v,p)=>v[0]*p[0]+v[1]*p[1]+v[2]*p[2]-p[3];
  const fan=(poly,out)=>{for (let k=1;k<poly.length-1;k++) for (const v of [poly[0],poly[k],poly[k+1]]) for (let i=0;i<S;i++) out.push(v[i]);};
  for (let t=0;t<count;t+=3) {
    let poly=[0,1,2].map(k=>Array.from(data.subarray((t+k)*S,(t+k+1)*S)));
    if (planes.some(p=>side(poly[0],p)>=-1e-6 && side(poly[1],p)>=-1e-6 && side(poly[2],p)>=-1e-6)) {fan(poly,outside);continue;}
    for (const p of planes) {
      const d=poly.map(v=>side(v,p));
      if (d.every(v=>v<=1e-6)) continue;
      if (d.every(v=>v>=-1e-6)) {fan(poly,outside);poly=null;break;}
      const keep=[],drop=[];
      for (let k=0;k<poly.length;k++) {
        const a=poly[k],b=poly[(k+1)%poly.length],u=d[k],v=d[(k+1)%poly.length];
        (u<=0?keep:drop).push(a);
        if ((u<=0)!==(v<=0)) {const s=u/(u-v),m=a.map((q,i)=>q+(b[i]-q)*s);keep.push(m);drop.push(m);}
      }
      if (drop.length>2) fan(drop,outside);
      poly=keep.length>2?keep:null;
      if (!poly) break;
    }
    if (poly) fan(poly,inside);
  }
  const make=list=>({...piece,data:Float32Array.from(list),count:list.length/S});
  return {inside:make(inside),outside:make(outside)};
}

/** Split long triangles until no edge exceeds `most` metres, at most `limit` triangles in all. */
export function subdivide(piece,most=2,limit=12000) {
  const S=piece.stride,queue=[];
  for (let t=0;t<piece.count;t+=3) queue.push([0,1,2].map(k=>piece.data.subarray((t+k)*S,(t+k+1)*S)));
  const out=[];
  while (queue.length) {
    const tri=queue.pop();
    let best=-1,long=most*most;
    if (out.length+queue.length<limit) for (let k=0;k<3;k++) {
      const a=tri[k],b=tri[(k+1)%3],l=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
      if (l>long) {long=l;best=k;}
    }
    if (best<0) {out.push(tri);continue;}
    const a=tri[best],b=tri[(best+1)%3],c=tri[(best+2)%3],m=new Float32Array(S);
    for (let i=0;i<S;i++) m[i]=(a[i]+b[i])/2;
    queue.push([a,m,c],[m,b,c]);
  }
  const data=new Float32Array(out.length*3*S);
  out.forEach((tri,t)=>tri.forEach((v,k)=>data.set(v,(t*3+k)*S)));
  return {...piece,data,count:out.length*3};
}

/** Nine or so planes of a jagged prism through a wall: centre, outward normal, half width, half height, half depth. */
export function holePlanes(x,y,z,nx,ny,nz,rx,ry,depth,random,sides=9) {
  // Frame on the wall: right, up.
  let ux=-nz,uy=0,uz=nx;
  const l=Math.hypot(ux,uz);
  if (l<.2) {ux=1;uz=0;} else {ux/=l;uz/=l;}
  const vx=ny*uz-nz*uy,vy=nz*ux-nx*uz,vz=nx*uy-ny*ux,planes=[],outline=[];
  const turn=random()*6.283;
  for (let k=0;k<sides;k++) {
    const a=turn+(k+(random()-.5)*.55)/sides*6.2832,f=.82+random()*.2;
    outline.push([Math.cos(a)*rx*f,Math.sin(a)*ry*f]);
  }
  const hull=convex(outline);
  for (let k=0;k<hull.length;k++) {
    const [ax,ay]=hull[k],[bx,by]=hull[(k+1)%hull.length],ex=bx-ax,ey=by-ay,m=Math.hypot(ex,ey) || 1,px=ey/m,py=-ex/m;
    const wx=ux*px+vx*py,wy=uy*px+vy*py,wz=uz*px+vz*py;
    planes.push([wx,wy,wz,wx*(x+ux*ax+vx*ay)+wy*(y+uy*ax+vy*ay)+wz*(z+uz*ax+vz*ay)]);
  }
  planes.push([nx,ny,nz,nx*x+ny*y+nz*z+depth],[-nx,-ny,-nz,-(nx*x+ny*y+nz*z)+depth]);
  return {planes,outline:hull.map(([a,b])=>[x+ux*a+vx*b,y+uy*a+vy*b,z+uz*a+vz*b]),flat:hull,u:[ux,uy,uz],v:[vx,vy,vz]};
}
function convex(points) { // counter-clockwise hull
  const p=[...points].sort((a,b)=>a[0]-b[0] || a[1]-b[1]),cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=list=>{
    const h=[];
    for (const q of list) {while (h.length>1 && cross(h[h.length-2],h[h.length-1],q)<=0) h.pop();h.push(q);}
    h.pop();
    return h;
  };
  return [...half(p),...half(p.reverse())];
}
export const insidePlanes=(planes,x,y,z)=>planes.every(p=>p[0]*x+p[1]*y+p[2]*z<=p[3]+1e-6);

/**
 * What a destroyed id removes from a tile: triangles per packet and colliders. `ring` and `box` find
 * unlabelled triangles; `others` are footprints that must keep theirs.
 */
export function belongings(tile,id,{ring=null,box=null,others=[],overhang=1.1}={}) {
  const packets=[],colliders=(tile.colliders ?? []).filter(c=>keyOf(c)===id);
  for (const packet of tile.packets ?? tile.meshes ?? []) {
    let list=partTriangles(packet,id);
    if (!list && ring && box && /^(bldg|rec|yard|dock|boat)/.test(packet.material)) list=findTriangles(packet,box,(x,y,z)=>{
      const g=ringGap(ring,x,z);
      return g===0 || g<overhang && others.every(o=>ringGap(o,x,z)>g);
    });
    if (list?.length) packets.push({packet,triangles:list});
  }
  return {packets,colliders};
}

/** The record of a session: what was destroyed and must stay so when its tile returns. */
export function createRecord() {
  const gone=new Map();
  return {
    get size() {return gone.size;},
    has:id=>gone.has(id),
    add(id,entry={}) {gone.set(id,entry);return entry;},
    get:id=>gone.get(id),
    entries:()=>gone.entries(),
    clear() {gone.clear();},
  };
}
