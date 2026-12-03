// Main-thread materials for near/mid/far foliage: colour, depth prepass and shrub
// shadows. Lambert-based, so fog, shadows and sun lights work as usual.
import * as THREE from 'three';
import {AMBIENT,FADE_VERTEX,FOLD,INSTANCE,LEAF_COLOUR,LIGHT,SPRAY} from './glsl.js';

export function createVegetationUniforms() {
  const sky=[[.8,.85,.9],[.8,.85,.9],[1.3,1.45,1.7],[.35,.36,.3],[.8,.85,.9],[.8,.85,.9]];
  return {uEye:{value:new THREE.Vector3()},uTime:{value:0},uWind:{value:new THREE.Vector2(.8,.45)},
    uSun:{value:new THREE.Vector3(.5,.7,.4).normalize()},uMinAmbient:{value:new THREE.Vector3(.16,.18,.2)},
    uHorizon:{value:new THREE.Vector2(520,640)},uFarLimit:{value:new THREE.Vector2(2500,3000)},uSky:{value:sky.map(c=>new THREE.Vector3(...c))}};
}

// Leaf edges as multisample coverage. The alpha left in the canvas is harmless: black stands behind it (render/view.js).
export const COVERAGE={alphaToCoverage:true};

export const patch=(source,map)=>{
  for (const [from,to] of Object.entries(map)) {
    if (!source.includes(from)) throw new Error(`vegetation shader: ${from} not found`);
    source=source.replace(from,()=>to);
  }
  return source;
};

const SWAY=`
uniform float uTime;
uniform vec2 uWind;
vec3 vegSway(vec3 p,vec3 root,float seed,float flex,float height,float calm) {
  float h=p.y/height,t=uTime,phase=seed*6.283+dot(root.xz,vec2(.05,.041));
  float gust=.55+.45*sin(t*.37+dot(root.xz,vec2(.021,.017)));
  vec2 lean=uWind*(sin(t*1.05+phase)*.6+.4*sin(t*1.9+phase*1.7))*h*h*height*.011*gust;
  float f=flex*calm*.055*gust;
  vec3 q=p;
  q.xz+=lean*calm;
  q+=f*vec3(sin(t*3.3+phase+p.y*1.7+p.x*2.3),.6*sin(t*2.7+phase+p.z*2.9),sin(t*3.9+phase+p.x*2.1+p.z*1.3));
  return q;
}
`;
const PLACE='mat2 vegTurn=mat2(cos(iPlace.w),-sin(iPlace.w),sin(iPlace.w),cos(iPlace.w));\n';
// World position of a vertex; wind dies out well before the far tier takes over.
const STAND=`
float vegD=distance(uEye,iPlace.xyz)/vegStretch(iScale.y);
float vegCalm=uAnimate*(1.-smoothstep(uSize.y*3.5,uSize.y*6.,vegD));
vec2 vegF=vegFade(iPlace.xyz,iScale.y);
float vegLeafy=step(.5,vegData.w)*step(.9,vegRoot.w);
vec3 transformed=vegRoot.w>.5?mix(vegRoot.xyz,position,vegGrown(vegF,iScale.y,iScale.w,vegLeafy)):position;
if (vegCalm>0.) transformed=vegSway(transformed,iPlace.xyz,iTint.w,vegData.z/255.,uSize.x,vegCalm);
transformed*=iScale.xyz;
transformed.xz=vegTurn*transformed.xz;
transformed+=iPlace.xyz;
vLeafUv=vec3(uv,vegData.x>127.5?vegData.x-127.75:vegData.x);
`;
const HIDE='#include <project_vertex>\nif (vegF.x<=0. || vegF.y<=0.) gl_Position=vec4(2.,2.,2.,1.);';

/**
 * One foliage material per (form,tier): they differ only in uniforms, so they share one program.
 * `spread` is the crown radius of trees whose shadow is a sun-facing card (0 = no card).
 */
export function createFoliageMaterial({textures,uniforms,size,range,wind=true,gain=[1,1,1],prepass=false,spread=0}) {
  const material=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,color:0xffffff,depthWrite:!prepass,...COVERAGE});
  material.name='vegetation-foliage';
  const own={uAlbedo:{value:textures.albedo},uSurface:{value:textures.surface},uRange:{value:range},uSize:{value:size},
    uAnimate:{value:wind?1:0},uSpread:{value:spread},uGain:{value:new THREE.Vector3(...gain)}};
  material.userData.uniforms=own;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,own);
    shader.vertexShader=patch(shader.vertexShader,{
      '#include <common>':`#undef USE_ENVMAP
#include <common>
${INSTANCE}${FADE_VERTEX}${FOLD}${SWAY}${AMBIENT}
attribute vec4 vegData;
uniform vec3 uSun;
uniform float uAnimate;
uniform float uSpread;
varying vec3 vLeafUv;
varying vec4 vLeaf;
varying vec3 vTone;
varying vec3 vIrradiance;`,
      '#include <beginnormal_vertex>':`${PLACE}
vec3 objectNormal=normal/max(iScale.xyz,vec3(.05));
objectNormal.xz=vegTurn*objectNormal.xz;
objectNormal=normalize(objectNormal);`,
      '#include <begin_vertex>':`${STAND}
vLeaf=vec4(iTint.rgb,vegData.w/255.);
vTone=vec3(vegData.y/255.,sin(dot(position,vec3(.9,1.3,1.1))/uSize.x*9.+iTint.w*40.),0.);
vIrradiance=vegSky(objectNormal);`,
      '#include <project_vertex>':HIDE,
      // A tree's shadow is cast by a card through its middle: lift its own receivers to the sunny side of that card.
      '#include <worldpos_vertex>':`#include <worldpos_vertex>
#if defined(USE_SHADOWMAP)
worldPosition.xyz+=uSun*(uSpread>0.?.35+(vegData.w>0.?uSpread*max(iScale.x,iScale.z):max(0.,(uSize.x*iScale.y*.5+iPlace.y-transformed.y)*uSun.y)):.12);
#endif`,
    });
    shader.fragmentShader=patch(shader.fragmentShader,{
      '#include <common>':`#undef USE_ENVMAP
#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
uniform sampler2DArray uSurface;
uniform vec3 uGain;
varying vec3 vLeafUv;
varying vec4 vLeaf;
varying vec3 vTone;
varying vec3 vIrradiance;
${SPRAY}${LEAF_COLOUR}`,
      '#include <lights_lambert_pars_fragment>':`#include <lights_lambert_pars_fragment>\n${LIGHT}`,
      '#include <map_fragment>':`
vec3 vegUv=vec3(vLeafUv.xy,floor(vLeafUv.z+.5));
vec4 vegTexel=texture(uAlbedo,vegUv);
diffuseColor.a=vegCover(vegTexel.a,vLeafUv.xy,step(.1,vLeafUv.z-floor(vLeafUv.z+.5)));
if (diffuseColor.a<=0.) discard;
vec4 vegSurface=texture(uSurface,vegUv);
vegLeaf=vLeaf.a;
vegAo=vTone.x;
vegIrradiance=vIrradiance;
diffuseColor.rgb=vegColour(vegTexel.rgb,vLeaf.rgb,vegLeaf,vegAo,vTone.y)*mix(vec3(1.),uGain,vegLeaf);
vegThrough=diffuseColor.rgb*vec3(1.35,1.28,.5)*vegLeaf*vegSurface.b;`,
      '#include <normal_fragment_begin>':`
vec3 normal=normalize(vNormal);
normal=normalize(normal+vec3((vegSurface.xy*2.-1.)*vec2(1.,-1.)*mix(.6,.42,vegLeaf),0.));
vec3 nonPerturbedNormal=normal;`,
      '#include <normal_fragment_maps>':'',
      '#include <envmap_fragment>':'',
    });
  };
  material.customProgramCacheKey=()=>'vegetation-foliage-3';
  return material;
}

/** Depth-only twin, drawn first so each pixel of leaf is lit once. */
export function createFoliagePrepass({textures,uniforms,size,range,wind=true}) {
  // Pushed back a hair: the colour pass then passes its depth test without bit-equal positions.
  const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,alphaToCoverage:true,polygonOffset:true,polygonOffsetFactor:.5,polygonOffsetUnits:2});
  material.name='vegetation-prepass';
  const own={uAlbedo:{value:textures.albedo},uRange:{value:range},uSize:{value:size},uAnimate:{value:wind?1:0}};
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,own);
    shader.vertexShader=patch(shader.vertexShader,{
      '#include <common>':`#include <common>
${INSTANCE}${FADE_VERTEX}${FOLD}${SWAY}
attribute vec4 vegData;
uniform float uAnimate;
varying vec3 vLeafUv;`,
      '#include <begin_vertex>':PLACE+STAND,
      '#include <project_vertex>':HIDE,
    });
    shader.fragmentShader=patch(shader.fragmentShader,{
      '#include <common>':`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
varying vec3 vLeafUv;
${SPRAY}`,
      '#include <map_fragment>':`
diffuseColor.a=vegCover(texture(uAlbedo,vec3(vLeafUv.xy,floor(vLeafUv.z+.5))).a,vLeafUv.xy,step(.1,vLeafUv.z-floor(vLeafUv.z+.5)));
if (diffuseColor.a<=0.) discard;`,
    });
  };
  material.customProgramCacheKey=()=>'vegetation-prepass-2';
  return material;
}

/** Shrub shadows. They shrink into the ground with distance instead of cutting out. */
export function createFoliageDepth({textures,uniforms}) {
  const material=new THREE.MeshDepthMaterial({side:THREE.DoubleSide});
  material.name='vegetation-depth';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,{uAlbedo:{value:textures.albedo}});
    shader.vertexShader=patch(shader.vertexShader,{
      '#include <common>':`#include <common>\n${INSTANCE}\nattribute vec4 vegData;\nuniform vec3 uEye;\nvarying vec3 vLeafUv;`,
      '#include <begin_vertex>':`${PLACE}
vec3 transformed=position*iScale.xyz*(1.-smoothstep(45.,70.,distance(uEye,iPlace.xyz)));
transformed.xz=vegTurn*transformed.xz;
transformed+=iPlace.xyz;
vLeafUv=vec3(uv,mod(vegData.x,128.));`,
    });
    shader.fragmentShader=patch(shader.fragmentShader,{
      '#include <common>':'#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray uAlbedo;\nvarying vec3 vLeafUv;',
      '#include <map_fragment>':'if (texture(uAlbedo,vec3(vLeafUv.xy,floor(vLeafUv.z+.5))).a<.5) discard;',
    });
  };
  material.customProgramCacheKey=()=>'vegetation-depth-2';
  return material;
}

// Row crops occupy most pixels in a field view. Interpolate the sun and sky
// light over each blade and use one shared atlas lookup per surviving fragment.
export function createCropMaterial({textures,uniforms,size,range,wind}) {
  const material=new THREE.MeshBasicMaterial({side:wind?THREE.DoubleSide:THREE.FrontSide});
  const own={uAlbedo:{value:textures.albedo},uSize:{value:size},uRange:{value:range},uAnimate:{value:wind?1:0}};
  material.userData.uniforms=own;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,own);
    shader.vertexShader=patch(shader.vertexShader,{
      '#include <common>':`#include <common>
${INSTANCE}${FADE_VERTEX}${SWAY}${AMBIENT}
attribute vec4 vegData;
uniform float uAnimate;
uniform vec3 uSun;
varying vec3 vLeafUv,vFadeSeed,vLight;`,
      '#include <begin_vertex>':PLACE+STAND+`
vec3 n=normal;n.xz=vegTurn*n.xz;
float lit=.45+.55*max(0.,dot(normalize(n),uSun));
vLight=iTint.rgb*(.30+.55*lit+.17*min(vegSky(n),vec3(1.6)))*mix(.57,1.,vegData.y/255.);`,
      '#include <project_vertex>':HIDE,
    });
    shader.fragmentShader=patch(shader.fragmentShader,{
      '#include <common>':`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
varying vec3 vLeafUv,vFadeSeed,vLight;
${DITHER}${FADE_FRAGMENT}`,
      '#include <map_fragment>':`vegDither(vFadeSeed.xy,vFadeSeed.z);
vec4 plant=texture(uAlbedo,vLeafUv);
if(plant.a<.5)discard;
diffuseColor.rgb=plant.rgb*vLight;`,
    });
  };
  material.customProgramCacheKey=()=>'vegetation-crop';
  return material;
}
