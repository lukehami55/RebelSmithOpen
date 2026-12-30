// What is left of things that were cut: growing meshes of kept triangles, one for each building and material, that can be
// cut, blackened, stood on and shot at again like any other. And the cutting itself, over everything a thing is drawn by.
import {panesNear} from '../../gen/buildings/facade-windows.js';
import * as THREE from 'three';
import {carving,collapse,lift,touchingTriangles} from '../../world/destruction.js';
import {islands} from '../../world/support.js';
import {note,noted} from '../../world/undo.js';
import {EDGED} from './interior.js';
import {tell} from '../../render/casters.js';

const CHUNK=64; // triangles to a box, so that rays and bodies pass over most of a patch
// Solids a little wider: a broken edge lies on the very plane between two bays, and outside the second as it was outside the first.
const widened=solids=>solids.map(q=>{const w=q.wide ?? .04,o=q.map(p=>[p[0],p[1],p[2],p[3]+w]);if (q.box) o.box=q.box.map((v,i)=>i<3?v-w:v+w);return o;});
const SMALL=/^bldg(Detail|Sign)$|^recBuild$/;

/** Kept triangles of one material of one thing. `packet` looks like any tile's packet, with room to grow. */
function createPatch({id,key,material,layout,materialObject,like,solid,world,parent,room=600}) {
  const packet={material,patch:true,owner:id,parts:[{id,start:0,count:0}],extra:{},index:new Uint32Array(room),position:null,bounds:[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],touched:true};
  const stride=layout.reduce((s,l)=>s+l.size,0),body={material,position:null,count:0,boxes:new Float32Array(0),box:packet.bounds};
  let cap=0,count=0,mesh=null;
  const arrays={};
  function grow(n) {
    const want=Math.ceil(Math.max(room,n*1.6)/3)*3,g=new THREE.BufferGeometry();
    for (const l of layout) {
      const a=new l.type(want*l.size);
      if (arrays[l.name]) a.set(arrays[l.name].subarray(0,count*l.size));
      arrays[l.name]=a;
      if (l.name==='position') packet.position=a;
      else if (l.name==='normal') packet.normal=a;
      else if (l.name==='uv') packet.uv=a;
      else if (l.name==='color') {packet.color=a;packet.colorSize=l.size;}
      else packet.extra[l.name]={array:a,itemSize:l.size,normalized:l.normalized};
      if (l.name!=='aTag') {const at=new THREE.BufferAttribute(a,l.size,l.normalized);at.setUsage(THREE.DynamicDrawUsage);g.setAttribute(l.name,at);}
    }
    const index=new Uint32Array(want);
    index.set(packet.index.subarray(0,count));
    packet.index=index;
    const boxes=new Float32Array(Math.ceil(want/3/CHUNK)*6);
    boxes.set(body.boxes);
    body.boxes=boxes;body.position=packet.position;
    g.setIndex(new THREE.BufferAttribute(index,1));
    g.boundingBox=new THREE.Box3();g.boundingSphere=new THREE.Sphere();
    cap=want;
    if (mesh) {mesh.geometry.dispose();mesh.geometry=g;} else {
      mesh=new THREE.Mesh(g,materialObject);
      Object.assign(mesh,{castShadow:like?.castShadow ?? true,receiveShadow:true,matrixAutoUpdate:false,renderOrder:like?.renderOrder ?? 0,name:'patch '+material,customDepthMaterial:like?.customDepthMaterial});
      mesh.userData.packet=packet;
      parent.add(tell(mesh)); // (index.js dirty)
    }
    g.setDrawRange(0,count);
  }
  function measure(t0,t1) {
    for (let c=Math.floor(t0/CHUNK);c<=Math.floor((t1-1)/CHUNK);c++) {
      const o=c*6,p=packet.position,b=body.boxes;
      b[o]=b[o+1]=b[o+2]=Infinity;b[o+3]=b[o+4]=b[o+5]=-Infinity;
      for (let v=c*CHUNK*3;v<Math.min(count,(c+1)*CHUNK*3);v++) {
        if (packet.index[v-v%3]===packet.index[v-v%3+1]) continue;
        for (let i=0;i<3;i++) {const x=p[v*3+i];if (x<b[o+i]) b[o+i]=x;if (x>b[o+3+i]) b[o+3+i]=x;}
      }
      for (let i=0;i<3;i++) {packet.bounds[i]=Math.min(packet.bounds[i],b[o+i]);packet.bounds[i+3]=Math.max(packet.bounds[i+3],b[o+i+3]);}
    }
    const g=mesh.geometry,q=packet.bounds;
    g.boundingBox.min.set(q[0],q[1],q[2]);g.boundingBox.max.set(q[3],q[4],q[5]);g.boundingBox.getBoundingSphere(g.boundingSphere);
  }
  /** As it was before the last pieces were laid to it. */
  function trim(was) {count=packet.parts[0].count=was;if (body.count) body.count=was;mesh?.geometry.setDrawRange(0,was);}
  const touch=(name,from,n)=>{const a=mesh.geometry.attributes[name],l=layout.find(q=>q.name===name);if (!a) return;a.addUpdateRange(from*l.size,n*l.size);a.needsUpdate=true;};
  return {
    packet,layout,stride,id,key,body,
    get mesh() {return mesh;},
    get count() {return count;},
    append(piece) {
      if (!piece.count) return;
      if (noted()) {const was=count;note({run() {trim(was);}});}
      if (!mesh || count+piece.count>cap) grow(count+piece.count);
      const D=piece.data,S=piece.stride;
      let at=0;
      for (const l of layout) {
        const a=arrays[l.name],whole=!(a instanceof Float32Array),z=l.size;
        for (let v=0;v<piece.count;v++) for (let k=0;k<z;k++) {const q=D[v*S+at+k];a[(count+v)*z+k]=whole?Math.round(q):q;}
        touch(l.name,count,piece.count);
        at+=z;
      }
      for (let v=0;v<piece.count;v++) packet.index[count+v]=count+v;
      const ix=mesh.geometry.index;
      ix.addUpdateRange(count,piece.count);ix.needsUpdate=true;
      const from=count/3;
      count+=piece.count;
      packet.parts[0].count=count;body.count=count;
      mesh.geometry.setDrawRange(0,count);
      measure(from,count/3);
      if (solid && !body.on) {body.on=true;world.solids.addExtra(key,body);}
    },
    /** Triangles leave: not drawn, not solid. */
    remove(list) {
      if (!list.length) return;
      const ix=mesh.geometry.index,p=packet.position;
      let lo=Infinity,hi=0;
      if (noted()) {
        const was=new Uint32Array(list.length*4),at=new Float32Array(list.length*9);
        list.forEach((t,k)=>{was[k*4]=t;for (let i=0;i<3;i++) was[k*4+1+i]=packet.index[t*3+i];at.set(p.subarray(t*9,t*9+9),k*9);});
        note({run() {
          for (let k=0;k<was.length/4;k++) {const t=was[k*4];for (let i=0;i<3;i++) packet.index[t*3+i]=was[k*4+1+i];packet.position.set(at.subarray(k*9,k*9+9),t*9);}
          const g=mesh?.geometry;if (g) for (const a of [g.index,g.attributes.position]) {a.clearUpdateRanges();a.needsUpdate=true;}
        }});
      }
      for (const t of list) {
        const q=t*3;
        packet.index[q+1]=packet.index[q+2]=packet.index[q];
        for (let k=1;k<3;k++) for (let i=0;i<3;i++) p[(q+k)*3+i]=p[q*3+i];
        if (q<lo) lo=q;
        if (q+3>hi) hi=q+3;
      }
      ix.addUpdateRange(lo,hi-lo);ix.needsUpdate=true;
    },
    /** Out of the picture and out of the way, or back: for what may be given back. */
    hide(on) {if (on) {mesh?.parent?.remove(mesh);body.count=0;} else {if (mesh) parent.add(mesh);body.count=count;}},
    dispose() {mesh?.parent?.remove(mesh);mesh?.geometry.dispose();body.count=0;mesh=null;count=0;packet.parts[0].count=0;},
  };
}

export function createShells(world) {
  const patches=new Map(),byPacket=new WeakMap(),stubs=new WeakMap(); // `${tile}|${id}|${source material}`
  const of=(tile,id)=>{const out=[];for (const p of patches.values()) if (p.key===tile.key && p.id===id) out.push(p);return out;};
  function patchFor(tile,id,source,piece,options={}) {
    const name=`${tile.key}|${id}|${options.name ?? source.userData.packet.material}${source?.uuid ?? ''}`;
    let p=patches.get(name);
    if (!p) {
      p=createPatch({id,key:tile.key,material:piece.material,layout:piece.layout,materialObject:options.material ?? source.material,like:options.like ?? source,solid:options.solid ?? true,world,parent:tile.group,room:options.room});
      patches.set(name,p);byPacket.set(p.packet,p);
    }
    return p;
  }
  const ranges=new WeakMap();
  /** Triangles of a packet that belong to an id, as numbers; null where the packet names nobody. */
  function ownTriangles(packet,id) {
    if (packet.patch) {
      if (packet.owner!==id) return [];
      const out=[];
      for (let t=0;t<packet.parts[0].count/3;t++) if (packet.index[t*3]!==packet.index[t*3+1]) out.push(t);
      return out;
    }
    if (!packet.parts) return null;
    let m=ranges.get(packet);
    if (!m || m.n!==packet.parts.length) {
      ranges.set(packet,m={n:packet.parts.length,by:new Map()});
      for (const p of packet.parts) {let l=m.by.get(p.id);if (!l) m.by.set(p.id,l=[]);l.push(p.start/3,(p.start+p.count)/3);}
    }
    const l=m.by.get(id),out=[];
    if (l) for (let k=0;k<l.length;k+=2) for (let t=l[k];t<l[k+1];t++) if (packet.index[t*3]!==packet.index[t*3+1]) out.push(t);
    return out;
  }
  const union=solids=>solids.reduce((o,s)=>{for (let i=0;i<3;i++) {o[i]=Math.min(o[i],s.box[i]);o[i+3]=Math.max(o[i+3],s.box[i+3]);}return o;},[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]);
  const inside=(solids,x,y,z)=>solids.some(s=>s.every(p=>p[0]*x+p[1]*y+p[2]*z<=p[3]));

  /**
   * Work out a cut through everything a thing is drawn by. Nothing changes until apply() is called.
   * -> generator returning {fallen, rims, solid, tone, apply()}. match: for things without an id; decks: and whatever lies on a bridge.
   */
  function* cutting(tile,id,solids,{match=/^bldg/,decks=false,onGone=null,only=null}={}) {
    const box=union(solids),wide=widened(solids),reach=union(wide),jobs=[],fallen=[],inner=[],rims=[],tone=[0,0,0];
    let toned=0,solid=0;
    for (const mesh of [...tile.group.children]) {
      const packet=mesh.userData.packet;
      if (!packet?.index?.length || only && packet!==only) continue;
      const own=packet.patch && packet.owner===id;
      if (!own && !match.test(packet.material) && !(decks && packet.onDeck)) continue;
      if (packet.patch && !own && id!==null) continue;
      const b=packet.bounds;
      if (b && (b[0]>box[3] || b[3]<box[0] || b[1]>box[4] || b[4]<box[1] || b[2]>box[5] || b[5]<box[2])) continue;
      const mine=id===null?packet.patch?ownTriangles(packet,packet.owner):null:ownTriangles(packet,id);
      if (id!==null && !mine?.length) continue;
      const room=packet.material==='ruin';
      let list=touchingTriangles(packet,box,mine);
      if (room && packet.extra?.aTag) {
        // The broken edges of what went before go with what they were the edges of; they hung in the air as a cage of thin strips.
        const tag=packet.extra.aTag.array,edge=t=>tag[packet.index[t*3]*2]===EDGED,edges=touchingTriangles(packet,reach,mine).filter(edge);
        list=list.filter(t=>!edge(t));
        if (edges.length) {const r=yield* carving(lift(packet,edges),wide,{rims:false,every:90});if (r.inside.count) {inner.push(r.inside);jobs.push({mesh,packet,gone:edges,kept:r.outside});}}
      }
      if (!list.length) continue;
      const small=packet.fade || SMALL.test(packet.material);
      const all=lift(packet,list);
      if (small) { // whole fittings, by their middle
        const gone=list.filter((t,k)=>{const S=all.stride,d=all.data,o=k*3*S;return inside(solids,(d[o]+d[o+S]+d[o+S*2])/3,(d[o+1]+d[o+S+1]+d[o+S*2+1])/3,(d[o+2]+d[o+S+2]+d[o+S*2+2])/3);});
        // What runs on past the blow (a gutter, a rail, a cornice) is cut at it: taken or left by its middle it hung in the air. Close
        // detail comes and goes (world/near.js) and is cut again each time; what is left of its runs stays in the patch, laid there once.
        const D=all.data,S=all.stride,far=(k,a,b)=>(D[(k*3+a)*S]-D[(k*3+b)*S])**2+(D[(k*3+a)*S+1]-D[(k*3+b)*S+1])**2+(D[(k*3+a)*S+2]-D[(k*3+b)*S+2])**2>1.7;
        const long=list.filter((t,k)=>far(k,0,1) || far(k,1,2) || far(k,2,0)),runs=new Set(long),short=gone.filter(t=>!runs.has(t));
        if (short.length) {fallen.push(lift(packet,short));jobs.push({mesh,packet,gone:short,kept:null});}
        if (long.length) {const r=yield* carving(lift(packet,long),solids,{rims:false,every:90});if (r.inside.count) {fallen.push(r.inside);jobs.push({mesh,packet,gone:long,kept:r.outside,once:Boolean(packet.fade)});}}
        yield;
        continue;
      }
      const r=yield* carving(all,solids,{tag:room?all.stride-1:-1,every:90});
      if (!r.inside.count) {yield;continue;}
      // A scrap of what is kept that no longer reaches past the blow hangs in the air: it goes with the rest.
      if (r.outside.count) {const [kept,loose]=scraps(r.outside,box);r.outside=kept;if (loose) r.inside=join(r.inside,loose);}
      (room?inner:fallen).push(r.inside);
      for (const e of r.rims) {e.room=room;rims.push(e);}
      if (!room) solid+=r.inside.count;
      jobs.push({mesh,packet,gone:list,kept:r.outside});
      const c=packet.color,n=packet.colorSize ?? 3;
      if (c && /Wall|Facade/.test(packet.material)) {const q=packet.index[list[0]*3]*n;for (let k=0;k<3;k++) tone[k]+=(c[q+k]/255)**2;toned++;}
      yield;
    }
    return {fallen,inner,rims,solid:solid>0,tone:toned?tone.map(v=>v/toned):null,
      apply() {
        for (const j of jobs) {
          if (j.packet.patch) {
            const p=byPacket.get(j.packet);
            p?.remove(j.gone);
            if (j.kept) p?.append(j.kept);
            continue;
          }
          const live=j.gone.filter(t=>j.packet.index[t*3]!==j.packet.index[t*3+1]);
          onGone?.(j.packet,live);
          const range=collapse(j.packet,live);
          if (range) {const index=j.mesh.geometry.index;index.addUpdateRange(range[0],range[1]-range[0]);index.needsUpdate=true;}
          if (j.once) {let laid=stubs.get(solids);if (!laid) stubs.set(solids,laid=new WeakSet());if (laid.has(j.packet)) continue;laid.add(j.packet);}
          if (j.kept?.count) patchFor(tile,id ?? 'loose',j.mesh,j.kept).append(j.kept);
        }
      }};
  }
  /** The openings of a building as they were drawn: [x,y,z of the middle, width, height, style, nx,nz the way it faces] each. */
  function openings(tile,id) {
    const out=[];
    for (const mesh of tile.group.children) {
      const packet=mesh.userData.packet,open=packet?.material==='bldgOpening' && packet.extra?.aOpen;
      if (!open) continue;
      const p=packet.position,ix=packet.index;
      for (const t of ownTriangles(packet,id) ?? []) {
        // Half a pane: the middle of the long side is the middle of the whole.
        let best=-1,x=0,y=0,z=0;
        for (let k=0;k<3;k++) {
          const a=ix[t*3+k]*3,b=ix[t*3+(k+1)%3]*3,d=Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2]);
          if (d>best) {best=d;x=(p[a]+p[b])/2;y=(p[a+1]+p[b+1])/2;z=(p[a+2]+p[b+2])/2;}
        }
        const o=ix[t*3]*open.itemSize;
        const a=ix[t*3]*3,b=ix[t*3+1]*3,c=ix[t*3+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],nx=uy*vz-uz*vy,nz=ux*vy-uy*vx,l=Math.hypot(nx,nz);
        if (l>1e-6) out.push([x,y,z,open.array[o],open.array[o+1],Math.floor(open.array[o+2]/256)%32,nx/l,nz/l]);
      }
    }
    return out;
  }
  /** The panes a building's facade material draws near a point (gen/buildings/facade-windows.js), nearest first. */
  function facadePanes(tile,id,x,y,z,reach) {
    const out=[];
    for (const mesh of tile.group.children) {
      const packet=mesh.userData.packet,x4=packet?.material==='bldgFacade' && !packet.fade && packet.extra?.aFacade;
      if (!x4 || !packet.uv) continue;
      const p=packet.position,ix=packet.index,at=v=>[p[v*3],p[v*3+1],p[v*3+2]],uv=v=>[packet.uv[v*2],packet.uv[v*2+1]];
      for (const t of ownTriangles(packet,id) ?? []) {
        const a=ix[t*3],b=ix[t*3+1],c=ix[t*3+2];
        if (a===b) continue;
        let near=true;
        for (let i=0;i<3 && near;i++) {const q=[x,y,z][i],l=[p[a*3+i],p[b*3+i],p[c*3+i]];near=Math.min(...l)<q+reach && Math.max(...l)>q-reach;}
        if (near) out.push(...panesNear([at(a),at(b),at(c)],[uv(a),uv(b),uv(c)],x4.array.subarray(a*x4.itemSize,a*x4.itemSize+4),x,y,z,reach));
      }
    }
    return out.sort((q,r)=>q.d-r.d);
  }
  /** Whole triangles leave a packet or a patch. */
  function remove(mesh,packet,list,onGone=null) {
    if (!list.length) return;
    if (packet.patch) {byPacket.get(packet)?.remove(list);return;}
    onGone?.(packet,list);
    const range=collapse(packet,list);
    if (range) {const index=mesh.geometry.index;index.addUpdateRange(range[0],range[1]-range[0]);index.needsUpdate=true;}
  }
  /** Pieces of a cut piece that lie wholly within a box: [kept, loose|null]. */
  function scraps(piece,box) {
    const S=piece.stride,D=piece.data,n=piece.count/3,pos=new Float32Array(n*9);
    for (let t=0;t<n;t++) for (let k=0;k<3;k++) for (let i=0;i<3;i++) pos[t*9+k*3+i]=D[(t*3+k)*S+i];
    const keep=[],drop=[],m=.05;
    for (const isle of islands(pos)) {
      let inside=true,area=0;
      for (const t of isle) {const o=t*9,ux=pos[o+3]-pos[o],uy=pos[o+4]-pos[o+1],uz=pos[o+5]-pos[o+2],vx=pos[o+6]-pos[o],vy=pos[o+7]-pos[o+1],vz=pos[o+8]-pos[o+2];area+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;}
      if (area>.8) {keep.push(...isle);continue;}
      for (const t of isle) {for (let k=0;k<9 && inside;k++) {const v=pos[t*9+k],i=k%3;if (v<box[i]+m || v>box[i+3]-m) inside=false;}if (!inside) break;}
      (inside?drop:keep).push(...isle);
    }
    if (!drop.length) return [piece,null];
    const take=list=>{const d=new Float32Array(list.length*3*S);list.forEach((t,k)=>d.set(D.subarray(t*3*S,(t+1)*3*S),k*3*S));return {...piece,data:d,count:list.length*3};};
    return [take(keep),take(drop)];
  }
  const join=(a,b)=>{const d=new Float32Array((a.count+b.count)*a.stride);d.set(a.data.subarray(0,a.count*a.stride));d.set(b.data.subarray(0,b.count*b.stride),a.count*a.stride);return {...a,data:d,count:a.count+b.count};};
  const now=g=>{for (;;) {const n=g.next();if (n.done) return n.value;}};
  return {
    of,patchFor,ownTriangles,openings,facadePanes,cutting,remove,
    cut:(tile,id,solids,options)=>now(cutting(tile,id,solids,options)),
    /** All that is left of a thing in its patches, as loose pieces; the patches stay in the picture until drop(). */
    left(tile,id) {
      const out=[];
      for (const p of patches.values()) if (p.key===tile.key && p.id===id) {const list=ownTriangles(p.packet,id);if (list.length) out.push(lift(p.packet,list));}
      return out;
    },
    drop(tile,id) {
      for (const [name,p] of patches) if (p.key===tile.key && p.id===id) {
        patches.delete(name);
        if (noted()) {p.hide(true);note({run() {patches.set(name,p);p.hide(false);}});} else p.dispose();
      }
    },
    /** Not solid while the ground beneath is read, as if it were gone; still in the picture. */
    hush(tile,id,on) {for (const p of patches.values()) if (p.key===tile.key && p.id===id) p.body.count=on?0:p.packet.parts[0].count;},
    /** Both at once. */
    strip(tile,id) {const out=this.left(tile,id);this.drop(tile,id);return out;},
    forget(key) {for (const [k,p] of patches) if (p.key===key) {p.body.count=0;patches.delete(k);}},
    reset() {for (const p of patches.values()) p.dispose();patches.clear();},
    get list() {return patches;},
  };
}
