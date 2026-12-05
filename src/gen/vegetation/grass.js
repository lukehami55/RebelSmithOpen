// Camera-following grass. Blades have fixed world positions: two patch lattices
// tile the ground and every blade shrinks smoothly to nothing by its own distance,
// so neither the edge nor a moving camera ever makes one pop.
import * as THREE from 'three';
import {rng} from '../../core/rng.js';
import {SEASON_GLSL,seasonUniforms} from '../../render/season-shade.js';

// Must match COVER in plan-planting.js. Ground classes of the ground kit map onto the same codes.
const CLASS={lawn:1,rough:2,woodland:3,'woodland floor':3,gravel:4,sand:4,crop:5,dry:6,soil:0,none:0};
const FIELD=128, FINE=2, ROWS=16;     // metres across, cover texels per metre, frames to read the field anew
export const RINGS={
  high:[{patch:3,radius:17,blades:5200,segments:1,width:.62},{patch:6,radius:52,blades:3000,segments:1,width:1.5}],
  balanced:[{patch:3,radius:13,blades:3600,segments:1,width:.74},{patch:6,radius:40,blades:1800,segments:1,width:1.9}],
  low:[{patch:3,radius:9,blades:2200,segments:1,width:.95},{patch:6,radius:28,blades:1100,segments:1,width:2.4}],
};
const mod=(a,n)=>((a%n)+n)%n;

const vertexHead=`
attribute vec4 iPatch;
attribute vec4 blade;
uniform sampler2D uHeight;
uniform sampler2D uCover;
uniform sampler2D uTint;
uniform vec3 uEye;
uniform float uTime;
uniform vec2 uReach;
uniform float uWidth;
varying vec3 vGrass;
varying float vTip;
float grassHeight(vec2 p) {
  vec2 q=p-.5,i=floor(q),f=q-i;
  ivec2 a=ivec2(mod(i,${FIELD}.)),b=ivec2(mod(i+1.,${FIELD}.));
  return mix(mix(texelFetch(uHeight,a,0).r,texelFetch(uHeight,ivec2(b.x,a.y),0).r,f.x),
    mix(texelFetch(uHeight,ivec2(a.x,b.y),0).r,texelFetch(uHeight,b,0).r,f.x),f.y);
}
vec3 grassTint(vec2 p) {
  vec2 q=p*.5-.5,i=floor(q),f=q-i;
  ivec2 a=ivec2(mod(i,${FIELD/2}.)),b=ivec2(mod(i+1.,${FIELD/2}.));
  return mix(mix(texelFetch(uTint,a,0).rgb,texelFetch(uTint,ivec2(b.x,a.y),0).rgb,f.x),
    mix(texelFetch(uTint,ivec2(a.x,b.y),0).rgb,texelFetch(uTint,b,0).rgb,f.x),f.y);
}
${SEASON_GLSL}
float grassHash(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float grassNoise(vec2 p) {vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(grassHash(i),grassHash(i+vec2(1.,0.)),f.x),mix(grassHash(i+vec2(0.,1.)),grassHash(i+1.),f.x),f.y);}
int grassClass(vec2 p) {return int(texelFetch(uCover,ivec2(mod(floor(p*${FINE}.),${FIELD*FINE}.)),0).r*255.+.5);}
`;
// blade = (x, z, rank, seed) within the unit patch; position = (side, 0, along).
const vertexBody=`
vec2 grassAt=blade.xy-.5;
grassAt=vec2(iPatch.z*grassAt.x-iPatch.w*grassAt.y,iPatch.w*grassAt.x+iPatch.z*grassAt.y);
vec2 grassXZ=iPatch.xy+grassAt*uReach.x;
float grassGround=grassHeight(grassXZ);
// A blade that will have no width (past its own reach, or on what grows nothing) is dropped before any of its work: the same picture.
float grassFar=distance(uEye,vec3(grassXZ.x,grassGround,grassXZ.y)),grassLimit=uReach.y*(1.-.6*blade.z);
if (grassFar>=grassLimit) {gl_Position=vec4(2.,2.,2.,1.);return;}
int grassKind=grassClass(grassXZ);
if (grassKind==0) {gl_Position=vec4(2.,2.,2.,1.);return;}
// Where kinds of cover meet, each blade asks a little way off, by noise at the scale of tufts: the border frays blade by blade.
// What grows nothing (paving, beds, anything standing on the ground) is asked exactly, so no blade crosses onto it.
if (grassKind>0) {
  int grassNear=grassClass(grassXZ+(vec2(grassNoise(grassXZ*1.3),grassNoise(grassXZ*1.3+17.))-.5)*1.1+(vec2(grassHash(grassXZ*5.1),grassHash(grassXZ*5.7+3.))-.5)*.35);
  if (grassNear>0) grassKind=grassNear;
}
float grassSeed=blade.w,grassRand=grassHash(grassXZ*7.3),grassPatchy=grassNoise(grassXZ*.8)*.65+grassNoise(grassXZ*2.1+7.)*.35,grassClump=.5+.25*sin(grassXZ.x*1.9+sin(grassXZ.y*1.1)*2.)+.25*sin(grassXZ.y*2.3+sin(grassXZ.x*.9+1.)*2.4);
float grassTall=0.,grassThick=1.;
if (grassKind==1) grassTall=mix(.038,.078,grassRand)*mix(.78,1.2,grassClump);
else if (grassKind==2) {grassTall=mix(.16,.52,grassRand*grassRand)*mix(.6,1.2,grassPatchy);grassThick=1.5;}
else if (grassKind==3) {grassTall=mix(.1,.3,grassRand)*smoothstep(.36,.56,grassPatchy+(grassRand-.5)*.2);grassThick=1.5;}
else if (grassKind==4) {grassTall=grassRand>.35?mix(.12,.32,grassRand)*smoothstep(.66,.8,grassPatchy+(grassRand-.5)*.12):0.;grassThick=1.3;}
else if (grassKind==6) {grassTall=grassRand>.18?mix(.03,.075,grassRand)*mix(.7,1.2,grassClump):0.;grassThick=.72;}
else if (grassKind==5) {grassTall=mix(.12,.3,grassRand);grassThick=1.5;}
else if (grassKind==7) {grassTall=mix(.1,.26,grassRand)*mix(.75,1.15,grassPatchy);grassThick=1.25;}
else if (grassKind==8) grassTall=mix(.06,.12,grassRand);
// Snow buries the blades where it lies on the ground beside them (render/season-shade.js, the same field), the short ones first.
// Past .9 every blade is under it, whatever the field says: no noise to work out.
if (uSnow>.9) grassTall=0.;
else if (uSnow>0.) grassTall*=1.-snowCover(uSnow,snowField(grassXZ,.05),1.,.35)*smoothstep(.0,.25,uSnow*1.6-grassTall);
// Blades leave one by one with distance; each shrinks over a metre or more, never all at once.
float grassKeep=1.-smoothstep(grassLimit*.72,grassLimit,grassFar);
grassTall*=grassKeep;
if (grassTall<.004) {gl_Position=vec4(2.,2.,2.,1.);return;}
float grassAngle=grassSeed*6.2832,t=position.z;
vec2 grassFace=vec2(cos(grassAngle),sin(grassAngle)),grassLean=vec2(-grassFace.y,grassFace.x);
float grassGust=sin(uTime*1.7+grassXZ.x*.35+grassXZ.y*.22)*.5+sin(uTime*4.1+grassSeed*20.+grassXZ.x)*.22;
vec2 grassBend=grassLean*(.28+.5*grassRand)*t*t+vec2(.8,.45)*grassGust*t*t*.22*smoothstep(.06,.4,grassTall);
vec3 transformed=vec3(grassXZ.x,grassGround-.012,grassXZ.y);
transformed.xz+=grassFace*position.x*uWidth*.017*grassThick*(1.-.75*t)*step(.004,grassTall)*(1.+grassFar*.028)+grassBend*grassTall;
transformed.y+=t*grassTall;
vec3 grassBase=grassTint(grassXZ)*(.8+.5*grassHash(grassXZ*3.1));
// Drifts of finer, bluer grass and of yellower, coarser grass; among them an occasional dry blade.
float grassDrift=.5+.5*sin(grassXZ.x*.37+sin(grassXZ.y*.29)*1.7)*sin(grassXZ.y*.41+sin(grassXZ.x*.23)*1.9);
grassBase*=mix(vec3(.93,1.01,.98),vec3(1.07,1.01,.92),grassDrift);
grassBase=mix(grassBase,grassBase*vec3(1.22,1.1,.82),step(.9,grassSeed));
if (grassKind==4) grassBase=mix(grassBase,vec3(.34,.29,.15),.6);
if (grassKind==6) grassBase=mix(grassBase*vec3(.78,.94,.68),grassBase*vec3(1.06,1.02,.9),step(mix(.62,.2,grassClump),grassRand));
if (grassKind==3) grassBase=mix(grassBase,vec3(.07,.12,.03),.6);
// Dormant after hard frost, late in autumn, the dry and thin first (as ground-materials.js does to the turf); green again from the roots in spring.
grassBase=mix(grassBase,mix(vec3(.25,.215,.115),grassBase,.2)*mix(.85,1.1,grassRand),smoothstep(.55,1.,uDormant+(grassPatchy-.5)*.25)*.75);
vGrass=grassBase;
vTip=mix(t,.62,smoothstep(uReach.y*.3,uReach.y*.9,grassFar));
`;

export function createGrass({world,quality='balanced',uniforms={}}={}) {
  const object=new THREE.Group();
  object.name='grass';
  const height=new Float32Array(FIELD*FIELD),cover=new Uint8Array((FIELD*FINE)**2),tint=new Float32Array((FIELD/2)**2*4);
  const data=(array,side,format,type)=>{
    const t=new THREE.DataTexture(array,side,side,format,type);
    t.magFilter=t.minFilter=THREE.NearestFilter;
    t.needsUpdate=true;
    return t;
  };
  const heightMap=data(height,FIELD,THREE.RedFormat,THREE.FloatType),coverMap=data(cover,FIELD*FINE,THREE.RedFormat,THREE.UnsignedByteType);
  const tintMap=data(tint,FIELD/2,THREE.RGBAFormat,THREE.FloatType);
  const shared={uHeight:{value:heightMap},uCover:{value:coverMap},uTint:{value:tintMap},uEye:{value:new THREE.Vector3()},uTime:{value:0},...seasonUniforms,...uniforms};
  const heightAt=world.heightAt ?? ((x,z)=>world.groundAt?.(x,z)?.y ?? 0);
  // tintAt may return [r,g,b], [r,g,b,class] or {tint|color, class}: the ground kit's own lawn colour, linear.
  const read=(x,z)=>world.tintAt?.(x,z) ?? [.11,.16,.05];
  const tintAt=(x,z)=>{const t=read(x,z);return Array.isArray(t)?t:t.tint ?? t.color;};
  const classAt=(x,z)=>{const t=read(x,z),c=Array.isArray(t)?t[3]:t.class ?? t.cls;return c==null?null:typeof c==='number'?c:CLASS[c] ?? 0;};
  const coverAt=(x,z)=>(world.clearanceAt?.(x,z) ?? 1)<.12?0:classAt(x,z) ?? world.coverAt?.(x,z) ?? 1;
  const rings=RINGS[quality].map((spec,index)=>createRing(spec,index,shared));
  for (const r of rings) object.add(r.mesh);
  let centre=null,redo=null;

  const fillHeight=(i,j)=>{height[mod(j,FIELD)*FIELD+mod(i,FIELD)]=heightAt(i+.5,j+.5);};
  const fillCover=(i,j)=>{cover[mod(j,FIELD*FINE)*FIELD*FINE+mod(i,FIELD*FINE)]=coverAt((i+.5)/FINE,(j+.5)/FINE);};
  const fillTint=(i,j)=>{const c=tintAt((i+.5)*2,(j+.5)*2);tint.set([c[0],c[1],c[2],1],(mod(j,FIELD/2)*FIELD/2+mod(i,FIELD/2))*4);};
  // Scroll one lattice: only rows and columns that entered the window are sampled.
  const scroll=(fill,per,side,from,to)=>{
    const a=[Math.floor(to[0]*per)-side/2,Math.floor(to[1]*per)-side/2],b=from && [Math.floor(from[0]*per)-side/2,Math.floor(from[1]*per)-side/2];
    if (!b || Math.abs(a[0]-b[0])>=side || Math.abs(a[1]-b[1])>=side) {
      for (let j=0;j<side;j++) for (let i=0;i<side;i++) fill(a[0]+i,a[1]+j);
      return true;
    }
    if (a[0]===b[0] && a[1]===b[1]) return false;
    for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
      const x=a[0]+i,z=a[1]+j,inside=x>=b[0] && x<b[0]+side && z>=b[1] && z<b[1]+side;
      if (inside) {i=b[0]+side-1-a[0];continue;}
      fill(x,z);
    }
    return true;
  };

  // Read anew a few rows of each lattice a frame, inside `redo.box` [w,n,e,s] (metres): the old texels stand until their row is read.
  const lattices=[[fillHeight,1,FIELD,heightMap],[fillCover,FINE,FIELD*FINE,coverMap],[fillTint,.5,FIELD/2,tintMap]];
  const reread=()=>{
    const [w,n,e,s]=redo.box;
    redo.cursor.forEach((row,k)=>{
      const [fill,per,side,map]=lattices[k],a0=Math.floor(centre[0]*per)-side/2,b0=Math.floor(centre[1]*per)-side/2;
      const i0=Math.max(a0,Math.floor(w*per)-1),i1=Math.min(a0+side,Math.ceil(e*per)+1),j1=Math.min(b0+side,Math.ceil(s*per)+1);
      if (row===null) row=Math.floor(n*per)-1;
      row=Math.max(row,b0);
      for (let left=Math.ceil(side/ROWS);left>0 && row<j1;left--,row++) for (let i=i0;i<i1;i++) fill(i,row);
      if (i0<i1) map.needsUpdate=true;
      redo.cursor[k]=row;
      if (row>=j1) redo.cursor[k]=Infinity;
    });
    if (redo.cursor.every(r=>r===Infinity)) redo=null;
  };

  return {object,rings,
    /** Re-read ground data, e.g. after a tile near the camera arrived: inside bounds [w,n,e,s] (metres), or everywhere, over the next frames. */
    invalidate(bounds=null) {
      if (!centre) return;
      const box=bounds ?? [-Infinity,-Infinity,Infinity,Infinity];
      redo={box:redo?[Math.min(redo.box[0],box[0]),Math.min(redo.box[1],box[1]),Math.max(redo.box[2],box[2]),Math.max(redo.box[3],box[3])]:box,cursor:[null,null,null]};
    },
    update(camera,time=0) {
      const eye=shared.uEye.value.setFromMatrixPosition(camera.matrixWorld),next=[Math.round(eye.x),Math.round(eye.z)];
      shared.uTime.value=time%3600;
      const ground=heightAt(eye.x,eye.z),above=eye.y-ground;
      // High above the ground every blade has already shrunk away.
      object.visible=above<RINGS[quality].at(-1).radius;
      if (!object.visible) return;
      if (!centre || centre[0]!==next[0] || centre[1]!==next[1]) {
        if (!centre || Math.abs(next[0]-centre[0])>=FIELD || Math.abs(next[1]-centre[1])>=FIELD) redo=null; // read whole below
        if (scroll(fillHeight,1,FIELD,centre,next)) heightMap.needsUpdate=true;
        if (scroll(fillCover,FINE,FIELD*FINE,centre,next)) coverMap.needsUpdate=true;
        if (scroll(fillTint,.5,FIELD/2,centre,next)) tintMap.needsUpdate=true;
        centre=next;
      }
      if (redo) reread();
      for (const r of rings) r.update(camera,eye,ground,(x,z)=>cover[mod(Math.floor(z*FINE),FIELD*FINE)*FIELD*FINE+mod(Math.floor(x*FINE),FIELD*FINE)]);
    },
    dispose() {
      for (const t of [heightMap,coverMap,tintMap]) t.dispose();
      for (const r of rings) {r.mesh.geometry.dispose();r.mesh.material.dispose();}
      object.removeFromParent();
    }};
}

function createRing({patch,radius,blades,segments,width},index,shared) {
  const random=rng(91+index),g=new THREE.InstancedBufferGeometry(),position=[],blade=[],normal=[],order=[];
  const perBlade=segments*2+1;
  for (let k=0;k<blades;k++) {
    // Jittered grid, so a patch has no clumps or bald spots and tiles seamlessly.
    const side=Math.ceil(Math.sqrt(blades)),cell=k%(side*side),x=(cell%side+random())/side,z=(Math.floor(cell/side)+random())/side,rank=random(),seed=random(),o=position.length/3;
    for (let s=0;s<=segments;s++) {
      const t=s/segments;
      for (const e of s===segments?[0]:[-.5,.5]) {position.push(e,0,t);normal.push(0,1,0);blade.push(x,z,rank,seed);}
    }
    for (let s=0;s<segments;s++) {
      const b=o+s*2;
      if (s===segments-1) order.push(b,b+1,b+2);else order.push(b,b+1,b+3,b,b+3,b+2);
    }
    if (perBlade<3) throw new Error('grass blade');
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
  g.setAttribute('blade',new THREE.Float32BufferAttribute(blade,4));
  g.setIndex(order);
  const span=Math.ceil(radius/patch)+1,capacity=(span*2+1)**2,list=new Float32Array(capacity*4);
  const attribute=new THREE.InstancedBufferAttribute(list,4);
  attribute.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iPatch',attribute);
  const material=new THREE.MeshLambertMaterial({side:THREE.DoubleSide}),own={uReach:{value:new THREE.Vector2(patch,radius)},uWidth:{value:width}};
  material.name='grass';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,shared,own);
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+vertexHead)
      .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>',vertexBody);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 vGrass;\nvarying float vTip;')
      .replace('#include <map_fragment>','diffuseColor.rgb=vGrass*mix(.74,1.24,vTip);')
      .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <envmap_fragment>','');
  };
  material.customProgramCacheKey=()=>'vegetation-grass-5';
  const mesh=new THREE.Mesh(g,material);
  Object.assign(mesh,{frustumCulled:false,matrixAutoUpdate:false,receiveShadow:true,castShadow:false,name:`grass:${index}`});
  const frustum=new THREE.Frustum(),matrix=new THREE.Matrix4(),sphere=new THREE.Sphere();
  return {mesh,triangles:order.length/3,
    update(camera,eye,ground,coverAt) {
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth);
      const ci=Math.floor(eye.x/patch),cj=Math.floor(eye.z/patch);
      let n=0;
      for (let j=-span;j<=span;j++) for (let i=-span;i<=span;i++) {
        const x=(ci+i+.5)*patch,z=(cj+j+.5)*patch,d=Math.hypot(x-eye.x,z-eye.z);
        if (d-patch*.71>radius) continue;
        sphere.center.set(x,ground,z);
        sphere.radius=patch*.75+d*.22+.4;
        if (!frustum.intersectsSphere(sphere)) continue;
        let any=false;
        for (let a=0;a<16 && !any;a++) any=coverAt(x+((a&3)/3-.5)*patch,z+((a>>2)/3-.5)*patch)>0;
        if (!any) continue;
        // Quarter turns by lattice hash hide the repeated patch.
        const turn=((Math.imul(ci+i,374761393)^Math.imul(cj+j,668265263))>>>13)&3;
        list[n*4]=x;list[n*4+1]=z;list[n*4+2]=[1,0,-1,0][turn];list[n*4+3]=[0,1,0,-1][turn];
        n++;
      }
      g.instanceCount=n;
      mesh.visible=n>0;
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0,n*4);
      attribute.needsUpdate=true;
    }};
}
