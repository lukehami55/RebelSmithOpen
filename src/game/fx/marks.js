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

// A pane gone but for the teeth still held by its frame: long and short, none like the next. The picture is the whole pane.
function teeth(seed) {
  const side=k=>{const at=[0],deep=[];while (at.at(-1)<1) at.push(at.at(-1)+.035+.14*hash(at.length,seed*7+k));for (let i=0;i<at.length;i++) deep.push(i%2?.012+.05*hash(i,seed+k*5):.035+.27*hash(i,seed*3+k)**2);
    return t=>{let i=0;while (i<at.length-2 && at[i+1]<t) i++;const f=(t-at[i])/(at[i+1]-at[i]);return deep[i]+(deep[i+1]-deep[i])*f;};};
  const l=side(1),r=side(2),b=side(3),t=side(4);
  return (u,v)=>{
    const x=(u+1)/2,y=(v+1)/2,d=Math.min(x-l(y),1-x-r(y),y-b(x)*.8,1-y-t(x));
    return d>.008?[.012,.013,.015,.96]:d>-.01?[.55,.62,.64,.4]:[.5,.56,.58,0];
  };
}

export function createDecals(scene,{detail=1}={}) {
  const kinds={
    hole:[140,splat(48,(u,v)=>{const r=Math.hypot(u,v)*(1+wob(u,v));const core=Math.max(0,1-r*3.6),rim=Math.max(0,1-Math.abs(r-.42)*3.4);return core>0?[.02,.02,.02,Math.min(1,core*4)]:[.62,.6,.56,rim*.62];})],
    metal:[80,splat(48,(u,v)=>{const r=Math.hypot(u,v)*(1+wob(u,v)*.4);return r<.3?[.008,.008,.009,Math.min(1,(.32-r)*20)]:[.6,.6,.62,Math.max(0,1-Math.abs(r-.42)*7)*.85];})],
    glass:[70,splat(128,(u,v)=>{const r=Math.hypot(u,v)*(1+wob(u,v));const w=web(u,v);return r<.13?[.005,.006,.007,1]:[.86,.9,.92,Math.max(w*.9,Math.max(0,.36-r)*1.2)];})],
    broken:[90,splat(128,teeth(1))],broken2:[90,splat(128,teeth(2))],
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
        m.makeBasis(X,s,n);q.setFromRotationMatrix(m).multiply(roll.setFromAxisAngle(z,spin));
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

const WOUND_VERTEX=/* glsl */`
{vec3 ax=instanceMatrix[0].xyz,ay=instanceMatrix[1].xyz,az=instanceMatrix[2].xyz,to=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz-cameraPosition;
vWide=length(ax)*.5;ax=normalize(ax);ay=normalize(ay);az=normalize(az);
vP=position.xy*2.;vWound=vec3(aWound.xy,aWound.w*(1.-smoothstep(uCap*.7,uCap-1.,uHead-aWound.z)));vEye=vec3(dot(to,ax),dot(to,ay),dot(to,az));
vTx=mat3(viewMatrix)*ax;vTy=mat3(viewMatrix)*ay;vTz=mat3(viewMatrix)*az;}
#include <project_vertex>
{vec4 nearer=projectionMatrix*vec4(mvPosition.xyz*max(.6,1.-.3/max(length(mvPosition.xyz),.5)),1.);if (nearer.w>0.) gl_Position.z=nearer.z/nearer.w*gl_Position.w;}`;
const WOUND_COMMON=/* glsl */`#include <common>
uniform sampler2D uNoise;varying vec2 vP;varying vec3 vWound,vEye,vTx,vTy,vTz;varying float vWide;vec3 woundN;
vec2 woundHash(vec2 p) {p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
// The slabs asphalt breaks into: {how near its edge, its own number, how far its middle lies from the blow}.
vec3 woundSlab(vec2 p,float g,float seed) {
  vec2 q=p*g+seed*7.3,i=floor(q),f=q-i,at=vec2(0.);float a=9.,b=9.;
  for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++) {vec2 o=vec2(float(x),float(y)),c=o+.15+.7*woundHash(i+o);float d=length(c-f);if (d<a) {b=a;a=d;at=i+c;} else if (d<b) b=d;}
  return vec3(b-a,woundHash(floor(at)+3.7).x,length((at-seed*7.3)/g));
}`;
const WOUND_COLOUR=/* glsl */`#include <color_fragment>
{
  vec2 p=vP;float r=length(p),kind=vWound.x,seed=vWound.y;
  if (r>1.) discard;
  woundN=vec3(0.,0.,1.);
  // Read by a level worked out here: the sheet jumps between the slabs, where the card's own guess would leave a hatching.
  vec2 step1=fwidth(p);float level=log2(max(max(step1.x,step1.y)*256.,1e-4));
  vec4 n1=texture2D(uNoise,p*.31+seed),n2=texture2D(uNoise,p*1.15*max(1.,vWide*.4)+seed*1.7),n3=texture2D(uNoise,p*3.7*max(1.,vWide*.4)-seed);
  float out1=smoothstep(1.,.86,r);
  vec3 tint=diffuseColor.rgb;
  if (kind>1.5) { // dust that came down: thickest near the blow, in drifts
    float a=pow(1.-r,1.15)*(.12+1.15*smoothstep(.3,.72,n1.r*.62+n2.g*.42))*(.75+.5*n3.g);
    if (kind>2.5) a=pow(1.-r,.8)*(.2+.9*smoothstep(.34,.7,n1.r*.6+n2.g*.44))*smoothstep(.34,.56,r+(n1.r-.5)*.3)*(.75+.5*n3.g); // on a wall: round the hole, not over it
    diffuseColor=vec4(tint*(.72+.4*n3.g),min(.44,a*.75)*out1);
  } else if (kind>.5) { // earth thrown out of a bowl, clods lying round it
    float w=r+(n1.r-.5)*.34+(n2.g-.5)*.1,ray=texture2D(uNoise,vec2(atan(p.y,p.x)*.9,seed)).b;
    float bowl=smoothstep(.36,.05,w),lip=smoothstep(.62,.42,w)*(1.-bowl);
    vec2 away=p/max(r,.02);
    float slope=(w<.4?1.6*smoothstep(.02,.24,w):-.75*smoothstep(.66,.46,w));
    vec2 lump=vec2(texture2D(uNoise,(p+vec2(.03,0.))*1.9+seed*1.7).g,texture2D(uNoise,(p+vec2(0.,.03))*1.9+seed*1.7).g)-texture2D(uNoise,p*1.9+seed*1.7).g;
    woundN=normalize(vec3(-away*slope*-1.-lump*7.,1.));
    float thrown=smoothstep(.0,.22,n3.g*.75+n2.r*.55+ray*.3-.52-r*.62);
    diffuseColor=vec4(tint*(.42+.75*n2.g+.35*(n3.g-.5))*(1.-.5*bowl),max(smoothstep(.6,.48,w),thrown*.92)*out1);
  } else { // paving: slabs broken out down to the bed, cracked ones about it, soot over all
    float g=2.1*max(1.,vWide),deep=.13/vWide;
    vec2 bend=(vec2(n2.g,n3.g)-.5)*.07;
    vec3 c=woundSlab(p+bend,g,seed);
    float rim=.27+.2*c.y+(n1.r-.5)*.22;
    float soot=pow(1.-r,1.5)*(.35+.9*n1.g)*.72;
    if (c.z<rim) {
      vec2 into=vEye.xy/max(.12,-vEye.z)*deep,q=p+into*(1.+.5*(1.-r/rim));
      vec3 e=woundSlab(q+bend,g,seed);
      float rim2=.27+.2*e.y+(n1.r-.5)*.22,fine=max(1.,vWide*.4),n=textureLod(uNoise,q*4.1*fine+seed,level+log2(4.1*fine)).g,stone=textureLod(uNoise,q*9.*fine,level+log2(9.*fine)).g;
      if (e.z<rim2) { // the bed: broken stone and earth, darker toward the middle
        float l4=level+2.04,at0=textureLod(uNoise,q*4.1+seed,l4).g;
        vec2 lump=vec2(textureLod(uNoise,(q+vec2(.02,0.))*4.1+seed,l4).g,textureLod(uNoise,(q+vec2(0.,.02))*4.1+seed,l4).g)-at0;
        woundN=normalize(vec3(p/max(r,.03)*-.5*smoothstep(0.,rim,r)-lump*9.,1.));
        vec3 bed=mix(vec3(.105,.085,.065),vec3(.25,.225,.19),smoothstep(.42,.66,stone))*(.45+1.*n);
        float side=smoothstep(rim2,rim2-.13,e.z);
        diffuseColor=vec4(bed*(.42+.58*side)*(1.-.5*soot),1.);
      } else diffuseColor=vec4(mix(vec3(.035),vec3(.1),step(.5,fract(e.y*7.)))*(.7+.6*stone),1.); // the broken edge of what still lies
    } else {
      float near=smoothstep(.95,.35,c.z),line=1.-smoothstep(.015+.05*near*near,.03+.1*near*near,c.x);
      line*=near*smoothstep(.1,.35,n1.b*near+.2*c.y);
      float loose=smoothstep(rim+.17,rim+.04,c.z);
      woundN=normalize(vec3((woundHash(vec2(c.y,seed))-.5)*1.1*loose,1.));
      float slabA=loose*.82;
      vec3 slab=vec3(.115,.113,.11)*(.72+.55*n3.g+.3*(c.y-.5));
      float a=1.-(1.-slabA)*(1.-soot);
      vec4 lying=vec4(mix(mix(vec3(.022,.02,.018),slab,slabA/max(a,.001)*(1.-.45*soot)),vec3(.008),line),max(a,line*.94)*out1);
      // Crumbs of it all round, thick by the hole and few further out, each with the little shade it throws.
      for (int k=0;k<2;k++) {
        float cells=vWide*(k==0?4.5:11.);
        vec2 at=p*cells+seed*(3.1+float(k)*5.),i=floor(at),h=woundHash(i+float(k)*17.),h2=woundHash(i+31.7),f=at-i-.5-(h-.5)*.45;
        float is=step(h2.x,(k==0?.8:1.3)*pow(1.-r,1.2)),turn=h2.y*6.283;
        vec2 t=vec2(f.x*cos(turn)-f.y*sin(turn),f.x*sin(turn)+f.y*cos(turn)),b=abs(t)*vec2(1.,1.35+h.x);
        float size=.1+.26*h.y*h.y,d=max(max(b.x,b.y),(b.x+b.y)*.74)-size,soft=max(max(step1.x,step1.y)*cells,.02);
        float body=(1.-smoothstep(-soft,soft,d))*is,shade=(1.-smoothstep(0.,size*.9,d))*is*.5;
        lying=mix(lying,vec4(vec3(.01),max(lying.a,shade)),shade);
        lying=mix(lying,vec4(mix(vec3(.05),vec3(.2,.19,.175),h.x*h.x)*(.75+.5*n3.g)*(1.+.5*step(0.,t.x+t.y)),1.),body);
        if (body>.5) woundN=normalize(vec3((h2-.5)*1.1,1.));
      }
      diffuseColor=lying;
    }
  }
  diffuseColor.a*=vWound.z;
  if (diffuseColor.a<.004) discard;
}`;
/**
 * What a blast leaves in the ground: broken paving with a shallow hole, a bowl of thrown earth, dust that settled,
 * and the powder of a wall round the hole in it. One
 * instanced draw; the pictures are worked out in the shader, each from its own number, so no two are alike.
 */
export const PAVED=0,EARTH=1,DUSTED=2,POWDERED=3;
export function createWounds(scene,noise,{detail=1}={}) {
  const cap=Math.max(16,Math.round(44*detail)),g=new THREE.PlaneGeometry(1,1),aWound=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4),uHead={value:0},uCap={value:cap};
  g.setAttribute('aWound',aWound);
  const material=new THREE.MeshLambertMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uHead,uCap,uNoise:noise});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aWound;uniform float uHead,uCap;varying vec2 vP;varying vec3 vWound,vEye,vTx,vTy,vTz;varying float vWide;').replace('#include <project_vertex>',WOUND_VERTEX);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',WOUND_COMMON).replace('#include <color_fragment>',WOUND_COLOUR)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(vTx*woundN.x+vTy*woundN.y+vTz*woundN.z);');
  };
  material.customProgramCacheKey=()=>'game-wound';
  const mesh=new THREE.InstancedMesh(g,material,cap);
  mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);
  Object.assign(mesh,{count:0,visible:false,frustumCulled:false,renderOrder:3,receiveShadow:true,name:'wounds'});
  scene.add(mesh);
  const z=new THREE.Vector3(0,0,1),v=new THREE.Vector3(),q=new THREE.Quaternion(),roll=new THREE.Quaternion(),m=new THREE.Matrix4(),p=new THREE.Vector3(),s=new THREE.Vector3(),tint=new THREE.Color();
  const places=new Float32Array(cap*3);
  let n=0;
  return {
    /** kind, ground point and normal, radius in metres, colour of what lies there, k: how plain it is. */
    add(kind,x,y,zz,nx,ny,nz,radius,[r,gr,b]=[1,1,1],k=1,seed=(x*.137+zz*.219)%1+1) {
      const i=n++%cap;
      q.setFromUnitVectors(z,v.set(nx,ny,nz).normalize()).multiply(roll.setFromAxisAngle(z,seed*6.283));
      mesh.setMatrixAt(i,m.compose(p.set(x,y,zz).addScaledVector(v,.025),q,s.setScalar(radius*2)));
      mesh.setColorAt(i,tint.setRGB(r,gr,b));
      aWound.array.set([kind,seed,n,k],i*4);uHead.value=n;places.set([x,y,zz],i*3);
      mesh.count=Math.min(n,cap);mesh.visible=true;
      mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=aWound.needsUpdate=true;
    },
    get shown() {let k=0;for (let i=0;i<mesh.count;i++) if (aWound.array[i*4+3]) k++;return k;},
    /** Take the powder off walls that are gone. */
    bare(test) {
      for (let i=0;i<mesh.count;i++) if (aWound.array[i*4]===POWDERED && aWound.array[i*4+3] && test(places[i*3],places[i*3+1],places[i*3+2])) {aWound.array[i*4+3]=0;aWound.needsUpdate=true;}
    },
    clear() {n=0;mesh.count=0;mesh.visible=false;uHead.value=0;},
    dispose() {scene.remove(mesh);mesh.dispose();g.dispose();material.dispose();},
  };
}
