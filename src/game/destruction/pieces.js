// Every loose thing round a point, from whatever kit: instanced pieces and the connected groups of triangles
// of meshes that are neither land nor a building's shell. Both come out as upright boxes for world/support.js.
import {boxOf,islands} from '../../world/support.js';
import {isDecor,isLand,matterOf,meshMatter,pieceRule,MATTER} from '../../world/matter.js';
import {ringGap} from '../../world/destruction.js';
import {STRIDE} from '../../core/packets.js';
import {CELL} from '../physics/solid.js';
import {shapeOf} from '../core/solids.js';
import {SPANS} from '../../gen/props/spans.js';

const BIN=16;
/** Lines strung between posts. `wire` on a prototype only says it is sheared (render/instancer.js): trailers and boxcars are too. */
export const isWire=(kind,proto)=>Boolean(proto?.wire) && /^wire$|wire|dropLine|pivotSpan|veteranRow/i.test(kind);
// Not things: plants (the vegetation kit owns them), parked cars (the fleet), light and water.
export const SOFT=/^(veg:|car\.|light|glow|halo|pool\.light|shadow|decal|water\.(lily|reeds|cordgrass|far|deep)|reed|lily|bird|fish|butterfly|squirrel|animal|wildlife|people?\.)/;
export const BUILDING=/^(building|porch|deck|unit|post|tank|roof|canopy|steps)$/;

export function createPieces(world) {
  const source=world.source,bins=new WeakMap();
  const protoOf=kind=>source.instancer?.prototypes?.[kind];
  const boxes=new Map();
  /** A kind's own box, its plan included even where it is too thin to be a body. */
  function sizeOf(kind) {
    if (boxes.has(kind)) return boxes.get(kind);
    const proto=protoOf(kind);
    let out=null;
    if (proto && !isWire(kind,proto)) {
      const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
      for (const part of proto.parts ?? [proto]) {
        const g=part.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        const q=g.boundingBox;
        b[0]=Math.min(b[0],q.min.x);b[1]=Math.min(b[1],q.min.y);b[2]=Math.min(b[2],q.min.z);b[3]=Math.max(b[3],q.max.x);b[4]=Math.max(b[4],q.max.y);b[5]=Math.max(b[5],q.max.z);
      }
      out={box:b,stretch:Boolean(shapeOf(proto)?.stretch),shear:Boolean(proto.wire)};
    }
    boxes.set(kind,out);
    return out;
  }
  function binsOf(tile) {
    let list=bins.get(tile);
    if (list) return list;
    bins.set(tile,list=new Map());
    for (const packet of tile.instances ?? []) {
      if (SOFT.test(packet.kind) || SPANS[packet.kind] || !protoOf(packet.kind)) continue;
      // What reaches further than a bin's margin from its own origin (a gantry, a pylon's arms) is asked after everywhere in its tile.
      const b=sizeOf(packet.kind)?.box,wide=b && Math.hypot(Math.max(-b[0],b[3]),Math.max(-b[2],b[5]))>6;
      for (let k=0;k<packet.count;k++) {
        const o=k*STRIDE,key=wide?'wide':Math.floor(packet.data[o]/BIN)*4096+Math.floor(packet.data[o+2]/BIN);
        if (!list.has(key)) list.set(key,[]);
        list.get(key).push(packet,o);
      }
    }
    return list;
  }
  const tilesNear=(x,z,r)=>{const out=[];for (const t of source.tiles?.values?.() ?? []) if (x+r>t.bounds[0]-30 && x-r<t.bounds[2]+30 && z+r>t.bounds[1]-30 && z-r<t.bounds[3]+30) out.push(t);return out;};
  const shown=(d,o)=>d[o+4] || d[o+5] || d[o+6];
  const keyOfRow=(kind,d,o)=>`${kind}@${Math.round(d[o]*20)},${Math.round(d[o+1]*10)},${Math.round(d[o+2]*20)}`;

  function instanceNode(tile,packet,o) {
    const size=sizeOf(packet.kind);
    if (!size) return null;
    // A sheared piece (fleet, freight) is drawn at its own width and height, its length by sz (render/instancer.js).
    const d=packet.data,b=size.box,sx=size.shear?1:d[o+4]*(size.stretch?Math.max(1,Math.abs(d[o+7])):1),sy=size.shear?1:d[o+5],sz=d[o+6],c=Math.cos(d[o+3]),s=Math.sin(d[o+3]);
    const x0=Math.min(b[0]*sx,b[3]*sx),x1=Math.max(b[0]*sx,b[3]*sx),z0=Math.min(b[2]*sz,b[5]*sz),z1=Math.max(b[2]*sz,b[5]*sz),mx=(x0+x1)/2,mz=(z0+z1)/2;
    const w=x1-x0,h=(b[4]-b[1])*sy,dd=z1-z0;
    return {type:'inst',tile,packet,o,kind:packet.kind,key:keyOfRow(packet.kind,d,o),x:d[o]+mx*c+mz*s,z:d[o+2]-mx*s+mz*c,ux:c,uz:-s,hu:w/2,hv:dd/2,r:Math.hypot(w,dd)/2,y0:d[o+1]+b[1]*sy,y1:d[o+1]+b[4]*sy,w,h,d:dd};
  }
  function dress(n,given) {
    n.matter=n.type==='inst'?matterOf(n.kind,given):meshMatter(n.material,given,n.pattern);
    n.rule=pieceRule(n.type==='inst'?n.kind:n.material,n.matter,{w:n.w,d:n.d,h:n.h});
    if (n.type==='mesh') n.rule.matter=n.matter;
    n.reach=MATTER[n.rule.matter].reach+Math.min(2.2,Math.max(n.hu,n.hv)*.6);
    return n;
  }
  /** Instances whose box meets a disc. */
  function instances(x,z,r,y0=-Infinity,y1=Infinity) {
    const out=[],far=r+6;
    for (const tile of tilesNear(x,z,far)) {
      const list=binsOf(tile),look=[list.get('wide')];
      for (let i=Math.floor((x-far)/BIN);i<=Math.floor((x+far)/BIN);i++) for (let j=Math.floor((z-far)/BIN);j<=Math.floor((z+far)/BIN);j++) look.push(list.get(i*4096+j));
      for (const bin of look) {
        if (bin) for (let k=0;k<bin.length;k+=2) {
          const packet=bin[k],o=bin[k+1],d=packet.data;
          if (!shown(d,o)) continue;
          const n=instanceNode(tile,packet,o);
          if (!n || n.y0>y1 || n.y1<y0) continue;
          const dx=Math.abs((x-n.x)*n.ux+(z-n.z)*n.uz)-n.hu,dz=Math.abs(-(x-n.x)*n.uz+(z-n.z)*n.ux)-n.hv;
          if (Math.hypot(Math.max(0,dx),Math.max(0,dz))<=r) out.push(n);
        }
      }
    }
    return out;
  }

  // --- triangles -----------------------------------------------------------------
  const partAt=(packet,t)=>{ // the part a triangle belongs to
    const p=packet.parts,i=t*3;
    if (!p) return null;
    let lo=0,hi=p.length-1;
    while (lo<=hi) {const m=lo+hi>>1,q=p[m];if (i<q.start) hi=m-1; else if (i>=q.start+q.count) lo=m+1; else return q.id;}
    return null;
  };
  /** Part of a building's own shell? A sink that labels nothing holds loose things. */
  const shell=(packet,t,ids)=>{
    if (!/^bldg/.test(packet.material) || !packet.parts) return false;
    const id=partAt(packet,t);
    return id?ids.has(id):true;
  };
  const shells=new WeakMap();
  /** Ids that are whole buildings in a tile. */
  function shellIds(tile) {
    let s=shells.get(tile);
    if (!s) shells.set(tile,s=new Set((tile.meta?.buildings?.structures ?? []).map(q=>q.id)));
    return s;
  }
  const grids=new WeakMap();
  /** What the ray index leaves out, gridded: made a slice at a time ahead of need (prime), or at once when needed first. */
  function* gridding(tile,known) {
    const map=new Map();
    let n=0;
    for (const packet of tile.packets ?? []) {
      // A shell's own close detail is the shell's: buildings.js takes it by its part (shell() below). Close detail of
      // what is not a building (a pump's hoses and screens) is loose, or it would hang in the air when its piece goes.
      if (!packet?.index?.length || isLand(packet.material) || packet.material==='concrete' || known?.has(packet) || /^bldg/.test(packet.material) && packet.parts && !isDecor(packet.material) && !packet.fade) continue;
      const p=packet.position,q=packet.index,kit=/^bldg/.test(packet.material) && packet.parts && !isDecor(packet.material),ids=kit?shellIds(tile):null;
      const spans=kit?packet.parts.filter(r=>r.id && !ids.has(r.id)).map(r=>[r.start/3,(r.start+r.count)/3]):[[0,q.length/3]];
      for (const [t0,t1] of spans) for (let t=t0;t<t1;t++) {
        if (++n%4000===0) yield;
        const a=q[t*3]*3,b=q[t*3+1]*3,c=q[t*3+2]*3,key=Math.floor((p[a]+p[b]+p[c])/3/CELL)*65536+Math.floor((p[a+2]+p[b+2]+p[c+2])/3/CELL);
        let list=map.get(key);
        if (!list) map.set(key,list=[]);
        list.push(packet,t);
      }
    }
    return map;
  }
  const knownOf=tile=>{const ix=world.solids.entry(tile.key)?.index;return ix && (ix.known??=new Set(ix.meshes));};
  function leftOut(tile,known) {
    const g=grids.get(tile);
    if (g?.map && g.full===Boolean(known) && g.near===tile.nearVersion) return g.map;
    // Close detail opened or closed since: the last grid answers (prime() makes the new one a slice a frame).
    if (g?.map && g.full===Boolean(known)) return g.map;
    const it=gridding(tile,known);
    let n;
    do n=it.next(); while (!n.done);
    grids.set(tile,{full:Boolean(known),near:tile.nearVersion,map:n.value});
    return n.value;
  }
  let priming=null;
  /** Grid the tiles about a point a little each frame, so that the first blow in a tile does not wait for it. */
  function prime(x,z,ms=1) {
    const end=performance.now()+ms;
    for (;;) {
      if (!priming) {
        const tile=tilesNear(x,z,120).find(t=>{const g=grids.get(t),known=knownOf(t);return known && !(g?.map && g.full && g.near===t.nearVersion);});
        if (!tile) return;
        priming={tile,near:tile.nearVersion,it:gridding(tile,knownOf(tile))};
      }
      const {tile,near,it}=priming;
      let n;
      do n=it.next(); while (!n.done && performance.now()<end);
      if (!n.done) return;
      priming=null;
      if (tile.nearVersion===near) grids.set(tile,{full:true,near,map:n.value});
      if (performance.now()>end) return;
    }
  }
  function looseTriangles(tile,x0,z0,x1,z1,y0,y1) { // Map packet -> [triangles]
    const out=new Map(),entry=world.solids.entry(tile.key),ix=entry?.index,ids=shellIds(tile),known=ix && (ix.known??=new Set(ix.meshes));
    const take=(packet,t)=>{
      const q=packet.index,p=packet.position;
      if (!q || !p || t*3+2>=q.length) return; // folded away since it was gridded
      const a=q[t*3]*3,b=q[t*3+1]*3,c=q[t*3+2]*3;
      if (a===b) return;
      if (Math.max(p[a],p[b],p[c])<x0 || Math.min(p[a],p[b],p[c])>x1 || Math.max(p[a+2],p[b+2],p[c+2])<z0 || Math.min(p[a+2],p[b+2],p[c+2])>z1 || Math.max(p[a+1],p[b+1],p[c+1])<y0 || Math.min(p[a+1],p[b+1],p[c+1])>y1) return;
      if (shell(packet,t,ids)) return;
      let list=out.get(packet);
      if (!list) out.set(packet,list=new Set());
      list.add(t);
    };
    if (ix) {
      const c=v=>Math.max(0,Math.min(ix.cols-1,Math.floor((v-ix.w)/CELL))),r=v=>Math.max(0,Math.min(ix.rows-1,Math.floor((v-ix.n)/CELL)));
      for (let j=r(z0);j<=r(z1);j++) for (let i=c(x0);i<=c(x1);i++) {
        const cell=j*ix.cols+i;
        for (let k=ix.starts[cell];k<ix.starts[cell+1];k++) {const packet=ix.meshes[ix.data[k]>>>24];if (!isLand(packet.material) && packet.material!=='concrete') take(packet,ix.data[k]&0xffffff);}
      }
    }
    // What the ray index leaves out: lettering, close detail. Gridded once a tile, on first need.
    const grid=leftOut(tile,known);
    for (let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++) for (let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++) {
      const list=grid.get(i*65536+j);
      if (list) for (let k=0;k<list.length;k+=2) take(list[k],list[k+1]);
    }
    return out;
  }
  function meshNode(tile,packet,tris) {
    const p=new Float32Array(tris.length*9);
    tris.forEach((t,k)=>{for (let i=0;i<3;i++) {const v=packet.index[t*3+i]*3;p[k*9+i*3]=packet.position[v];p[k*9+i*3+1]=packet.position[v+1];p[k*9+i*3+2]=packet.position[v+2];}});
    const n=Object.assign(boxOf(p),{type:'mesh',tile,packet,tris,material:packet.material,decor:isDecor(packet.material),pattern:packet.extra?.aBuild?Math.round(packet.extra.aBuild.array[packet.index[tris[0]*3]*packet.extra.aBuild.itemSize]):-1});
    Object.assign(n,{w:n.hu*2,d:n.hv*2,h:n.y1-n.y0,id:partAt(packet,tris[0])});
    n.key=`${packet.material}@${Math.round(n.x*10)},${Math.round((n.y0+n.y1)*5)},${Math.round(n.z*10)}`;
    return n;
  }
  /** Groups of loose triangles that meet a box. A group is followed to its ends, so a thing is never half a thing. */
  const drain=g=>{let n;do n=g.next(); while (!n.done);return n.value;};
  function meshes(x0,z0,x1,z1,y0=-Infinity,y1=Infinity,only=null) {return drain(meshesIn(x0,z0,x1,z1,y0,y1,only));}
  /** The same, a packet at a time. */
  function* meshesIn(x0,z0,x1,z1,y0=-Infinity,y1=Infinity,only=null) {
    const out=[],pad=9;
    for (const tile of tilesNear((x0+x1)/2,(z0+z1)/2,Math.max(x1-x0,z1-z0)/2+pad)) {
      const found=looseTriangles(tile,x0-pad,z0-pad,x1+pad,z1+pad,y0-pad,y1+pad);
      yield;
      for (const [packet,set] of found) {
        if (only && !only(packet)) continue;
        if (set.size>300) yield;
        const list=[...set],p=new Float32Array(list.length*9);
        list.forEach((t,k)=>{for (let i=0;i<3;i++) {const v=packet.index[t*3+i]*3;p[k*9+i*3]=packet.position[v];p[k*9+i*3+1]=packet.position[v+1];p[k*9+i*3+2]=packet.position[v+2];}});
        for (const isle of islands(p)) {
          const n=meshNode(tile,packet,isle.map(k=>list[k]));
          if (n.x+n.r<x0 || n.x-n.r>x1 || n.z+n.r<z0 || n.z-n.r>z1 || n.y1<y0 || n.y0>y1) continue;
          n.edge=n.x-n.r<x0-pad+.5 || n.x+n.r>x1+pad-.5 || n.z-n.r<z0-pad+.5 || n.z+n.r>z1+pad-.5;
          out.push(n);
        }
      }
    }
    return out;
  }

  const held=(n,colliders)=>{
    for (const [u,v] of [[0,0],[.9,.9],[-.9,.9],[.9,-.9],[-.9,-.9]]) {
      const x=n.x+n.ux*n.hu*u-n.uz*n.hv*v,z=n.z+n.uz*n.hu*u+n.ux*n.hv*v,g=world.groundAt(x,z,n.y0+1);
      if (g?.provisional || g && n.y0<g.y+.32) return true;
    }
    // Afloat.
    if (/^(boat|water)\./.test(n.kind ?? '')) {const w=world.waterAt(n.x,n.z);if (w && n.y0<w.y+.5) return true;}
    for (const c of colliders) {
      if (c.gone || c.kind==='car' || c.kind==='fence' || c.kind==='tree' || c.y0>n.y1+.3 || c.y1<n.y0-((c.kind ?? 'building')==='building'?6:.6)) continue; // a roof rises above its walls
      if (c.instance || !(BUILDING.test(c.kind ?? 'building') || c.kind==='wall' || c.kind==='pier' || c.kind==='abutment' || c.kind==='rubble')) continue;
      const inside=c.type==='cylinder'?Math.hypot(n.x-c.x,n.z-c.z)<c.r+n.r+.3:boxGap(c.ring,n)<.55;
      if (inside) return true;
    }
    return false;
  };
  const boxGap=(ring,n)=>{
    let best=Infinity;
    for (const [u,v] of [[0,0],[1,1],[-1,1],[1,-1],[-1,-1]]) best=Math.min(best,ringGap(ring,n.x+n.ux*n.hu*u-n.uz*n.hv*v,n.z+n.uz*n.hu*u+n.ux*n.hv*v));
    return best;
  };
  /** Everything loose that meets a disc, boxed, dressed and told whether the world itself holds it. */
  function gather(x,z,r,y0=-Infinity,y1=Infinity) {return drain(gatherIn(x,z,r,y0,y1));}
  function* gatherIn(x,z,r,y0=-Infinity,y1=Infinity) {
    const nodes=instances(x,z,r,y0,y1);
    yield;
    nodes.push(...yield* meshesIn(x-r,z-r,x+r,z+r,y0,y1));
    const colliders=world.colliders(x,z,r+9);
    let k=0;
    for (const n of nodes) {
      if (++k%60===0) yield;
      dress(n,givenFor(n,colliders));
      n.held=n.decor?false:n.edge || Math.hypot(n.x-x,n.z-z)>r+4 || held(n,colliders);
    }
    return nodes;
  }
  /** Is a node still there to be seen? */
  const alive=n=>n.type==='inst'?shown(n.packet.data,n.o):n.type==='mesh'?n.tris.some(t=>n.packet.index[t*3]!==n.packet.index[t*3+1]):!n.body.rest || n.body.held;
  /** Does the world itself hold a node now? */
  const holds=(n,far)=>!n.decor && (n.edge || far || held(n,world.colliders(n.x,n.z,n.r+6)));
  function givenFor(n,colliders) {
    for (const c of colliders) if (c.material && (n.id && c.id===n.id || c.instance?.kind===n.kind || c.kind===n.kind) && overlaps(c,n)) return c.material;
    return null;
  }
  /** Does a collider cover part of a node? */
  function overlaps(c,n,pad=.12) {
    if (c.y0>n.y1+.2 || c.y1<n.y0-.2) return false;
    const x=c.type==='cylinder'?c.x:null;
    if (x!==null) {
      const dx=Math.abs((c.x-n.x)*n.ux+(c.z-n.z)*n.uz)-n.hu,dz=Math.abs(-(c.x-n.x)*n.uz+(c.z-n.z)*n.ux)-n.hv;
      return Math.hypot(Math.max(0,dx),Math.max(0,dz))<=c.r+pad;
    }
    if (boxGap(c.ring,n)<=pad) return true;
    return c.ring.some(([px,pz])=>Math.abs((px-n.x)*n.ux+(pz-n.z)*n.uz)<n.hu+pad && Math.abs(-(px-n.x)*n.uz+(pz-n.z)*n.ux)<n.hv+pad);
  }
  /** The node behind a hit: the instance struck, or the group the struck triangle belongs to. */
  function struck(hit) {
    const q=hit.instance;
    if (q?.packet && !SOFT.test(q.packet.kind)) {
      const tile=hit.tile ?? source.tileAt?.(q.packet.data[q.o],q.packet.data[q.o+2]),n=shown(q.packet.data,q.o) && instanceNode(tile,q.packet,q.o);
      return n?dress(n,givenFor(n,world.colliders(n.x,n.z,n.r+1))):null;
    }
    const packet=hit.mesh;
    if (hit.triangle && packet?.index && hit.tri>=0 && !isLand(packet.material) && packet.material!=='concrete') {
      if (shell(packet,hit.tri,shellIds(hit.tile))) return null;
      const r=.4,list=meshes(hit.x-r,hit.z-r,hit.x+r,hit.z+r,hit.y-r,hit.y+r,p=>p===packet);
      const n=list.find(m=>m.tris.includes(hit.tri));
      return n?dress(n,givenFor(n,world.colliders(n.x,n.z,n.r+1))):null;
    }
    return null;
  }
  /** Nodes that stand for a collider: what is drawn within it. */
  function behind(c) {
    const b=c.type==='cylinder'?[c.x-c.r,c.z-c.r,c.x+c.r,c.z+c.r]:c.ring.reduce((o,[x,z])=>[Math.min(o[0],x),Math.min(o[1],z),Math.max(o[2],x),Math.max(o[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
    const x=(b[0]+b[2])/2,z=(b[1]+b[3])/2,r=Math.hypot(b[2]-b[0],b[3]-b[1])/2;
    let list=[...instances(x,z,r+.3,c.y0-.3,c.y1+.6),...(c.instance?[]:meshes(b[0]-.2,b[1]-.2,b[2]+.2,b[3]+.2,c.y0-.2,c.y1+.4))].filter(n=>overlaps(c,n,.2) && !n.decor);
    if (c.instance) {const own=list.filter(n=>n.kind===c.instance.kind);if (own.length) list=own;}
    else if (c.id) {const own=list.filter(n=>n.id===c.id || n.kind===c.kind);if (own.length) list=own;}
    return list.map(n=>dress(n,c.material));
  }
  return {instances,meshes,meshesIn,gather,gatherIn,struck,behind,overlaps,keyOfRow,sizeOf,tilesNear,shown,partAt,dress,instanceNode,alive,holds,prime};
}
