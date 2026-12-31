// One instanced mesh per kind across all resident tiles. Objects dissolve by
// distance with a fixed screen pattern, so nothing pops.
import * as THREE from 'three';
import {STRIDE} from '../core/packets.js';
import {anyIn,cascadeAt,cascadeVersion,cascadesNow,innermost,mapOf,perCascade,skipEmpty} from './cascades.js';
import {joinChanges} from './caster-change.js';
import {kin} from './kin.js';
import {tell} from './casters.js';

const NOISE='fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))';
// A residency range alone says nothing about visibility. Only skip cells
// when every part uses the actual camera-distance discard below.
const fades=new WeakMap();

/** Adds a distance dissolve to any instanced material. family: the same object for materials that differ in their range alone (render/kin.js). */
export function withDissolve(material,range,family=null) {
  const own={dissolve:{value:range}};
  if (family) kin(material,family,own);
  fades.set(material,range);
  const previous=material.onBeforeCompile;
  material.onBeforeCompile=(p,r)=>{
    previous?.(p,r);
    Object.assign(p.uniforms,own);
    p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\nvarying float vDissolve;uniform float dissolve;')
      .replace('#include <project_vertex>',`#include <project_vertex>
        {
          vec3 at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
          vDissolve=1.-smoothstep(dissolve*.72,dissolve,distance(at,cameraPosition));
          if (vDissolve<=0.) gl_Position=vec4(2.,2.,2.,0.);
        }`);
    p.fragmentShader=p.fragmentShader.replace('#include <common>','#include <common>\nvarying float vDissolve;')
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\nif (vDissolve<1. && vDissolve<=${NOISE}) discard;`);
  };
  const key=material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey=()=>`${key?key():''}|dissolve`;
  return material;
}

// Packets this far past the point where their pieces have dissolved are left out.
const ENTER=75,LEAVE=125,CELL=64;
// Casters are sorted by the innermost shadow map that reaches them, with room for the maps to move this far before they are sorted again.
const ROOM=44,HEAVY=6000;

/**
 * One packet per 64 m cell, so a near tile does not draw its far props. The rows are put in cell order
 * and each cell is a view of the same memory: what the game hides in a tile's packet is hidden here too.
 */
export function cells(packet) {
  if (packet.count<4) return [packet];
  const map=new Map(),{data}=packet;
  for (let k=0;k<packet.count;k++) {
    const id=Math.floor(data[k*STRIDE]/CELL)*8192+Math.floor(data[k*STRIDE+2]/CELL);
    if (!map.has(id)) map.set(id,[]);
    map.get(id).push(k);
  }
  const old=data.slice(0,packet.count*STRIDE),out=[];
  let at=0;
  for (const list of map.values()) {
    const start=at;
    for (const k of list) data.set(old.subarray(k*STRIDE,(k+1)*STRIDE),at++*STRIDE);
    out.push({...packet,count:list.length,data:data.subarray(start*STRIDE,at*STRIDE)});
  }
  return out;
}

/** Kinds whose instances changed, each with where: true (anywhere) or spheres [x,y,z,r,...], so that only the shadow maps that show them are redrawn. */
class Changes extends Map {
  add(kind) {this.set(kind,true);return this;}
  at(kind,x,y,z,r) {const w=this.get(kind);if (w===true) return;if (w) w.push(x,y,z,r);else this.set(kind,[x,y,z,r]);}
}

const FRUSTUM=new THREE.Frustum(),PM=new THREE.Matrix4(),EYE=new THREE.Vector3(),PLANES=new Float64Array(24);
// What look() asks of each packet every frame, end to end: its sphere (radius -1: none, always drawn) and the box of its origins.
const ASKED=10;

// The shader uses the instance origin, even for elongated props. A box of
// origins gives a conservative bound. Allow a metre for floating point error.
function inRange(a,o,r2) {
  const dx=Math.max(0,a[o+4]-EYE.x,EYE.x-a[o+6]),dz=Math.max(0,a[o+5]-EYE.z,EYE.z-a[o+7]);
  const dy=Math.max(0,a[o+8]-EYE.y,EYE.y-a[o+9]);
  return dx*dx+dy*dy+dz*dz<=r2;
}
function inView(a,o) {
  const x=a[o],y=a[o+1],z=a[o+2],edge=-a[o+3];
  for (let k=0;k<24;k+=4) if (PLANES[k]*x+PLANES[k+1]*y+PLANES[k+2]*z+PLANES[k+3]<edge) return false;
  return true;
}

function rowChanged(instancer,kind,data,o) {
  const proto=instancer.prototypes?.[kind],s=Math.max(Math.abs(data[o+4]),Math.abs(data[o+5]),Math.abs(data[o+6]));
  if (!proto?.tall || proto.wire || !Number.isFinite(s) || !instancer.fresh.at) instancer.fresh.add(kind);
  else instancer.fresh.at(kind,data[o],data[o+1],data[o+2],proto.tall*s+.5);
}

// Axis-aligned prototypes (boxes, signs, wires) need just the exact endpoints
// of signed normalized bytes. Leave all other normals at authored precision.
// The shader reads xyz. The fourth byte keeps each vertex word aligned.
function clonePart(geometry) {
  const g=geometry.clone(),a=g.attributes.normal;
  if (a?.itemSize!==3 || !(a.array instanceof Float32Array) || a.isInterleavedBufferAttribute) return g;
  const src=a.array;
  for (let i=0;i<src.length;i++) if (src[i]!==0 && src[i]!==1 && src[i]!==-1) return g;
  const packed=new Int8Array(a.count*4);
  for (let i=0,j=0;i<src.length;i+=3,j+=4) {
    packed[j]=src[i]*127;packed[j+1]=src[i+1]*127;packed[j+2]=src[i+2]*127;
  }
  return g.setAttribute('normal',new THREE.BufferAttribute(packed,4,true));
}

export class Instancer {
  /** prototypes: {[kind]: {geometry, material, range, castShadow}} */
  constructor(scene,prototypes,external={}) {
    this.scene=scene;
    this.prototypes=prototypes;
    this.external=external; // kind prefix -> {add(key,packet,tile), remove(key)}
    this.tiles=new Map();
    this.byKind=new Map(); // the same packets: tile -> kind -> packets
    this.kinds=new Map();
    this.missing=new Set();
    this.dirty=new Set();
    this.fresh=new Changes(); // kinds whose instances really changed, so their shadows must be redrawn
    this.eye=null;
    this.gone=0; // metres it has gone in all
    this.sorted=null; // where the shadow maps were when the casters were sorted
    this.view=true; // the picture draws only the cells in view; false (tools): every resident instance, as the shadow maps do
    this.seen=null; // the camera the cells were chosen for, and its matrices then
    // Every kind gets its buffers and, with them, its shaders while the place is being made: a kind met for the
    // first time in flight would stop the picture while its program is built.
    this.unprimed=Object.keys(prototypes);
  }
  add(key,packets,tile) {
    const kept=[];
    for (const packet of packets) {
      const owner=this.outside(packet);
      if (owner) {owner.add(key,packet,tile);continue;}
      if (!this.prototypes[packet.kind]) {
        if (!this.missing.has(packet.kind)) {this.missing.add(packet.kind);console.warn('No prototype for',packet.kind);}
        continue;
      }
      const range=this.prototypes[packet.kind].range;
      for (const part of range && range<600?cells(packet):[packet]) {
        const box=[Infinity,Infinity,-Infinity,-Infinity],ys=[Infinity,-Infinity,0];
        for (let k=0;k<part.count;k++) {
          const o=k*STRIDE,x=part.data[o],z=part.data[o+2],y=part.data[o+1];
          box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],z);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],z);
          if (y>-5e4) {ys[0]=Math.min(ys[0],y);ys[1]=Math.max(ys[1],y);}
          ys[2]=Math.max(ys[2],Math.abs(part.data[o+4]),Math.abs(part.data[o+5]),Math.abs(part.data[o+6]));
        }
        const p={...part,box,ys,near:true,y:part.data[1]};
        if (this.eye) p.near=this.reach(p)<ENTER;
        kept.push(p);
        this.packetChanged(p);
      }
      this.dirty.add(packet.kind);
    }
    this.tiles.set(key,kept);
    const by=new Map();
    for (const p of kept) {const list=by.get(p.kind);if (list) list.push(p);else by.set(p.kind,[p]);}
    this.byKind.delete(key);this.byKind.set(key,by);
  }
  /** A packet of instances came or went: its shadows are redrawn only where the maps show them. */
  packetChanged({kind,box,ys,count}) {
    if (!count) return;
    const tall=this.prototypes[kind]?.tall,s=[(box[0]+box[2])/2,(ys[0]+ys[1])/2,(box[1]+box[3])/2,Math.hypot(box[2]-box[0],ys[1]-ys[0],box[3]-box[1])/2+(tall ?? 0)*ys[2]+.5];
    if (!tall || this.prototypes[kind].wire || !s.every(Number.isFinite)) this.fresh.add(kind);
    else this.fresh.at(kind,...s);
  }
  /** Have the looks of these packets all that they fetch for themselves (material.needs)? */
  ready(packets,renderer) {
    let ready=true;
    for (const {kind} of packets ?? []) {
      const proto=this.prototypes[kind];
      for (const p of proto?.parts ?? [proto]) for (const m of [p?.material].flat()) if (m?.needs && !m.needs(renderer)) ready=false;
    }
    return ready;
  }
  /** One packet of a tile that stands, later than the rest or before it: what it stands on came or went (world/borne.js). */
  join(key,packet,tile) {this.outside(packet)?.add(key,packet,tile);}
  part(key,packet) {this.outside(packet)?.part?.(key,packet);}
  outside(packet) {return Object.entries(this.external).find(([prefix])=>packet.kind.startsWith(prefix))?.[1];}
  remove(key) {
    for (const p of this.tiles.get(key) ?? []) {this.dirty.add(p.kind);this.packetChanged(p);}
    this.tiles.delete(key);this.byKind.delete(key);
    for (const owner of new Set(Object.values(this.external))) owner.remove(key);
  }
  /** Metres from the eye to the packet beyond its kind's range. */
  reach({kind,box}) {
    const range=this.prototypes[kind].range;
    if (!range) return -Infinity;
    const dx=Math.max(box[0]-this.eye[0],0,this.eye[0]-box[2]),dz=Math.max(box[1]-this.eye[1],0,this.eye[1]-box[3]);
    return Math.hypot(dx,dz)-range;
  }
  update(camera) {
    const {x,z}=camera.position;
    const far=this.eye?Math.hypot(x-this.eye[0],z-this.eye[1]):Infinity;
    if (far>12) {
      if (this.eye) this.gone+=far;
      this.eye=[x,z];
      const {gone}=this;
      for (const list of this.tiles.values()) for (const p of list) {
        if (p.rest>gone) continue; // it has not gone as far as to this packet's bound
        const beyond=this.reach(p),near=p.near?beyond<LEAVE:beyond<ENTER;
        if (near!==p.near) {p.near=near;this.dirty.add(p.kind);}
        p.rest=gone+Math.abs(beyond-(near?LEAVE:ENTER))-.01;
      }
    }
    this.sort();
    for (let k=0;k<4 && this.unprimed.length;k++) {const kind=this.unprimed.pop();if (!this.kinds.has(kind)) this.dirty.add(kind);}
    // A few kinds per frame: rebuilding is a buffer copy, but be gentle.
    const end=performance.now()+2.2;
    let budget=8;
    for (const kind of this.dirty) {
      if (!budget-- || budget<7 && performance.now()>end) break;
      this.dirty.delete(kind);
      this.rebuild(kind);
    }
    this.look(camera);
  }
  /**
   * The cells (packets) of each pool that meet the camera's view, end to end in a copy the picture draws: a pool holds every
   * instance near the eye, most of them behind it. Copied again only when the cells in view change. The shadow maps, and any
   * other eye or a camera moved since (sees()), are given the whole pool (wholeFor).
   */
  look(camera) {
    camera.updateMatrixWorld();
    const m=this.seen?.m ?? new Float64Array(32);
    m.set(camera.matrixWorldInverse.elements);m.set(camera.projectionMatrix.elements,16);
    this.seen={camera,m};
    FRUSTUM.setFromProjectionMatrix(PM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    FRUSTUM.planes.forEach(({normal:n,constant},k)=>{PLANES[k*4]=n.x;PLANES[k*4+1]=n.y;PLANES[k*4+2]=n.z;PLANES[k*4+3]=constant;});
    EYE.setFromMatrixPosition(camera.matrixWorld);
    for (const pool of this.kinds.values()) {
      const s=pool.seen,list=pool.packets,{asked,fade2}=pool,{shown}=s;
      if (!list) continue;
      let changed=s.dirty;
      for (let j=0,o=0;j<shown.length;j++,o+=ASKED) {
        const v=!this.view || asked[o+3]<0 || inView(asked,o) && (!fade2 || inRange(asked,o,fade2))?1:0;
        if (v!==shown[j]) {shown[j]=v;changed=true;}
      }
      if (!changed) continue;
      s.dirty=false;
      let at=0;
      for (let j=0;j<list.length;j++) if (s.shown[j]) {
        const {at:a,count:n}=list[j];
        s.matrix.array.set(pool.matrix.array.subarray(a*16,(a+n)*16),at*16);
        s.color.array.set(pool.color.array.subarray(a*3,(a+n)*3),at*3);
        s.variant.array.set(pool.variant.array.subarray(a*2,(a+n)*2),at*2);
        at+=n;
      }
      s.count=at;
      for (const mesh of pool.meshes) mesh.count=at;
      if (at) for (const a of [s.matrix,s.color,s.variant]) {a.clearUpdateRanges();a.addUpdateRange(0,at*a.itemSize);a.needsUpdate=true;}
    }
  }
  /** Was the cells' choice made for this camera as it is now? */
  sees(camera) {
    const s=this.seen;
    if (!this.view || s?.camera!==camera) return false;
    const a=camera.matrixWorldInverse.elements,b=camera.projectionMatrix.elements;
    for (let k=0;k<16;k++) if (a[k]!==s.m[k] || b[k]!==s.m[16+k]) return false;
    return true;
  }
  /** Between passes a mesh holds the cells in view; a shadow map (in its per-map order) or another eye gets the whole pool. Both stay on the card. */
  wholeFor(mesh,poolOf) {
    const g=mesh.geometry;
    let whole=false;
    const all=()=>{const p=poolOf();mesh.instanceMatrix=p.matrix;mesh.instanceColor=p.color;g.attributes.aVariant=p.variant;mesh.count=p.count;whole=true;};
    const back=()=>{if (!whole) return;const s=poolOf().seen;mesh.instanceMatrix=s.matrix;mesh.instanceColor=s.color;g.attributes.aVariant=s.variant;mesh.count=s.count;whole=false;};
    const before=mesh.onBeforeShadow,after=mesh.onAfterShadow;
    mesh.onBeforeShadow=function(...a) {
      all();before.apply(this,a);
      // Most pools have nothing in the nearest map: a kind that stands three streets off is not drawn into it at all.
      const {asked,packets}=poolOf();
      if (mesh.count && !anyIn(mapOf(a[3]),asked,packets.length,ASKED)) mesh.count=0;
    };
    mesh.onAfterShadow=function(...a) {after.apply(this,a);back();};
    mesh.onBeforeRender=(renderer,scene,camera)=>{if (!this.sees(camera)) all();};
    mesh.onAfterRender=back;
    mesh.blank=camera=>mesh.count===0 && this.sees(camera); // render/together.js
  }
  /** Heavy casters are put in order again when the shadow maps have moved some way. */
  sort() {
    const [x,y,w]=cascadeAt(),version=cascadeVersion(),s=this.sorted;
    if (!Number.isFinite(x)) return;
    const far=s?Math.hypot(x-s.x,y-s.y,w-s.w):Infinity;
    if (s && s.version===version && far<ROOM*.7) return;
    this.sorted={x,y,w,version};
    for (const [kind,pool] of this.kinds) if (pool.heavy) {
      this.dirty.add(kind);
      // A leap: what was drawn into the maps meanwhile may lack some.
      if (far>ROOM || s?.version!==version) this.fresh.add(kind);
    }
  }
  rebuild(kind) {
    const packets=[];
    let count=0;
    for (const by of this.byKind.values()) for (const p of by.get(kind) ?? []) if (p.near) {packets.push(p);count+=p.count;}
    const proto=this.prototypes[kind],parts=proto.parts ?? [proto];
    let pool=this.kinds.get(kind);
    if (!pool || pool.capacity<count) {
      if (pool) for (const mesh of pool.meshes) {this.scene.remove(mesh);mesh.dispose();mesh.geometry.dispose();}
      const capacity=Math.ceil(Math.max(32,count)*1.5);
      const matrix=new THREE.InstancedBufferAttribute(new Float32Array(capacity*16),16),color=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3);
      const variant=new THREE.InstancedBufferAttribute(new Float32Array(capacity*2),2);
      const seen={matrix:new THREE.InstancedBufferAttribute(new Float32Array(capacity*16),16),color:new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3),variant:new THREE.InstancedBufferAttribute(new Float32Array(capacity*2),2),count:0,shown:null,dirty:true};
      proto.tall ??= Math.max(...parts.map(p=>{p.geometry.computeBoundingSphere();return p.geometry.boundingSphere.radius+p.geometry.boundingSphere.center.length();}))*1.6;
      pool={capacity,matrix,color,variant,seen,count:0,casts:parts.some(p=>p.castShadow),triangles:parts.reduce((n,p)=>n+(p.castShadow?(p.geometry.index?.count ?? p.geometry.attributes.position.count)/3:0),0),meshes:parts.map(part=>{
        const mesh=new THREE.InstancedMesh(clonePart(part.geometry),part.material,1);
        // The cells in view are bound as usual; the whole pool rides along under other names, so that it is on the card for the shadow maps.
        mesh.geometry.setAttribute('aVariant',seen.variant);
        for (const [name,a] of [['wholeMatrix',matrix],['wholeColor',color],['wholeVariant',variant]]) mesh.geometry.setAttribute(name,a);
        mesh.instanceMatrix=seen.matrix;
        mesh.instanceColor=seen.color;
        Object.assign(mesh,{frustumCulled:false,castShadow:Boolean(part.castShadow),receiveShadow:true,matrixAutoUpdate:false,renderOrder:part.renderOrder ?? 0});
        tell(mesh); // (this.changed)
        if (part.castShadow) perCascade(mesh,()=>this.kinds.get(kind));
        this.wholeFor(mesh,()=>this.kinds.get(kind));
        if (part.castShadow) skipEmpty(mesh);
        this.scene.add(mesh);
        return mesh;
      })};
      const fade=Math.max(...parts.map(p=>fades.get(p.material) ?? Infinity));
      pool.fade2=Number.isFinite(fade)?(fade+1)**2:0;
      this.kinds.set(kind,pool);
    }
    const m=pool.matrix.array,c=pool.color.array,v=pool.variant.array;
    let i=0;
    // Heavy casters in order of the innermost shadow map that reaches them, so that each map is given only its own.
    pool.counts=null;
    pool.heavy=pool.casts && count*pool.triangles>HEAVY;
    if (pool.heavy) {
      const counts=[0,0,0,0];
      for (const p of packets) {
        const [x0,z0,x1,z1]=p.box,r=Math.hypot(x1-x0,z1-z0)/2+proto.tall+ROOM;
        p.map=innermost((x0+x1)/2,p.y,(z0+z1)/2,r);
        counts[p.map]+=p.count;
      }
      packets.sort((a,b)=>a.map-b.map);
      Object.assign(pool,{counts:[counts[0],counts[0]+counts[1],counts[0]+counts[1]+counts[2]],at:cascadesNow(pool.at),room:ROOM-4});
    }
    // Where each cell lies in the pool, and the sphere its instances stand in (wires: sheared, at most 1.42 times their longest axis).
    for (const p of packets) {
      p.at=i;i+=p.count;
      if (p.sphere!==undefined) continue;
      const [x0,z0,x1,z1]=p.box,[y0,y1,s]=p.ys,r=Math.hypot(x1-x0,y1-y0,z1-z0)/2+proto.tall*Math.max(1,s)*1.42+.5;
      p.sphere=[x0,z0,x1,z1,y0,y1,r].every(Number.isFinite)?new THREE.Sphere(new THREE.Vector3((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),r):null;
    }
    i=0;
    const asked=pool.asked=new Float64Array(packets.length*ASKED);
    packets.forEach(({sphere:s,box,ys},j)=>{
      const o=j*ASKED;
      if (s) {asked[o]=s.center.x;asked[o+1]=s.center.y;asked[o+2]=s.center.z;asked[o+3]=s.radius;} else asked[o+3]=-1;
      asked.set(box,o+4);asked[o+8]=ys[0];asked[o+9]=ys[1];
    });
    pool.packets=packets;pool.seen.shown=new Uint8Array(packets.length);pool.seen.dirty=true;
    for (const p of packets) for (let k=0,{data,count:n}=p,turns=p.turns ??=new Float64Array(n*3).fill(NaN);k<n;k++,i++) {
      const o=k*STRIDE,sx=data[o+4],sy=data[o+5],sz=data[o+6],yaw=data[o+3],q=i*16;
      // A pool is made anew whenever a tile of it comes or goes; nearly all of it stands as it stood.
      if (turns[k*3]!==yaw) {turns[k*3]=yaw;turns[k*3+1]=Math.cos(yaw);turns[k*3+2]=Math.sin(yaw);}
      const cos=turns[k*3+1],sin=turns[k*3+2];
      // Yaw turns +z toward (sin, cos). Wires shear instead: sy is the rise over their length.
      m[q]=cos*(proto.wire?1:sx);m[q+1]=0;m[q+2]=-sin*(proto.wire?1:sx);m[q+3]=0;
      m[q+4]=0;m[q+5]=proto.wire?1:sy;m[q+6]=0;m[q+7]=0;
      m[q+8]=sin*sz;m[q+9]=proto.wire?sy:0;m[q+10]=cos*sz;m[q+11]=0;
      m[q+12]=data[o];m[q+13]=data[o+1];m[q+14]=data[o+2];m[q+15]=1;
      c[i*3]=data[o+8];c[i*3+1]=data[o+9];c[i*3+2]=data[o+10];
      v[i*2]=data[o+7];v[i*2+1]=data[o+11];
    }
    pool.count=count;
    const where=this.fresh.get(kind);
    // Wires and other kinds that cast none leave the shadow maps as they are: along a street full of them every tile came with one more redraw.
    if (this.fresh.delete(kind) && pool.casts) this.changed=joinChanges(this.changed,where);
    for (const mesh of pool.meshes) mesh.visible=count>0;
    // Only the rows in use travel to the card.
    if (count) for (const a of [pool.matrix,pool.color,pool.variant]) {a.clearUpdateRanges();a.addUpdateRange(0,count*a.itemSize);a.needsUpdate=true;}
  }
  /** Remove one instance for good (a knocked-down sign). */
  hide(kind,x,z) {
    for (const list of this.tiles.values()) for (const p of list) if (p.kind===kind) for (let k=0;k<p.count;k++) {
      const o=k*STRIDE;
      if (Math.abs(p.data[o]-x)<.02 && Math.abs(p.data[o+2]-z)<.02) {rowChanged(this,kind,p.data,o);p.data[o+4]=p.data[o+5]=p.data[o+6]=0;this.dirty.add(kind);return true;}
    }
    return false;
  }
  /** Hides fittings standing inside a fallen building. */
  hideWithin(key,{ring,y0,y1}) {
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for (const [x,z] of ring) {x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z);}
    const pad=.7;
    for (const p of this.tiles.get(key) ?? []) for (let k=0;k<p.count;k++) {
      const o=k*STRIDE,x=p.data[o],y=p.data[o+1],z=p.data[o+2];
      if (x<x0-pad || x>x1+pad || z<z0-pad || z>z1+pad || y<y0-1 || y>y1+6 || !p.data[o+5]) continue;
      let inside=false,near=Infinity;
      for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const [ax,az]=ring[j],[bx,bz]=ring[i],ux=bx-ax,uz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz || 1)));
        if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
        near=Math.min(near,Math.hypot(x-ax-ux*t,z-az-uz*t));
      }
      if (!inside && near>pad) continue;
      rowChanged(this,p.kind,p.data,o);
      p.data[o+4]=p.data[o+5]=p.data[o+6]=0;
      this.dirty.add(p.kind);
    }
  }
  /** One instance row (as it stood) was hidden or put back: its shadow is redrawn only where the maps show it. */
  changedAt(kind,data,o=0) {rowChanged(this,kind,data,o);}
  stats() {return Object.fromEntries([...this.kinds].map(([k,m])=>[k,m.count]));}
}
