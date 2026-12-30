// Taking drawn things apart: which triangles belong to a thing, removing them from their packet,
// lifting them out as loose pieces, and cutting a convex hole through a wall. Pure.
import {noteTriangles} from './undo.js';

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
  noteTriangles(packet,triangles);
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
/** The same without the numbers themselves: [{name,size,normalized,type}]; also of close detail at rest (core/fold.js). */
export function formOf(packet) {
  const f=packet.position?.length?null:packet.folded,form=({name,size,normalized,array})=>({name,size,normalized:Boolean(normalized),type:array.constructor});
  if (!f?.shared) return packet.position?attributesOf(packet).map(form):[];
  return [form({name:'position',size:3,array:f.corner}),...f.shared.map(({name,size,array})=>form(name[0]==='.'?{name:name.slice(1),size,array,normalized:f.extra[name.slice(1)]?.normalized}:{name,size,array,normalized:name!=='uv' && !(array instanceof Float32Array)}))];
}
/** A loose copy of some triangles: flat corners of `stride` numbers each, with the layout they came from. */
export function lift(packet,triangles) {
  const layout=attributesOf(packet),stride=layout.reduce((s,a)=>s+a.size,0),data=new Float32Array(triangles.length*3*stride);
  let o=0;
  for (const t of triangles) for (let k=0;k<3;k++) {
    const v=packet.index[t*3+k];
    for (const a of layout) for (let i=0;i<a.size;i++) data[o++]=a.array[v*a.size+i];
  }
  return {material:packet.material,layout:formOf(packet),stride,data,count:triangles.length*3};
}
export function merge(pieces) {
  const total=pieces.reduce((s,p)=>s+p.count,0),first=pieces[0],data=new Float32Array(total*first.stride);
  let o=0;
  for (const p of pieces) {data.set(p.data.subarray(0,p.count*p.stride),o);o+=p.count*p.stride;}
  return {...first,data,count:total};
}

/** A list of numbers that grows. */
class Run {
  constructor(n=512) {this.a=new Float32Array(n);this.n=0;}
  room(k) {if (this.n+k>this.a.length) {const b=new Float32Array(Math.max(this.a.length*2,this.n+k));b.set(this.a);this.a=b;}}
  put(v) {this.room(v.length);this.a.set(v,this.n);this.n+=v.length;}
  fan(poly) {for (let k=1;k<poly.length-1;k++) {this.put(poly[0]);this.put(poly[k]);this.put(poly[k+1]);}}
  get list() {return this.a.slice(0,this.n);}
}
const EPS=1e-5;
/**
 * Cut a loose piece by several convex solids (plane lists [nx,ny,nz,d], inside n.p<=d). -> {inside, outside, rims}: what
 * any of them takes, what stays, and the new edges [ax,ay,az,bx,by,bz, nx,ny,nz of the face they cut, tag] between the two.
 */
export function carve(piece,solids,options) {const g=carving(piece,solids,options);for (;;) {const n=g.next();if (n.done) return n.value;}}
/** The same a slice at a time: yields every `every` triangles. */
export function* carving(piece,solids,{rims=true,tag=-1,every=400}={}) {
  const {stride:S,data,count}=piece,into=new Run(),rest=new Run(),edges=[],n=[0,0,0];
  const boxes=solids.map(q=>q.box ?? null);
  const split=(poly,k0)=>{
    for (let s=k0;s<solids.length;s++) {
      const planes=solids[s],box=boxes[s];
      if (box) {
        let miss=false;
        for (let i=0;i<3 && !miss;i++) {let lo=Infinity,hi=-Infinity;for (const v of poly) {if (v[i]<lo) lo=v[i];if (v[i]>hi) hi=v[i];}miss=lo>box[i+3] || hi<box[i];}
        if (miss) continue;
      }
      let out=false,all=true;
      for (const p of planes) {
        let most=-Infinity,least=Infinity;
        for (const v of poly) {const d=v[0]*p[0]+v[1]*p[1]+v[2]*p[2]-p[3];if (d>most) most=d;if (d<least) least=d;}
        if (least>=-EPS) {out=true;break;}
        if (most>EPS) all=false;
      }
      if (out) continue;
      if (all) {into.fan(poly);return;}
      let keep=poly;
      const through=[]; // the planes that parted it: along one it only ends at (cut there before) there is no new edge
      for (const p of planes) {
        const d=keep.map(v=>v[0]*p[0]+v[1]*p[1]+v[2]*p[2]-p[3]);
        if (d.every(v=>v<=EPS)) continue;
        if (d.every(v=>v>=-EPS)) {split(keep,s+1);keep=null;break;}
        const a=[],b=[];
        through.push(p);
        for (let k=0;k<keep.length;k++) {
          const u=d[k],w=d[(k+1)%keep.length],P=keep[k],Q=keep[(k+1)%keep.length];
          (u<=0?a:b).push(P);
          if ((u<=0)!==(w<=0)) {const t=u/(u-w),m=new Float32Array(S);for (let i=0;i<S;i++) m[i]=P[i]+(Q[i]-P[i])*t;a.push(m);b.push(m);}
        }
        if (b.length>2) split(b,s+1);
        keep=a.length>2?a:null;
        if (!keep) break;
      }
      if (!keep) return;
      into.fan(keep);
      if (rims) for (let k=0;k<keep.length;k++) {
        const P=keep[k],Q=keep[(k+1)%keep.length];
        for (const p of through) {
          if (Math.abs(P[0]*p[0]+P[1]*p[1]+P[2]*p[2]-p[3])>2e-3 || Math.abs(Q[0]*p[0]+Q[1]*p[1]+Q[2]*p[2]-p[3])>2e-3) continue;
          for (const [t,u] of bare(P,Q,solids,s)) edges.push([P[0]+(Q[0]-P[0])*t,P[1]+(Q[1]-P[1])*t,P[2]+(Q[2]-P[2])*t,P[0]+(Q[0]-P[0])*u,P[1]+(Q[1]-P[1])*u,P[2]+(Q[2]-P[2])*u,n[0],n[1],n[2],tag<0?0:P[tag]]);
          break;
        }
      }
      return;
    }
    rest.fan(poly);
  };
  const all=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (const b of boxes) {if (!b) {all.fill(Infinity,0,3);all.fill(-Infinity,3);all[0]=all[1]=all[2]=-Infinity;all[3]=all[4]=all[5]=Infinity;break;}for (let i=0;i<3;i++) {all[i]=Math.min(all[i],b[i]);all[i+3]=Math.max(all[i+3],b[i+3]);}}
  for (let t=0;t<count;t+=3) {
    if (t%(every*3)===every*3-3) yield;
    const o=t*S;
    // Far from every solid: kept as it is, with nothing made.
    let apart=false;
    for (let i=0;i<3 && !apart;i++) {const u=data[o+i],v=data[o+S+i],w=data[o+S*2+i];apart=Math.min(u,v,w)>all[i+3] || Math.max(u,v,w)<all[i];}
    if (apart) {rest.room(S*3);rest.a.set(data.subarray(o,o+S*3),rest.n);rest.n+=S*3;continue;}
    const A=data.subarray(t*S,t*S+S),B=data.subarray(t*S+S,t*S+S*2),C=data.subarray(t*S+S*2,t*S+S*3);
    const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2];
    n[0]=uy*vz-uz*vy;n[1]=uz*vx-ux*vz;n[2]=ux*vy-uy*vx;
    const l=Math.hypot(n[0],n[1],n[2]);
    if (l<1e-9) continue;
    n[0]/=l;n[1]/=l;n[2]/=l;
    split([A,B,C],0);
  }
  const make=r=>({...piece,data:r.list,count:r.n/S});
  return {inside:make(into),outside:make(rest),rims:edges};
}
/** The stretches of an edge that no other solid swallows, as shares of its length. One that only meets it there swallows it too: between two
 *  blocks of bays that go at once there is no edge. */
function bare(P,Q,solids,own) {
  let list=[[0,1]];
  for (let i=0;i<solids.length && list.length;i++) {
    if (i===own) continue;
    let lo=0,hi=1;
    for (const p of solids[i]) {
      const a=p[0]*P[0]+p[1]*P[1]+p[2]*P[2]-p[3]-2e-3,b=p[0]*Q[0]+p[1]*Q[1]+p[2]*Q[2]-p[3]-2e-3;
      if (a>=0 && b>=0) {hi=-1;break;}
      if (a>=0) lo=Math.max(lo,a/(a-b)); else if (b>=0) hi=Math.min(hi,a/(a-b));
    }
    if (hi-lo<1e-4) continue;
    list=list.flatMap(([t,u])=>hi<=t || lo>=u?[[t,u]]:[[t,lo],[hi,u]].filter(([a,b])=>b-a>1e-3));
  }
  return list;
}
/** Cut by one convex solid: {inside, outside}. */
export const cut=(piece,planes)=>carve(piece,[planes],{rims:false});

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

// rows: a wall of boards or bricks goes course by course, each broken off where it likes; step: how high, snap: where it may end.
const RIM={wood:{n:11,w:[.35,1.1],h:[.1,.24],in:.16,rows:{step:[.13,.26],loose:.3,snap:0}},brick:{n:15,w:[.2,.5],h:[.14,.3],in:.1,rows:{step:[.135,.205],loose:.2,snap:.1015}},metal:{n:5,tear:true},glass:{n:6,tear:true},concrete:{n:6,tear:true}};
/**
 * What a blow takes out of a shell: a rough body through the surface, and the ragged bites of its rim, the way the matter
 * breaks: boards by the course, brick in steps, concrete and sheet in angles. depth: how far in, out: how far outside.
 * Solids carry .box. {solids, outline, u, v, n, x, y, z, rx, ry}
 */
export function holeSolids(x,y,z,nx,ny,nz,rx,ry,depth,random,matter='concrete',out=depth) {
  const hole=holePlanes(x,y,z,nx,ny,nz,rx,ry,depth,random),{u,v}=hole,n=[nx,ny,nz],spec=RIM[matter] ?? RIM.concrete,solids=[],rows=spec.rows && Math.abs(ny)<.6 && Math.abs(v[1])>.7?spec.rows:null,inner=rows?.84:1;
  // Narrower the deeper it goes.
  const taper=.3,body=hole.planes.slice(0,-2).map(p=>{
    const a=p[0]-n[0]*taper,b=p[1]-n[1]*taper,c=p[2]-n[2]*taper,l=Math.hypot(a,b,c),c0=p[0]*x+p[1]*y+p[2]*z,d=c0+(p[3]-c0)*inner-(n[0]*x+n[1]*y+n[2]*z)*taper;
    return [a/l,b/l,c/l,d/l];
  });
  const boxOfSolid=(cx,cy,cz,r)=>[cx-r,cy-r,cz-r,cx+r,cy+r,cz+r];
  body.push([nx,ny,nz,nx*x+ny*y+nz*z+out],[-nx,-ny,-nz,-(nx*x+ny*y+nz*z)+depth]);
  body.box=boxOfSolid(x,y,z,Math.hypot(Math.max(rx,ry)*(1.05+taper*out/Math.max(rx,ry)),Math.max(depth,out))+.05);
  solids.push(body);
  if (rows) {
    const [least,most]=rows.step,big=Math.max(1,2*ry/14/((least+most)/2)),d=Math.min(depth,.5+.2*Math.max(.6,Math.min(2.2,Math.max(rx,ry)/1.7))),snap=a=>rows.snap?Math.round(a/rows.snap)*rows.snap:a;
    const pu=x*u[0]+y*u[1]+z*u[2],pv=x*v[0]+y*v[1]+z*v[2],pn=x*nx+y*ny+z*nz;
    for (let at=-ry*(.95+random()*.1);at<ry;) {
      const h=(least+random()*(most-least))*big,mid=Math.min(.985,Math.abs(at+h/2)/ry),w=rx*Math.sqrt(1-mid*mid),a=snap(pu-w*(1-rows.loose*.6+random()*rows.loose*1.3)),b=snap(pu+w*(1-rows.loose*.6+random()*rows.loose*1.3));
      if (b-a>.12) {
        // A hair over the next course: where two meet there is no edge.
        const hw=(b-a)/2,cu=(a+b)/2-pu,cv=at+h/2,P=[0,1,2].map(i=>[x,y,z][i]+u[i]*cu+v[i]*cv),q=[[...u,b],[-u[0],-u[1],-u[2],-a],[...v,pv+at+h+.004],[-v[0],-v[1],-v[2],-pv-at+.004],[nx,ny,nz,pn+d],[-nx,-ny,-nz,-pn+d]];
        q.box=boxOfSolid(P[0],P[1],P[2],Math.hypot(hw,h/2,d)+.05);
        solids.push(q);
      }
      at+=h;
    }
    return {...hole,solids,n,x,y,z,rx,ry};
  }
  for (let k=0,turn=random()*6.28;k<spec.n;k++) {
    const a=turn+(k+random()*.8)/spec.n*6.283,f=.78+random()*.24,cx=Math.cos(a)*rx*f,cy=Math.sin(a)*ry*f,P=[0,1,2].map(i=>[x,y,z][i]+u[i]*cx+v[i]*cy),big=Math.max(.6,Math.min(2.2,Math.max(rx,ry)/1.7)),d=Math.min(depth,.5+.2*big);
    if (spec.tear) {
      const s=.2+random()*.26,q=holePlanes(P[0],P[1],P[2],nx,ny,nz,rx*s,ry*s*(.7+random()*.8),d,random,5).planes;
      q.box=boxOfSolid(P[0],P[1],P[2],Math.hypot(Math.max(rx,ry)*s*1.6,d)+.05);
      solids.push(q);
      continue;
    }
    const hw=(spec.w[0]+random()*(spec.w[1]-spec.w[0]))*big/2,hh=(spec.h[0]+random()*(spec.h[1]-spec.h[0]))*big/2,pu=P[0]*u[0]+P[1]*u[1]+P[2]*u[2],pv=P[0]*v[0]+P[1]*v[1]+P[2]*v[2],pn=P[0]*nx+P[1]*ny+P[2]*nz;
    const q=[[...u,pu+hw],[-u[0],-u[1],-u[2],-pu+hw],[...v,pv+hh],[-v[0],-v[1],-v[2],-pv+hh],[nx,ny,nz,pn+d],[-nx,-ny,-nz,-pn+d]];
    q.box=boxOfSolid(P[0],P[1],P[2],Math.hypot(hw,hh,d)+.05);
    solids.push(q);
  }
  return {...hole,solids,n,x,y,z,rx,ry};
}
/** A box in a turned upright frame as a solid: u along (ux,uz), v across; a,b etc. may tilt by `lean` planes. */
export function boxSolid(planes,box) {const q=planes.slice();q.box=box;return q;}
