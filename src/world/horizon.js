// Streams distant patches and hides them wherever a finished tile stands. The
// coverage map is read in the shader, so hand-over happens per tile, at range.
import * as THREE from 'three';
import {PATCH} from '../gen/horizon.js';
import {coverTexture} from '../render/textures.js';
import {groundProgram} from '../render/ground-materials.js';
import {TILE} from './world.js';

const RINGS=[3000,14000],CELLS=64;
const HIDE=level=>`
  {
    vec2 q=(vFar.xz-coverOrigin)/${TILE*CELLS}.;
    if (all(greaterThan(q,vec2(0.))) && all(lessThan(q,vec2(1.)))) {
      vec4 done=texture2D(finished,(floor(q*${CELLS}.)+.5)/${CELLS}.);
      if (done.r>.5${level===1?' || done.g>.5':''}) discard;
    }
  }`;

export class Horizon {
  constructor({scene,world,ground,water,trees=null}) {
    Object.assign(this,{scene,world,ground,water,trees});
    this.patches=new Map();
    this.pending=new Set();
    this.failed=new Map();
    this.queue=[];
    this.root=new THREE.Group();
    this.root.matrixAutoUpdate=false;
    scene.add(this.root);
    // r: finished 256 m tile; g: finished 1024 m patch (hides the far ring beneath)
    this.cover=new Uint8Array(CELLS*CELLS*4);
    this.coverTexture=new THREE.DataTexture(this.cover,CELLS,CELLS,THREE.RGBAFormat);
    this.coverTexture.magFilter=this.coverTexture.minFilter=THREE.NearestFilter;
    this.uniforms={finished:{value:this.coverTexture},coverOrigin:{value:new THREE.Vector2()}};
    this.origin=[0,0];
    this.shared=[0,1].map(level=>({ribbon:this.plain(level,'shade'),block:this.plain(level,'color'),water:this.still(level)}));
    world.onTile(()=>{this.dirty=true;});
    world.onHorizon=data=>this.queue.push(data);
    world.distant=this;
  }
  open() {
    for (const key of [...this.patches.keys()]) this.drop(key);
    this.pending.clear();
    this.failed.clear();
    this.queue.length=0;
  }
  hide(program,level) {
    Object.assign(program.uniforms,this.uniforms);
    program.vertexShader=program.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFar;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvFar=(modelMatrix*vec4(transformed,1.)).xyz;');
    program.fragmentShader=program.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vFar;uniform sampler2D finished;uniform vec2 coverOrigin;')
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>${HIDE(level)}`);
  }
  plain(level,attribute) {
    const material=new THREE.MeshLambertMaterial({vertexColors:attribute==='color',side:attribute==='shade'?THREE.DoubleSide:THREE.FrontSide,polygonOffset:attribute==='shade',polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    material.onBeforeCompile=p=>{
      this.hide(p,level);
      if (attribute!=='shade') return;
      p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\nattribute float shade;varying float vShade;').replace('#include <begin_vertex>','#include <begin_vertex>\nvShade=shade;');
      p.fragmentShader=p.fragmentShader.replace('#include <common>','#include <common>\nvarying float vShade;').replace('#include <map_fragment>','diffuseColor.rgb=vec3(1.,.985,.955)*vShade;');
    };
    material.customProgramCacheKey=()=>`far:${attribute}:${level}`;
    return material;
  }
  still(level) {
    const material=this.water.userData.far(),base=material.onBeforeCompile;
    material.onBeforeCompile=(p,r)=>{base(p,r);this.hide(p,level);};
    material.customProgramCacheKey=()=>`far:water:${level}`;
    return material;
  }
  terrain(level,texture,[w,n,e,s]) {
    const material=new THREE.MeshLambertMaterial();
    const own={...this.ground.uniforms,cover:{value:texture},coverBox:{value:new THREE.Vector4(w,n,1/(e-w),1/(s-n))}};
    material.onBeforeCompile=p=>{Object.assign(p.uniforms,own);groundProgram(p,'ground');this.hide(p,level);};
    material.customProgramCacheKey=()=>`far:ground:${level}`;
    return material;
  }
  /** Height of the far terrain, or null where no patch has arrived. */
  heightAt(x,z) {
    for (const level of [0,1]) {
      const size=PATCH[level],p=this.patches.get(`${level}:${Math.floor(x/size)},${Math.floor(z/size)}`);
      if (!p) continue;
      const {side,position}=p.ground,u=Math.min(side-1.0001,(x-p.bounds[0])/size*(side-1)),v=Math.min(side-1.0001,(z-p.bounds[1])/size*(side-1)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*side+i;
      const y=k=>position[k*3+1];
      return (y(o)*(1-a)+y(o+1)*a)*(1-b)+(y(o+side)*(1-a)+y(o+side+1)*a)*b;
    }
    return null;
  }
  /** Keys of near-ring patches within a distance. */
  needed(x,z,radius) {
    const keys=new Set(),size=PATCH[0];
    for (let pz=Math.floor((z-radius)/size);pz<=Math.floor((z+radius)/size);pz++) for (let px=Math.floor((x-radius)/size);px<=Math.floor((x+radius)/size);px++) {
      if (Math.hypot(Math.max(px*size-x,0,x-(px+1)*size),Math.max(pz*size-z,0,z-(pz+1)*size))<=radius) keys.add(`0:${px},${pz}`);
    }
    return keys;
  }
  /** vx,vz: travel in metres per second; patches ahead come first. */
  update(x,z,vx=0,vz=0) {
    const wanted=[],speed=Math.hypot(vx,vz),ahead=speed>3?Math.min(1800,speed*18):0,ax=ahead?vx/speed:0,az=ahead?vz/speed:0;
    RINGS.forEach((radius,level)=>{
      const size=PATCH[level];
      for (let pz=Math.floor((z-radius)/size);pz<=Math.floor((z+radius)/size);pz++) for (let px=Math.floor((x-radius)/size);px<=Math.floor((x+radius)/size);px++) {
        const gap=Math.hypot(Math.max(px*size-x,0,x-(px+1)*size),Math.max(pz*size-z,0,z-(pz+1)*size)),key=`${level}:${px},${pz}`;
        if (gap>radius || this.patches.has(key) || this.pending.has(key) || (this.failed.get(key) ?? 0)>2) continue;
        const along=((px+.5)*size-x)*ax+((pz+.5)*size-z)*az;
        wanted.push({key,level,px,pz,order:gap+(level?-400:0)-Math.max(-ahead,Math.min(ahead,along))*.6});
      }
    });
    wanted.sort((a,b)=>a.order-b.order);
    while (wanted.length && this.pending.size<4) {
      const next=wanted.shift();
      this.pending.add(next.key);
      this.world.distance.postMessage({type:'horizon',key:next.key,level:next.level,px:next.px,pz:next.pz,origin:this.world.origin,epoch:this.world.epoch});
    }
    for (const [key,p] of this.patches) {
      const size=PATCH[p.level],gap=Math.hypot(Math.max(p.px*size-x,0,x-(p.px+1)*size),Math.max(p.pz*size-z,0,z-(p.pz+1)*size));
      if (gap>RINGS[p.level]+size) this.drop(key);
    }
    if (this.queue.length) this.install(this.queue.shift());
    const ox=Math.floor(x/TILE)-CELLS/2,oz=Math.floor(z/TILE)-CELLS/2;
    if (this.dirty || ox!==this.origin[0] || oz!==this.origin[1]) this.paintCover(ox,oz);
  }
  paintCover(ox,oz) {
    this.dirty=false;
    this.origin=[ox,oz];
    this.cover.fill(0);
    const mark=(c,r,k)=>{if (c>=0 && r>=0 && c<CELLS && r<CELLS) this.cover[(r*CELLS+c)*4+k]=255;};
    for (const t of this.world.tiles.values()) mark(t.tx-ox,t.tz-oz,0);
    for (const p of this.patches.values()) if (p.level===0) for (let j=0;j<4;j++) for (let i=0;i<4;i++) mark(p.px*4+i-ox,p.pz*4+j-oz,1);
    this.coverTexture.needsUpdate=true;
    for (const p of this.patches.values()) for (const part of p.parts) {
      const open=part.ranges.filter(r=>!this.world.tiles.has(r.key)),shown=open.map(r=>r.key).join(' ');
      if (shown===part.shown) continue;
      part.shown=shown;
      part.mesh.visible=open.length>0;
      const index=part.mesh.geometry.index;
      let at=0;
      for (const r of open) for (let k=0;k<r.count;k++) index.array[at++]=r.start+k;
      part.mesh.geometry.setDrawRange(0,at);
      index.needsUpdate=true;
    }
    this.uniforms.coverOrigin.value.set(ox*TILE,oz*TILE);
  }
  install(data) {
    if (data.epoch!==this.world.epoch) return;
    this.pending.delete(data.key);
    if (data.error) {this.lastError=data.error;this.failed.set(data.key,(this.failed.get(data.key) ?? 0)+1);return;}
    const {level,terrain,ribbons,water,blocks,cover,bounds,trees}=data.patch,group=new THREE.Group(),shared=this.shared[level];
    group.matrixAutoUpdate=false;
    const add=(part,material,attributes={})=>{
      if (!part.index.length) return null;
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(part.position,3));
      for (const [name,[array,size]] of Object.entries(attributes)) g.setAttribute(name,new THREE.BufferAttribute(array,size,array instanceof Uint8Array));
      g.setIndex(new THREE.BufferAttribute(part.index,1));
      g.computeVertexNormals();
      const mesh=new THREE.Mesh(g,material);
      mesh.matrixAutoUpdate=false;
      group.add(mesh);
      return mesh;
    };
    const texture=coverTexture(cover.data,cover.size);
    const own=this.terrain(level,texture,bounds);
    const ground=add(terrain,own);
    if (ground) ground.renderOrder=4+level;
    add(ribbons,shared.ribbon,{shade:[ribbons.shade,1]});
    add(water,shared.water,{aTone:[water.tone,4]});
    // Buildings share one mesh per 512 m; its index leaves out tiles that are finished.
    const groups=new Map();
    for (const b of blocks) {
      const k=`${Math.floor(b.tx/2)},${Math.floor(b.tz/2)}`;
      if (!groups.has(k)) groups.set(k,[]);
      groups.get(k).push(b);
    }
    const parts=[...groups.values()].map(list=>{
      const total=list.reduce((n,b)=>n+b.position.length/3,0),position=new Float32Array(total*3),normal=new Int8Array(total*4),color=new Uint8Array(total*4),ranges=[];
      let at=0;
      for (const b of list) {
        const n=b.position.length/3;
        position.set(b.position,at*3);normal.set(b.normal,at*4);color.set(b.color,at*4);
        ranges.push({key:`${b.tx},${b.tz}`,start:at,count:n});
        at+=n;
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(position,3));
      g.setAttribute('normal',new THREE.BufferAttribute(normal,4,true));
      g.setAttribute('color',new THREE.BufferAttribute(color,4,true));
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(total),1));
      const mesh=new THREE.Mesh(g,shared.block);
      mesh.matrixAutoUpdate=false;
      group.add(mesh);
      return {mesh,ranges,shown:null};
    });
    const [px,pz]=data.key.split(':')[1].split(',').map(Number);
    this.patches.set(data.key,{key:data.key,level,px,pz,group,texture,own,bounds,parts,ground:{position:terrain.position,side:[73,65][level]}});
    if (trees?.length) this.trees?.addTile(data.key,trees);
    this.root.add(group);
    this.dirty=true;
  }
  drop(key) {
    const p=this.patches.get(key);
    if (!p) return;
    this.patches.delete(key);
    this.root.remove(p.group);
    p.group.traverse(o=>o.geometry?.dispose());
    p.own.dispose();
    p.texture.dispose();
    this.trees?.removeTile(key);
    this.dirty=true;
  }
}
