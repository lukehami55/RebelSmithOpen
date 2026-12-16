// Things left on surfaces: tyre marks (one ring-buffer ribbon mesh) and decals (instanced).
// Old entries fade out as new ones arrive.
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
  function clear() {
    tracks.clear();head=order=0;info.fill(0);dirty0=0;dirty1=SEGMENTS-1;update();
  }
  return {add,update,clear,lift:key=>{const t=tracks.get(key);if (t) t.on=false;},dispose() {scene.remove(mesh);g.dispose();material.dispose();}};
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
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
function noise(x,y) {
  const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,s=t=>t*t*(3-2*t),u=s(f),v=s(g);
  return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;
}
const fbm=(x,y)=>noise(x,y)*.55+noise(x*2.1+7,y*2.1)*.3+noise(x*4.3,y*4.3+3)*.15;
// Straight cracks from the middle of a pane, and rings between them.
function web(u,v) {
  const r=Math.hypot(u,v),a=Math.atan2(v,u)/6.2832*13,k=Math.round(a+Math.sin(r*6)*.12),d=Math.abs(a+Math.sin(r*6)*.12-k)*r;
  const line=Math.max(0,1-d*26)*Math.max(0,1-r*(.75+hash(k,1)*.6)),ring=Math.max(0,1-Math.abs(((r*5+hash(k,2))%1)-.5)*26)*Math.max(0,.8-r)*(hash(k,Math.floor(r*5))>.45?1:0);
  return Math.min(1,line+ring*.7);
}

export function createDecals(scene,{detail=1}={}) {
  const kinds={
    hole:[140,splat(48,(u,v)=>{const r=Math.hypot(u,v)*(1+wob(u,v));const core=Math.max(0,1-r*3.6),rim=Math.max(0,1-Math.abs(r-.42)*3.4);return core>0?[.02,.02,.02,Math.min(1,core*4)]:[.62,.6,.56,rim*.62];})],
    metal:[80,splat(48,(u,v)=>{const r=Math.hypot(u,v)*(1+wob(u,v)*.4);return r<.3?[.008,.008,.009,Math.min(1,(.32-r)*20)]:[.6,.6,.62,Math.max(0,1-Math.abs(r-.42)*7)*.85];})],
    glass:[70,splat(128,(u,v)=>{const r=Math.hypot(u,v)*(1+wob(u,v));const w=web(u,v);return r<.13?[.005,.006,.007,1]:[.86,.9,.92,Math.max(w*.9,Math.max(0,.36-r)*1.2)];})],
    broken:[60,splat(128,(u,v)=>{ // a pane gone, teeth left in the frame
      const a=Math.atan2(v,u),b=Math.max(Math.abs(u),Math.abs(v)),t=.62+.26*Math.abs(((a*2.7+hash(Math.floor(a*2.7),3))%1+1)%1-.5)*2*hash(Math.floor(a*2.7),7);
      return b<t?[.006,.007,.008,.97]:b<.94?[.5,.56,.58,.16]:[0,0,0,0];})],
    chip:[70,splat(128,(u,v)=>{const r=Math.hypot(u,v)*(1+wob(u,v)*.6)+(fbm(u*4+9,v*4)-.5)*.75,n=fbm(u*9,v*9+4),edge=Math.max(0,1-Math.abs(r-.72)*9),s=.36+.34*n-.2*edge;return [s*1.05,s*.96,s*.88,r<.8?Math.min(1,(.8-r)*8)*.96:0];})],
    scorch:[34,splat(160,(u,v)=>{const r=Math.hypot(u,v)*(1+wob(u,v)*1.3),n=fbm(u*6+3,v*6),ray=Math.pow(Math.max(0,Math.sin(Math.atan2(v,u)*17+n*5)),3)*.2,a=Math.pow(Math.max(0,1-r+ray*(1-r)+(n-.5)*.5),1.5);return [.02+.07*n*Math.max(0,.6-r),.019+.062*n*Math.max(0,.6-r),.018+.054*n*Math.max(0,.6-r),Math.min(.74,a*(.75+.6*n))*Math.min(1,Math.max(0,(1-Math.hypot(u,v))*5))];})],
    soot:[46,splat(160,(u,v)=>{ // smoke licking up a wall; +v is up
      const w=.42+.3*(v+1)*.5+(fbm(u*3,v*2.2+5)-.5)*.5,a=Math.max(0,1-Math.abs(u)/w)*Math.min(1,(v+1.02)*2.4)*Math.pow(Math.max(0,1-(v+1)*.5),.7),n=fbm(u*5,v*3.1);return [.016,.015,.014,Math.min(.88,a*(.5+n)*1.15)*Math.min(1,(1-Math.abs(u))*4)];})],
  };
  const z=new THREE.Vector3(0,0,1),n=new THREE.Vector3(),q=new THREE.Quaternion(),roll=new THREE.Quaternion(),m=new THREE.Matrix4(),p=new THREE.Vector3(),s=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);
  const sets={};
  for (const [kind,[count,map]] of Object.entries(kinds)) {
    const cap=Math.max(16,Math.round(count*detail)),g=new THREE.PlaneGeometry(1,1),aFade=new THREE.InstancedBufferAttribute(new Float32Array(cap),1);
    g.setAttribute('aOrder',aFade);
    const material=new THREE.MeshLambertMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),uHead={value:0};
    material.onBeforeCompile=sh=>{
      sh.uniforms.uHead=uHead;
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aOrder;uniform float uHead;varying float vKeep;')
        .replace('#include <begin_vertex>',`#include <begin_vertex>\nvKeep=1.-smoothstep(${(cap*.7).toFixed(1)},${(cap-1).toFixed(1)},uHead-aOrder);`);
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vKeep;').replace('#include <alphamap_fragment>','diffuseColor.a*=vKeep;');
    };
    material.customProgramCacheKey=()=>'game-decal-'+cap;
    const mesh=new THREE.InstancedMesh(g,material,cap);
    Object.assign(mesh,{count:0,visible:false,frustumCulled:false,renderOrder:3,receiveShadow:true,name:'decals-'+kind});
    scene.add(mesh);
    sets[kind]={mesh,cap,aFade,uHead,n:0,at:new Float32Array(cap*3)};
  }
  return {
    /** upright: keep the picture's up along the wall instead of spinning it. */
    add(kind,x,y,zz,nx,ny,nz,size,spin=0,{upright=false,tall=1,lift=.02}={}) {
      const set=sets[kind] ?? sets.hole,i=set.n%set.cap;
      n.set(nx,ny,nz).normalize();
      if (upright && Math.abs(n.y)<.9) {
        X.crossVectors(Y,n).normalize();s.crossVectors(n,X);
        m.makeBasis(X,s,n);q.setFromRotationMatrix(m);
      } else q.setFromUnitVectors(z,n).multiply(roll.setFromAxisAngle(z,spin));
      m.compose(p.set(x,y,zz).addScaledVector(n,lift),q,s.set(size,size*tall,size));
      set.mesh.setMatrixAt(i,m);
      set.at.set([x,y,zz],i*3);
      set.n++;
      set.aFade.array[i]=set.n;set.uHead.value=set.n;
      set.mesh.count=Math.min(set.n,set.cap);set.mesh.visible=true;
      set.mesh.instanceMatrix.needsUpdate=true;set.aFade.needsUpdate=true;
    },
    /** Remove marks whose surface is gone. */
    clear(test) {
      for (const set of Object.values(sets)) {
        let any=false;
        for (let i=0;i<set.mesh.count;i++) if (test(set.at[i*3],set.at[i*3+1],set.at[i*3+2])) {m.makeScale(0,0,0);set.mesh.setMatrixAt(i,m);set.at[i*3+1]=-1e6;any=true;}
        if (any) set.mesh.instanceMatrix.needsUpdate=true;
      }
    },
    dispose() {for (const s of Object.values(sets)) {scene.remove(s.mesh);s.mesh.dispose();s.mesh.geometry.dispose();s.mesh.material.map.dispose();s.mesh.material.dispose();}},
  };
}
