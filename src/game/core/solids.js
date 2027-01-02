// Everything solid around a point, as drawn: tile triangles, instanced pieces, trees, wires
// and the physics colliders. Indexes come with the tiles; one that came without is built in slices, nearest first.
import {CELL,HOLLOW,Soup,floorGrid,gatherGrid,rayGrid,rayTriangle,solidBuilder,unpackSolid} from '../physics/solid.js';
import {boxOf,discOverlap,segmentHit} from '../physics/shapes.js';
import {standIns} from './standins.js';
import {FORM_SIZE,TREES} from '../../gen/vegetation/species.js';
import {SPANS,onSpan} from '../../gen/props/spans.js';

const TILE=256,BIN=16,STRIDE=12,BUDGET=1.1,NEAR=70;
// Instances with no body of their own: plants, parked cars (the fleet owns them), light and shadow cards, what floats flat or bends.
export const SOFT=/^(veg:|car\.|light|glow|halo|pool\.light|shadow|decal|water\.(lily|reeds|cordgrass|far|deep)|reed|lily|bird|fish|butterfly|squirrel|animal|wildlife|people?\.)/;
const hit={nx:0,ny:0,nz:0,t:0,material:'',mesh:null,tri:0},flat={depth:0,nx:0,nz:0,px:0,pz:0};

/** Triangles of an instanced prototype in its own space; stretch marks vertices that follow the variant. */
export function shapeOf(proto) {
  if (proto.gameShape!==undefined) return proto.gameShape;
  const parts=proto.parts ?? [proto],tris=[],stretch=[],box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (const part of parts) {
    const g=part.geometry,p=g?.attributes?.position,uv=g?.attributes?.uv,ix=g?.index;
    if (!p || part.material?.colorWrite===false) continue; // a mask is not a body
    const n=ix?ix.count:p.count;
    if (n/3>6000) continue;
    for (let k=0;k<n;k++) {
      const v=ix?ix.getX(k):k,x=p.getX(v),y=p.getY(v),z=p.getZ(v);
      tris.push(x,y,z);
      stretch.push(uv && uv.getX(v)<0 && uv.getY(v)>8.5?1:0);
      box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);box[2]=Math.min(box[2],z);box[3]=Math.max(box[3],x);box[4]=Math.max(box[4],y);box[5]=Math.max(box[5],z);
    }
  }
  // A mat or a painted line is not a body.
  const thin=box[4]-box[1]<.08;
  return proto.gameShape=tris.length && !thin?{p:new Float32Array(tris),stretch:stretch.some(Boolean)?new Uint8Array(stretch):null,box,count:tris.length/9}:null;
}

export function createSolids(source,collidersAt=(x,z,r)=>source.colliders?.(x,z,r) ?? []) {
  const tiles=new Map(),waiting=new Map();
  const protos=()=>source.instancer?.prototypes ?? {};

  function add(tile) {
    remove(tile.key);
    const packets=tile.packets ?? [],index=unpackSolid(tile.solid,packets);
    const entry={tile,index,builder:index?null:solidBuilder(packets,tile.bounds),bins:null,trees:null,near:new Map(),standing:tile.colliders?.standins?null:0};
    tiles.set(tile.key,entry);
    if (!index) waiting.set(tile.key,entry);
  }
  function remove(key) {tiles.delete(key);waiting.delete(key);}
  const off=source.onTile?.((kind,tile)=>{if (kind==='add') add(tile); else if (kind==='remove') remove(tile.key);});
  for (const tile of source.tiles?.values?.() ?? []) add(tile);

  function pieces(entry) { // instance references per 16 m bin
    if (entry.bins) return entry.bins;
    const {bounds:[w,n],instances}=entry.tile,bins=entry.bins=Array.from({length:324},()=>[]),list=protos();
    for (const packet of instances ?? []) {
      if (SOFT.test(packet.kind) || !list[packet.kind]) continue;
      const wire=SPANS[packet.kind],shape=wire?null:shapeOf(list[packet.kind]);
      if (!wire && !shape) continue;
      for (let k=0;k<packet.count;k++) {
        const d=packet.data,o=k*STRIDE;
        let x0=d[o],x1=d[o],z0=d[o+2],z1=d[o+2],r=1.3;
        if (wire) {
          const ex=d[o]+Math.sin(d[o+3])*d[o+6],ez=d[o+2]+Math.cos(d[o+3])*d[o+6];
          x0=Math.min(x0,ex);x1=Math.max(x1,ex);z0=Math.min(z0,ez);z1=Math.max(z1,ez);
        } else r=reachOf(shape,d,o);
        const c=v=>Math.max(0,Math.min(17,Math.floor(v/BIN)+1));
        for (let j=c(z0-r-n);j<=c(z1+r-n);j++) for (let i=c(x0-r-w);i<=c(x1+r-w);i++) bins[j*18+i].push({packet,o,wire,shape,r});
      }
    }
    return bins;
  }
  const reachOf=(shape,d,o)=>{
    const b=shape.box,sx=Math.abs(d[o+4])*(shape.stretch?Math.max(1,Math.abs(d[o+7])):1);
    return Math.hypot(Math.max(-b[0],b[3])*sx,Math.max(-b[2],b[5])*Math.abs(d[o+6]))+.05;
  };
  /** Shrubs and hedges taller than a knee: they do not stop one, they hold one back. */
  function bushes(entry) {
    if (entry.bushes) return entry.bushes;
    const {bounds:[w,n],instances}=entry.tile,bins=entry.bushes=Array.from({length:324},()=>[]);
    for (const packet of instances ?? []) {
      const form=/^veg:/.test(packet.kind) && packet.kind.slice(4),size=form && !TREES.includes(form) && FORM_SIZE[form]; // under a tree one walks freely
      if (!size || size[0]<.55) continue;
      for (let k=0;k<packet.count;k++) {
        const d=packet.data,o=k*STRIDE,h=size[0]*d[o+5],r=size[1]*Math.max(d[o+4],d[o+6]);
        if (h<.8 || !r) continue;
        const b={x:d[o],y:d[o+1],z:d[o+2],r,h,sx:size[1]*d[o+4],sz:size[1]*d[o+6],yaw:d[o+3]},c=v=>Math.max(0,Math.min(17,Math.floor(v/BIN)+1));
        for (let j=c(b.z-r-n);j<=c(b.z+r-n);j++) for (let i=c(b.x-r-w);i<=c(b.x+r-w);i++) bins[j*18+i].push(b);
      }
    }
    return bins;
  }
  function trees(entry) {
    if (entry.trees) return entry.trees;
    const {bounds:[w,n],meta}=entry.tile,bins=entry.trees=Array.from({length:324},()=>[]);
    for (const t of meta?.vegetation?.list ?? []) {
      const c=v=>Math.max(0,Math.min(17,Math.floor(v/BIN)+1));
      for (let j=c(t.z-t.r-n);j<=c(t.z+t.r-n);j++) for (let i=c(t.x-t.r-w);i<=c(t.x+t.r-w);i++) bins[j*18+i].push(t);
    }
    return bins;
  }
  const around=(x0,z0,x1,z1)=>{
    const out=[];
    for (let tz=Math.floor(z0/TILE)-1;tz<=Math.floor(z1/TILE)+1;tz++) for (let tx=Math.floor(x0/TILE)-1;tx<=Math.floor(x1/TILE)+1;tx++) {
      const e=tiles.get(`${tx},${tz}`);
      if (!e) continue;
      const i=e.index,b=e.tile.bounds;
      if (i?i.w<=x1 && i.e>=x0 && i.n<=z1 && i.s>=z0:b[0]-CELL<=x1 && b[2]+CELL>=x0 && b[1]-CELL<=z1 && b[3]+CELL>=z0) out.push(e);
    }
    return out;
  };
  const eachBin=(bins,[w,n],x0,z0,x1,z1,f)=>{
    const c=v=>Math.max(0,Math.min(17,Math.floor(v/BIN)+1));
    for (let j=c(z0-n);j<=c(z1-n);j++) for (let i=c(x0-w);i<=c(x1-w);i++) for (const q of bins[j*18+i]) f(q);
  };

  /**
   * Close detail (railings, fences, netting, trim) rests folded until it is near: its triangles are indexed while it is out
   * and within reach, a packet at a time.
   */
  function nearDetail(x,z,all) {
    const end=performance.now()+(all?1e9:.6);
    for (const e of around(x-NEAR,z-NEAR,x+NEAR,z+NEAR)) {
      for (const [packet,n] of e.near) if (n.position!==packet.position || !packet.position?.length) e.near.delete(packet);
      for (const packet of e.tile.packets ?? []) {
        if (!packet?.fade || !packet.position?.length || !packet.index?.length || HOLLOW.has(packet.material) || e.near.has(packet)) continue;
        const b=packet.bounds;
        if (b && Math.hypot(Math.max(b[0]-x,0,x-b[3]),Math.max(b[2]-z,0,z-b[5]))>NEAR) continue;
        if (performance.now()>end) return;
        const box=b?[Math.floor(b[0]/CELL)*CELL,Math.floor(b[2]/CELL)*CELL,Math.ceil(b[3]/CELL+1e-6)*CELL,Math.ceil(b[5]/CELL+1e-6)*CELL]:e.tile.bounds;
        e.near.set(packet,{position:packet.position,index:solidBuilder([packet],box,{near:true}).step()});
      }
    }
  }
  /** Pieces no kit gave a body get one, in slices, nearest tile first; they join the tile's own colliders. */
  function standUp(x,z,all) {
    let best=null,gap=Infinity;
    for (const e of tiles.values()) {
      if (e.standing===null || !e.index) continue;
      const b=e.tile.bounds,g=Math.hypot(Math.max(b[0]-x,0,x-b[2]),Math.max(b[1]-z,0,z-b[3]));
      if (g<gap) {gap=g;best=e;}
    }
    if (!best || gap>400) return;
    const tile=best.tile,list=protos(),end=performance.now()+(all?1e9:gap<1?.9:.45);
    const near=(px,pz,r)=>{const out=[];for (const c of collidersAt(px,pz,r)) if (!c.gone) out.push(c);return out;};
    const made=best.made ??=[];
    while (performance.now()<end) {
      const packets=tile.instances ?? [];
      let k=best.standing,p=0;
      while (p<packets.length && k>=packets[p].count) {k-=packets[p].count;p++;}
      if (p>=packets.length) {
        tile.colliders.push(...made);tile.colliders.standins=true;tile.grid=null;
        best.standing=null;best.made=null;
        return;
      }
      const packet=packets[p],shape=SOFT.test(packet.kind) || SPANS[packet.kind] || !list[packet.kind]?null:shapeOf(list[packet.kind]);
      if (!shape) {best.standing+=packet.count-k;continue;}
      const to=Math.min(packet.count,k+64);
      made.push(...standIns(packet,shape,near,k,to));
      best.standing+=to-k;
    }
  }
  /** Finish indexes a little each frame, nearest tile first. all: finish everything now. */
  function update(x=0,z=0,all=false) {
    nearDetail(x,z,all);
    standUp(x,z,all);
    if (!waiting.size) return;
    let best=null,gap=Infinity;
    for (const e of waiting.values()) {
      const b=e.tile.bounds,g=Math.hypot(Math.max(b[0]-x,0,x-b[2]),Math.max(b[1]-z,0,z-b[3]));
      if (g<gap) {gap=g;best=e;}
    }
    const index=best.builder.step(all?Infinity:gap===0?BUDGET*2.5:BUDGET);
    if (index) {
      if (best.later) index.extra.push(...best.later);
      best.index=index;best.builder=null;
      waiting.delete(best.tile.key);
      if (all) update(x,z,true);
    }
  }
  const indexed=(x,z)=>Boolean(tiles.get(`${Math.floor(x/TILE)},${Math.floor(z/TILE)}`)?.index);

  function placeTriangles(shape,d,o,visit) {
    const sx=d[o+4],sy=d[o+5],sz=d[o+6];
    if (!sx && !sy && !sz) return;
    const cos=Math.cos(d[o+3]),sin=Math.sin(d[o+3]),X=d[o],Y=d[o+1],Z=d[o+2],v=d[o+7],{p,stretch}=shape,t=[0,0,0,0,0,0,0,0,0];
    for (let k=0;k<shape.count;k++) {
      for (let i=0;i<3;i++) {
        const q=k*9+i*3,lx=p[q]*(stretch && stretch[k*3+i]?v:1)*sx,ly=p[q+1]*sy,lz=p[q+2]*sz;
        t[i*3]=X+lx*cos+lz*sin;t[i*3+1]=Y+ly;t[i*3+2]=Z-lx*sin+lz*cos;
      }
      if (visit(t)) return;
    }
  }

  /** Solid triangles that meet a box, from tiles and instanced pieces. */
  function gather(x0,y0,z0,x1,y1,z1,soup) {
    for (const e of around(x0,z0,x1,z1)) {
      if (e.index) gatherGrid(e.index,x0,y0,z0,x1,y1,z1,soup);
      for (const n of e.near.values()) gatherGrid(n.index,x0,y0,z0,x1,y1,z1,soup);
      const seen=new Set();
      eachBin(pieces(e),e.tile.bounds,x0,z0,x1,z1,q=>{
        if (q.wire || seen.has(q)) return;
        seen.add(q);
        const d=q.packet.data,o=q.o;
        if (d[o]-q.r>x1 || d[o]+q.r<x0 || d[o+2]-q.r>z1 || d[o+2]+q.r<z0 || d[o+1]+q.shape.box[1]*d[o+5]>y1 || d[o+1]+q.shape.box[4]*d[o+5]<y0) return;
        placeTriangles(q.shape,d,o,t=>{
          if (Math.max(t[0],t[3],t[6])<x0 || Math.min(t[0],t[3],t[6])>x1 || Math.max(t[1],t[4],t[7])<y0 || Math.min(t[1],t[4],t[7])>y1 || Math.max(t[2],t[5],t[8])<z0 || Math.min(t[2],t[5],t[8])>z1) return false;
          soup.add(t[0],t[1],t[2],t[3],t[4],t[5],t[6],t[7],t[8]);
          return false;
        });
      });
    }
    return soup;
  }
  /** Overhead conductors near a box: [ax,ay,az,bx,by,bz] pieces. */
  function wires(x0,y0,z0,x1,y1,z1,out) {
    out.length=0;
    for (const e of around(x0,z0,x1,z1)) {
      const seen=new Set();
      eachBin(pieces(e),e.tile.bounds,x0,z0,x1,z1,q=>{
        if (!q.wire || seen.has(q)) return;
        seen.add(q);
        const d=q.packet.data,o=q.o,l=d[o+6],rise=d[o+5],{at,sag}=q.wire;
        if (!l || Math.max(d[o+1],d[o+1]+rise)<y0 || Math.min(d[o+1],d[o+1]+rise)+at.at(-1)[1]-sag>y1) return;
        for (const c of at) for (let k=0;k<8;k++) {
          const p=onSpan(c,sag,d[o],d[o+1],d[o+2],d[o+3],rise,l,k/8),r=onSpan(c,sag,d[o],d[o+1],d[o+2],d[o+3],rise,l,(k+1)/8);
          if (Math.max(p[0],r[0])<x0 || Math.min(p[0],r[0])>x1 || Math.max(p[2],r[2])<z0 || Math.min(p[2],r[2])>z1) continue;
          out.push([...p,...r]);
        }
      });
    }
    return out;
  }
  /** Crowns near a point: {x,z,r,h}. */
  function crowns(x,z,r,out) {
    out.length=0;
    for (const e of around(x-r,z-r,x+r,z+r)) {
      eachBin(trees(e),e.tile.bounds,x-r,z-r,x+r,z+r,t=>{if (!t.gone && !out.includes(t) && Math.hypot(t.x-x,t.z-z)<t.r+r) out.push(t);});
    }
    return out;
  }

  /**
   * First thing a ray meets. d unit. Returns a fresh {t,x,y,z,nx,ny,nz,kind,material,surface,collider,tile} or null.
   * sheer:false lets shots and sight pass netting; posts:false also passes trunks, poles and pieces.
   */
  function raycast(ox,oy,oz,dx,dy,dz,max,{sheer=true,posts=true,ground=true,ignore=null,only=null}={}) {
    let best=max,out=null;
    const take=(t,kind,extra)=>{best=t;out={t,nx:hit.nx,ny:hit.ny,nz:hit.nz,kind,...extra};};
    const ex=ox+dx*max,ez=oz+dz*max,list=around(Math.min(ox,ex),Math.min(oz,ez),Math.max(ox,ex),Math.max(oz,ez));
    for (const e of list) {
      if (e.index && rayGrid(e.index,ox,oy,oz,dx,dy,dz,best,hit,{sheer,only})) take(hit.t,kindOf(hit.material),{material:hit.material,mesh:hit.mesh,tri:hit.tri,tile:e.tile,triangle:true});
      for (const n of e.near.values()) if ((posts || n.index.meshes[0].material!=='bldgDetail') && rayGrid(n.index,ox,oy,oz,dx,dy,dz,best,hit,{sheer,only})) take(hit.t,kindOf(hit.material),{material:hit.material,mesh:hit.mesh,tri:hit.tri,tile:e.tile,triangle:true});
    }
    if (ground) {
      const t=groundRay(ox,oy,oz,dx,dy,dz,best);
      if (t>=0) take(t,'ground',{surface:hit.surface});
    }
    // Colliders: posts and props always, whole buildings only where their triangles are not indexed yet.
    const seen=new Set();
    for (let d=0;d<best;d+=24) {
      const m=Math.min(best,d+12);
      for (const c of collidersAt(ox+dx*m,oz+dz*m,14)) {
        if (seen.has(c) || c.gone || ignore?.has?.(c)) continue;
        seen.add(c);
        if (!posts && (c.type!=='prism' || c.kind==='fence')) continue;
        // Sight that passes pieces still stops at one the size of a shed.
        if (c.kind==='car' || c.type==='prism' && drawn(c) && (posts || !bulky(c))) continue;
        const t=segmentHit(c,ox,oy,oz,ex,oy+dy*max,ez,best/max,hit);
        if (t>=0 && t*max<best) take(t*max,c.kind ?? 'building',{collider:c});
      }
    }
    if (posts) for (const e of list) pieceRay(e,ox,oy,oz,dx,dy,dz,best,(t,q)=>take(t,q.packet.kind,{instance:q,tile:e.tile}));
    if (!out) return null;
    out.x=ox+dx*best;out.y=oy+dy*best;out.z=oz+dz*best;
    if (!out.collider && out.kind!=='ground') out.collider=colliderAt(out.x,out.y,out.z,out.instance?.packet.kind);
    if (out.collider && out.kind!=='ground' && !out.instance) out.kind=out.collider.kind ?? out.kind;
    return out;
  }
  /** Is this collider's shape already among the indexed triangles? */
  function bulky(c) {return Boolean(c.instance) && c.y1-c.y0>1.5 && (()=>{const b=boxOf(c);return (b[2]-b[0])*(b[3]-b[1])>2.4;})();}
  function drawn(c) {
    const x=c.type==='cylinder'?c.x:c.ring[0][0],z=c.type==='cylinder'?c.z:c.ring[0][1];
    return indexed(x,z) && c.kind!=='rubble' && !c.unseen;
  }
  function pieceRay(e,ox,oy,oz,dx,dy,dz,max,take) {
    const bins=pieces(e),b=e.tile.bounds,seen=new Set();
    let best=max;
    for (let d=0;d<=best+BIN;d+=BIN*.5) {
      const x=ox+dx*Math.min(d,best),z=oz+dz*Math.min(d,best);
      eachBin(bins,b,x-4,z-4,x+4,z+4,q=>{
        if (seen.has(q)) return;
        seen.add(q);
        if (q.wire) return;
        const w=q.packet.data,o=q.o,cx=w[o]-ox,cz=w[o+2]-oz,s=cx*dx+cz*dz,l=dx*dx+dz*dz;
        const k=l>1e-9?Math.max(0,Math.min(best,s/l)):0;
        if (Math.hypot(cx-dx*k,cz-dz*k)>q.r+.1) return;
        placeTriangles(q.shape,w,o,t=>{
          const h=rayTriangle(ox,oy,oz,dx,dy,dz,t[0],t[1],t[2],t[3],t[4],t[5],t[6],t[7],t[8]);
          if (h>=0 && h<best) {
            best=h;
            const ux=t[3]-t[0],uy=t[4]-t[1],uz=t[5]-t[2],vx=t[6]-t[0],vy=t[7]-t[1],vz=t[8]-t[2];
            let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
            const m=Math.hypot(nx,ny,nz) || 1,g=nx*dx+ny*dy+nz*dz>0?-1:1;
            hit.nx=nx/m*g;hit.ny=ny/m*g;hit.nz=nz/m*g;
            take(h,q);
          }
          return false;
        });
      });
    }
  }
  /** The collider that stands for a point found on a drawn surface. */
  function colliderAt(x,y,z,kind=null) {
    let best=null,gap=1.6;
    for (const c of collidersAt(x,z,2)) {
      if (c.gone || c.kind==='car') continue;
      if (kind && c.instance && c.instance.kind!==kind) continue;
      const over=Math.max(0,y-c.y1,c.y0-y);
      if (over>(c.kind==='building'?14:2.5)) continue;
      const d=discOverlap(c,x,z,1.6,flat)?Math.max(0,1.6-flat.depth):Infinity,g=d+over*.04+(c.type==='cylinder' && !kind?.1:0);
      if (g<gap) {gap=g;best=c;}
    }
    return best;
  }
  const kindOf=m=>/^bldg/.test(m)?'building':m==='deck' || m==='concrete'?'wall':m==='recFabric'?'fence':m;

  /** Drawn ground along a ray: stepped, then refined. */
  function groundRay(ox,oy,oz,dx,dy,dz,max) {
    let found=-1;
    const ahead=Math.hypot(dx,dz)*max;
    const n=Math.max(1,Math.min(260,Math.ceil(ahead/2.5)+Math.ceil(Math.abs(dy)*max/40)));
    let last=0;
    for (let i=1;i<=n;i++) {
      const t=i/n*max,x=ox+dx*t,z=oz+dz*t,y=oy+dy*t,h=oy+dy*last,g=source.groundAt(x,z,Math.max(y,h)+.3);
      if (g && y<g.y && h>=g.y-Math.max(3,Math.abs(h-y)+3)) {
        let lo=last,hi=t;
        for (let k=0;k<8;k++) {const m=(lo+hi)/2,q=source.groundAt(ox+dx*m,oz+dz*m,Math.max(oy+dy*m,h)+.3);if (q && oy+dy*m<q.y) hi=m; else lo=m;}
        const q=source.groundAt(ox+dx*hi,oz+dz*hi,oy+dy*hi+1) ?? g;
        hit.nx=q.nx ?? 0;hit.ny=q.ny ?? 1;hit.nz=q.nz ?? 0;hit.surface=q.surface ?? 'ground';
        found=hi;
        break;
      }
      last=t;
    }
    return found;
  }

  return {
    update,gather,wires,crowns,raycast,indexed,colliderAt,add,remove,
    /** How deep in a tall shrub or hedge a point at height y is: 0 clear .. 1 in its heart. */
    brush(x,z,y) {
      let most=0;
      for (const e of around(x,z,x,z)) eachBin(bushes(e),e.tile.bounds,x,z,x,z,b=>{
        if (y>b.y+b.h || y<b.y-.5) return;
        const c=Math.cos(b.yaw),s=Math.sin(b.yaw),dx=x-b.x,dz=z-b.z,u=(dx*c-dz*s)/Math.max(.1,b.sx),v=(dx*s+dz*c)/Math.max(.1,b.sz),k=1-Math.hypot(u,v);
        if (k>most) most=Math.min(1,k*1.6);
      });
      return most;
    },
    soup:()=>new Soup(),
    /** Bridge decks that reach over the tile edge: their physics must not stop at the seam. */
    deckAt(x,z,y,out) {
      let best=null;
      for (const e of around(x,z,x,z)) if (e.index) {
        const h=floorGrid(e.index,x,z,y,hit);
        if (h!==null && (best===null || h>best)) {best=h;out.nx=hit.nx;out.ny=hit.ny;out.nz=hit.nz;}
      }
      return best;
    },
    entry:key=>tiles.get(key) ?? null,
    /** Extra triangles on a tile (patched walls): {material, position, count vertices}. */
    addExtra(key,mesh) {const e=tiles.get(key);if (e?.index) e.index.extra.push(mesh); else if (e) (e.later ??=[]).push(mesh);},
    get pending() {return waiting.size;},
    dispose() {off?.();tiles.clear();waiting.clear();},
  };
}
