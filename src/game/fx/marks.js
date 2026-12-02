// Things left on surfaces: tyre marks (one ring-buffer ribbon mesh), impact marks and scorches
// (instanced decals), and physical debris chunks. Old entries fade out as new ones arrive.
import * as THREE from 'three';

const SEGMENTS=900;
export function createSkids(scene) {
  const pos=new Float32Array(SEGMENTS*4*3),info=new Float32Array(SEGMENTS*4*3); // strength, order, across
  const index=new Uint16Array(SEGMENTS*6);
  for (let i=0;i<SEGMENTS;i++) index.set([0,2,1,1,2,3].map(k=>i*4+k),i*6);
  const g=new THREE.BufferGeometry(),aPos=new THREE.BufferAttribute(pos,3),aInfo=new THREE.BufferAttribute(info,3);
  aPos.setUsage(THREE.DynamicDrawUsage);aInfo.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position',aPos);g.setAttribute('aInfo',aInfo);g.setIndex(new THREE.BufferAttribute(index,1));
  const uHead={value:0};
  const material=new THREE.MeshBasicMaterial({color:0x0a0a0b,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,side:THREE.DoubleSide});
  material.onBeforeCompile=s=>{
    s.uniforms.uHead=uHead;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aInfo;uniform float uHead;varying vec2 vMark;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>\n float old=uHead-aInfo.y;vMark=vec2(aInfo.x*(1.-smoothstep(${(SEGMENTS*.55).toFixed(1)},${(SEGMENTS-4).toFixed(1)},old)),aInfo.z);`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vMark;')
      .replace('#include <alphamap_fragment>',`float lane=smoothstep(1.,.72,abs(vMark.y))*(.72+.28*step(.25,abs(fract(vMark.y*2.2)-.5)));diffuseColor.a*=vMark.x*lane;if(diffuseColor.a<.004)discard;`);
  };
  material.customProgramCacheKey=()=>'game-skid';
  const mesh=new THREE.Mesh(g,material);
  mesh.frustumCulled=false;mesh.renderOrder=2;mesh.name='skids';
  scene.add(mesh);
  let head=0,order=0;
  const tracks=new Map();
  let dirty0=SEGMENTS,dirty1=-1;
  /** Extend a wheel's mark. key identifies the wheel; strength 0 lifts the pen. */
  function add(key,x,y,z,nx,ny,nz,dx,dz,width,strength) {
    let t=tracks.get(key);
    if (!t) tracks.set(key,t={on:false,x:0,y:0,z:0,s:0,l:[0,0,0],r:[0,0,0]});
    if (strength<.06) {t.on=false;return;}
    const l=Math.hypot(dx,dz) || 1,sx=dz/l*width/2,sz=-dx/l*width/2,lift=.016;
    const left=[x+sx,y+lift-(nx*sx+nz*sz)/Math.max(.3,ny),z+sz],right=[x-sx,y+lift+(nx*sx+nz*sz)/Math.max(.3,ny),z-sz];
    if (!t.on) {t.on=true;t.x=x;t.y=y;t.z=z;t.s=0;t.l=left;t.r=right;return;}
    const d=Math.hypot(x-t.x,z-t.z);
    if (d<.22) return;
    if (d<3) {
      const i=head,o=i*12;
      head=(head+1)%SEGMENTS;order++;
      pos.set(t.l,o);pos.set(t.r,o+3);pos.set(left,o+6);pos.set(right,o+9);
      const a=t.s,b=Math.min(1,strength)*.62;
      info.set([a,order,-1,a,order,1,b,order,-1,b,order,1],o);
      t.s=b;
      dirty0=Math.min(dirty0,i);dirty1=Math.max(dirty1,i);
    } else t.s=0;
    t.x=x;t.y=y;t.z=z;t.l=left;t.r=right;
  }
  function update() {
    uHead.value=order;
    if (dirty1<0) return;
    for (const a of [aPos,aInfo]) {a.clearUpdateRanges();a.addUpdateRange(dirty0*12,(dirty1-dirty0+1)*12);a.needsUpdate=true;}
    dirty0=SEGMENTS;dirty1=-1;
  }
  return {add,update,lift:key=>{const t=tracks.get(key);if (t) t.on=false;},dispose() {scene.remove(mesh);g.dispose();material.dispose();}};
}

function splat(n,fn) {
  const data=new Uint8Array(n*n*4);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,[r,g,b,a]=fn(u,v);
    data.set([r,g,b,a].map(q=>Math.round(Math.max(0,Math.min(1,q))*255)),(y*n+x)*4);
  }
  const t=new THREE.DataTexture(data,n,n);
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;
  return t;
}
const wob=(u,v)=>{const a=Math.atan2(v,u);return Math.sin(a*5+1)*.07+Math.sin(a*11)*.05+Math.sin(a*23+2)*.04;};

export function createDecals(scene) {
  const kinds={
    hole:[96,splat(48,(u,v)=>{const r=Math.hypot(u,v)*(1+wob(u,v));const core=Math.max(0,1-r*3.6),rim=Math.max(0,1-Math.abs(r-.42)*3.4);return core>0?[.02,.02,.02,Math.min(1,core*4)]:[.62,.6,.56,rim*.62];})],
    scorch:[28,splat(96,(u,v)=>{const r=Math.hypot(u,v)*(1+wob(u,v)*1.6);return [.015,.013,.012,Math.pow(Math.max(0,1-r),.8)*.86];})],
  };
  const z=new THREE.Vector3(0,0,1),n=new THREE.Vector3(),q=new THREE.Quaternion(),roll=new THREE.Quaternion(),m=new THREE.Matrix4(),p=new THREE.Vector3(),s=new THREE.Vector3();
  const sets={};
  for (const [kind,[cap,map]] of Object.entries(kinds)) {
    const g=new THREE.PlaneGeometry(1,1),aFade=new THREE.InstancedBufferAttribute(new Float32Array(cap),1);
    g.setAttribute('aOrder',aFade);
    const material=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),uHead={value:0};
    material.onBeforeCompile=sh=>{
      sh.uniforms.uHead=uHead;
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aOrder;uniform float uHead;varying float vKeep;')
        .replace('#include <begin_vertex>',`#include <begin_vertex>\nvKeep=1.-smoothstep(${(cap*.7).toFixed(1)},${(cap-1).toFixed(1)},uHead-aOrder);`);
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vKeep;').replace('#include <alphamap_fragment>','diffuseColor.a*=vKeep;');
    };
    material.customProgramCacheKey=()=>'game-decal-'+kind;
    const mesh=new THREE.InstancedMesh(g,material,cap);
    mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=3;mesh.name='decals-'+kind;
    scene.add(mesh);
    sets[kind]={mesh,cap,aFade,uHead,n:0};
  }
  return {
    add(kind,x,y,zz,nx,ny,nz,size,spin=0) {
      const set=sets[kind],i=set.n%set.cap;
      n.set(nx,ny,nz).normalize();
      q.setFromUnitVectors(z,n).multiply(roll.setFromAxisAngle(z,spin));
      m.compose(p.set(x,y,zz).addScaledVector(n,.02),q,s.setScalar(size));
      set.mesh.setMatrixAt(i,m);
      set.n++;
      set.aFade.array[i]=set.n;set.uHead.value=set.n;
      set.mesh.count=Math.min(set.n,set.cap);
      set.mesh.instanceMatrix.needsUpdate=true;set.aFade.needsUpdate=true;
    },
    dispose() {for (const s of Object.values(sets)) {scene.remove(s.mesh);s.mesh.geometry.dispose();s.mesh.material.map.dispose();s.mesh.material.dispose();}},
  };
}

export function createDebris(scene,groundAt,{capacity=220}={}) {
  const g=new THREE.BoxGeometry(1,1,1),material=new THREE.MeshStandardMaterial({roughness:.85});
  const mesh=new THREE.InstancedMesh(g,material,capacity);
  mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3);
  mesh.frustumCulled=false;mesh.castShadow=true;mesh.count=0;mesh.name='debris';
  scene.add(mesh);
  const parts=Array.from({length:capacity},()=>({on:false,p:new THREE.Vector3(),v:new THREE.Vector3(),q:new THREE.Quaternion(),w:new THREE.Vector3(),s:new THREE.Vector3(),age:0,life:0,rest:false}));
  let head=0;
  const m=new THREE.Matrix4(),dq=new THREE.Quaternion(),axis=new THREE.Vector3(),sc=new THREE.Vector3(),color=new THREE.Color();
  return {
    add(x,y,z,vx,vy,vz,size,[r,g2,b],life=5,random=Math.random) {
      const i=head,d=parts[i];
      head=(head+1)%capacity;
      d.on=true;d.rest=false;d.age=0;d.life=life*(.7+random()*.6);
      d.p.set(x,y,z);d.v.set(vx,vy,vz);d.w.set(random()*14-7,random()*14-7,random()*14-7);d.s.set(size*(.5+random()),size*(.15+random()*.5),size*(.4+random()*.8));
      d.q.set(random()-.5,random()-.5,random()-.5,random()).normalize();
      mesh.setColorAt(i,color.setRGB(r,g2,b));
      mesh.instanceColor.needsUpdate=true;
    },
    update(dt) {
      let any=false;
      for (let i=0;i<capacity;i++) {
        const d=parts[i];
        if (!d.on) continue;
        any=true;
        d.age+=dt;
        if (d.age>d.life) {d.on=false;sc.set(0,0,0);m.compose(d.p,d.q,sc);mesh.setMatrixAt(i,m);continue;}
        if (!d.rest) {
          d.v.y-=9.81*dt;d.p.addScaledVector(d.v,dt);
          const a=d.w.length()*dt;
          if (a>1e-5) d.q.premultiply(dq.setFromAxisAngle(axis.copy(d.w).normalize(),a));
          const gr=groundAt(d.p.x,d.p.z,d.p.y+1),y=(gr?gr.y:d.p.y-1)+d.s.y*.5;
          if (d.p.y<y) {
            d.p.y=y;
            d.v.y=Math.abs(d.v.y)*.32;d.v.x*=.62;d.v.z*=.62;d.w.multiplyScalar(.55);
            if (d.v.length()<.5) d.rest=true;
          }
        }
        // Sink and shrink at the end instead of vanishing.
        const k=Math.min(1,(d.life-d.age)/.8);
        sc.copy(d.s).multiplyScalar(k);
        m.compose(d.p,d.q,sc);mesh.setMatrixAt(i,m);
      }
      mesh.count=any?capacity:0;
      if (any) mesh.instanceMatrix.needsUpdate=true;
    },
    dispose() {scene.remove(mesh);g.dispose();material.dispose();mesh.dispose();},
  };
}
