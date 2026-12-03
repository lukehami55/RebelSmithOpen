// One instanced mesh per kind across all resident tiles. Objects dissolve by
// distance with a fixed screen pattern, so nothing pops.
import * as THREE from 'three';
import {STRIDE} from '../core/packets.js';

const NOISE='fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))';

/** Adds a distance dissolve to any instanced material. */
export function withDissolve(material,range) {
  const previous=material.onBeforeCompile;
  material.onBeforeCompile=(p,r)=>{
    previous?.(p,r);
    p.uniforms.dissolve={value:range};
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

/** One packet per 64 m cell, so a near tile does not draw its far props. */
function cells(packet) {
  if (packet.count<4) return [packet];
  const map=new Map();
  for (let k=0;k<packet.count;k++) {
    const id=Math.floor(packet.data[k*STRIDE]/CELL)*8192+Math.floor(packet.data[k*STRIDE+2]/CELL);
    if (!map.has(id)) map.set(id,[]);
    map.get(id).push(k);
  }
  return [...map.values()].map(list=>{
    const data=new Float32Array(list.length*STRIDE);
    list.forEach((k,i)=>data.set(packet.data.subarray(k*STRIDE,(k+1)*STRIDE),i*STRIDE));
    return {...packet,count:list.length,data};
  });
}

export class Instancer {
  /** prototypes: {[kind]: {geometry, material, range, castShadow}} */
  constructor(scene,prototypes,external={}) {
    this.scene=scene;
    this.prototypes=prototypes;
    this.external=external; // kind prefix -> {add(key,packet,tile), remove(key)}
    this.tiles=new Map();
    this.kinds=new Map();
    this.missing=new Set();
    this.dirty=new Set();
    this.fresh=new Set(); // kinds whose instances really changed, so their shadows must be redrawn
    this.eye=null;
  }
  add(key,packets,tile) {
    const kept=[];
    for (const packet of packets) {
      const owner=Object.entries(this.external).find(([prefix])=>packet.kind.startsWith(prefix))?.[1];
      if (owner) {owner.add(key,packet,tile);continue;}
      if (!this.prototypes[packet.kind]) {
        if (!this.missing.has(packet.kind)) {this.missing.add(packet.kind);console.warn('No prototype for',packet.kind);}
        continue;
      }
      const range=this.prototypes[packet.kind].range;
      for (const part of range && range<600?cells(packet):[packet]) {
        const box=[Infinity,Infinity,-Infinity,-Infinity];
        for (let k=0;k<part.count;k++) {
          const x=part.data[k*STRIDE],z=part.data[k*STRIDE+2];
          box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],z);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],z);
        }
        const p={...part,box,near:true};
        if (this.eye) p.near=this.reach(p)<ENTER;
        kept.push(p);
      }
      this.dirty.add(packet.kind);
      this.fresh.add(packet.kind);
    }
    this.tiles.set(key,kept);
  }
  remove(key) {
    for (const p of this.tiles.get(key) ?? []) {this.dirty.add(p.kind);this.fresh.add(p.kind);}
    this.tiles.delete(key);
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
    if (!this.eye || Math.hypot(x-this.eye[0],z-this.eye[1])>12) {
      this.eye=[x,z];
      for (const list of this.tiles.values()) for (const p of list) {
        const beyond=this.reach(p),near=p.near?beyond<LEAVE:beyond<ENTER;
        if (near!==p.near) {p.near=near;this.dirty.add(p.kind);}
      }
    }
    // A few kinds per frame: rebuilding is a buffer copy, but be gentle.
    let budget=5;
    for (const kind of this.dirty) {
      if (!budget--) break;
      this.dirty.delete(kind);
      this.rebuild(kind);
    }
  }
  rebuild(kind) {
    const packets=[];
    let count=0;
    for (const list of this.tiles.values()) for (const p of list) if (p.kind===kind && p.near) {packets.push(p);count+=p.count;}
    const proto=this.prototypes[kind],parts=proto.parts ?? [proto];
    let pool=this.kinds.get(kind);
    if (!pool || pool.capacity<count) {
      if (pool) for (const mesh of pool.meshes) {this.scene.remove(mesh);mesh.dispose();}
      const capacity=Math.ceil(Math.max(32,count)*1.5);
      const matrix=new THREE.InstancedBufferAttribute(new Float32Array(capacity*16),16),color=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3);
      const variant=new THREE.InstancedBufferAttribute(new Float32Array(capacity*2),2);
      pool={capacity,matrix,color,variant,count:0,meshes:parts.map(part=>{
        const mesh=new THREE.InstancedMesh(part.geometry.clone(),part.material,1);
        mesh.geometry.setAttribute('aVariant',variant);
        mesh.instanceMatrix=matrix;
        mesh.instanceColor=color;
        Object.assign(mesh,{frustumCulled:false,castShadow:Boolean(part.castShadow),receiveShadow:true,matrixAutoUpdate:false});
        this.scene.add(mesh);
        return mesh;
      })};
      this.kinds.set(kind,pool);
    }
    const m=pool.matrix.array,c=pool.color.array,v=pool.variant.array;
    let i=0;
    for (const {data,count:n} of packets) for (let k=0;k<n;k++,i++) {
      const o=k*STRIDE,sx=data[o+4],sy=data[o+5],sz=data[o+6],cos=Math.cos(data[o+3]),sin=Math.sin(data[o+3]),q=i*16;
      // Yaw turns +z toward (sin, cos). Wires shear instead: sy is the rise over their length.
      m[q]=cos*(proto.wire?1:sx);m[q+1]=0;m[q+2]=-sin*(proto.wire?1:sx);m[q+3]=0;
      m[q+4]=0;m[q+5]=proto.wire?1:sy;m[q+6]=0;m[q+7]=0;
      m[q+8]=sin*sz;m[q+9]=proto.wire?sy:0;m[q+10]=cos*sz;m[q+11]=0;
      m[q+12]=data[o];m[q+13]=data[o+1];m[q+14]=data[o+2];m[q+15]=1;
      c[i*3]=data[o+8];c[i*3+1]=data[o+9];c[i*3+2]=data[o+10];
      v[i*2]=data[o+7];v[i*2+1]=data[o+11];
    }
    pool.count=count;
    if (this.fresh.delete(kind)) this.changed=true;
    for (const mesh of pool.meshes) mesh.count=count;
    pool.matrix.needsUpdate=pool.color.needsUpdate=pool.variant.needsUpdate=true;
  }
  /** Remove one instance for good (a knocked-down sign). */
  hide(kind,x,z) {
    for (const list of this.tiles.values()) for (const p of list) if (p.kind===kind) for (let k=0;k<p.count;k++) {
      const o=k*STRIDE;
      if (Math.abs(p.data[o]-x)<.02 && Math.abs(p.data[o+2]-z)<.02) {p.data[o+4]=p.data[o+5]=p.data[o+6]=0;this.dirty.add(kind);this.fresh.add(kind);return true;}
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
      p.data[o+4]=p.data[o+5]=p.data[o+6]=0;
      this.dirty.add(p.kind);this.fresh.add(p.kind);
    }
  }
  stats() {return Object.fromEntries([...this.kinds].map(([k,m])=>[k,m.count]));}
}
