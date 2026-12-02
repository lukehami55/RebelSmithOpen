// Impostor materials: the distant tree quad and the tree shadow card. Both read the
// baked atlas; one faces the viewer, the other the sun.
import * as THREE from 'three';
import {AMBIENT,DITHER,FADE_FRAGMENT,INSTANCE,LEAF_COLOUR,LIGHT} from './glsl.js';
import {AZIMUTHS,ELEVATIONS} from './atlas.js';
import {patch} from './materials.js';

const AZ=AZIMUTHS.toFixed(1),EL=ELEVATIONS.length.toFixed(1),TOP=(ELEVATIONS.length-1).toFixed(1);

// Inputs: vegForm (height, radius, reference, layer), vegTo (toward the viewer). Outputs the quad basis and frame blend.
const ORIENT=`
float vegFar=length(vegTo),vegPlan=max(length(vegTo.xz),.001);
vec3 vegDir=vegTo/max(vegFar,.001);
vec3 vegRight=vec3(vegTo.z,0.,-vegTo.x)/vegPlan;
vec3 vegUp=cross(vegDir,vegRight);
float vegEl=clamp(atan(vegTo.y,vegPlan),0.,1.45);
float vegWide=vegForm.y*(iScale.x+iScale.z)*.5;
float vegHigh=cos(vegEl)*vegForm.x*.5*iScale.y+sin(vegEl)*vegWide;
// Azimuth of the viewer in the tree's own frame.
float vegStep=fract((atan(vegTo.z,vegTo.x)+iPlace.w)/6.2831853)*${AZ};
float vegRow=0.;
${ELEVATIONS.slice(1).map((e,i)=>`vegRow+=clamp((vegEl-${ELEVATIONS[i].toFixed(4)})/${(e-ELEVATIONS[i]).toFixed(4)},0.,1.);`).join('\n')}
vFrames=vec4(floor(vegStep),fract(vegStep),floor(vegRow),fract(vegRow));
vQuad=uv;
vLayer=vegForm.w;
vec3 transformed=vegMid+vegRight*(uv.x*2.-1.)*vegWide+vegUp*(uv.y*2.-1.)*vegHigh;
`;
const CELL=`
vec3 vegCell(float az,float row) {
  // Interpolated constants arrive a hair off: round before wrapping, or frame 0 reads past the last one.
  vec2 cell=vec2(mod(floor(az+.5),${AZ}),min(floor(row+.5),${TOP}));
  return vec3((cell+clamp(vQuad,.008,.992))/vec2(${AZ},${EL}),floor(vLayer+.5));
}
`;

/** One quad per tree, all forms in one draw per tile. uForm[i] = (height, radius, stretch reference, layer). */
export function createImpostorMaterial({atlas,uniforms,range,far=false}) {
  const material=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,color:0xffffff}),count=atlas.forms.length;
  material.name='vegetation-impostor';
  const own={uAtlas:{value:atlas.albedo},uAtlasNormal:{value:atlas.normal},uRange:{value:range},uForm:{value:atlas.forms},uGain:{value:atlas.gain}};
  material.userData.uniforms=own;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,own);
    shader.vertexShader=patch(shader.vertexShader,{
      '#include <common>':`#undef USE_ENVMAP
#include <common>
${INSTANCE}
attribute float iForm;
uniform vec3 uEye;
uniform vec4 uRange;
uniform vec2 uHorizon;
uniform vec2 uFarLimit;
uniform vec3 uSun;
uniform vec4 uForm[${count}];
varying vec2 vQuad;
varying vec4 vFrames;
varying vec4 vTintSeed;
varying vec3 vFade;
varying vec2 vTurn;
varying float vLayer;`,
      '#include <beginnormal_vertex>':'vec3 objectNormal=vec3(0.,1.,0.);',
      '#include <begin_vertex>':`
vec4 vegForm=uForm[int(iForm+.5)];
vec3 vegMid=iPlace.xyz+vec3(0.,vegForm.x*.5*iScale.y,0.);
vec3 vegTo=uEye-vegMid;
${ORIENT}
float vegAway=distance(uEye.xz,iPlace.xz);
${far?`vFade=vec3(smoothstep(uHorizon.x,uHorizon.y,vegAway),1.-smoothstep(uFarLimit.x,uFarLimit.y,vegAway),iTint.w);`
  :`float vegD=distance(uEye,iPlace.xyz)/clamp(vegForm.x*iScale.y/vegForm.z,.5,1.3);
vFade=vec3(smoothstep(uRange.x,uRange.y,vegD),1.-smoothstep(uHorizon.x,uHorizon.y,vegAway),iTint.w);`}
vTintSeed=iTint;
vTurn=vec2(cos(iPlace.w),sin(iPlace.w));`,
      '#include <project_vertex>':`#include <project_vertex>
if (vFade.x<=0. || vFade.y<=0.) gl_Position=vec4(2.,2.,2.,1.);`,
      '#include <worldpos_vertex>':`#include <worldpos_vertex>
#if defined(USE_SHADOWMAP)
worldPosition.xyz+=uSun*(vegWide+.35);
#endif`,
    });
    shader.fragmentShader=patch(shader.fragmentShader,{
      '#include <common>':`#undef USE_ENVMAP
#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
uniform sampler2DArray uAtlasNormal;
uniform vec3 uGain[${count}];
varying vec2 vQuad;
varying vec4 vFrames;
varying vec4 vTintSeed;
varying vec3 vFade;
varying vec2 vTurn;
varying float vLayer;
${AMBIENT}${DITHER}${FADE_FRAGMENT}${LEAF_COLOUR}${CELL}`,
      '#include <lights_lambert_pars_fragment>':`#include <lights_lambert_pars_fragment>\n${LIGHT}`,
      '#include <map_fragment>':`
vegDither(vFade.xy,vFade.z);
vec2 vegDx=dFdx(vQuad)/vec2(${AZ},${EL}),vegDy=dFdy(vQuad)/vec2(${AZ},${EL});
vec3 ua=vegCell(vFrames.x,vFrames.z),ub=vegCell(vFrames.x+1.,vFrames.z),uc=vegCell(vFrames.x,vFrames.z+1.),ud=vegCell(vFrames.x+1.,vFrames.z+1.);
vec4 vw=vec4((1.-vFrames.y)*(1.-vFrames.w),vFrames.y*(1.-vFrames.w),(1.-vFrames.y)*vFrames.w,vFrames.y*vFrames.w);
vec4 ta=textureGrad(uAtlas,ua,vegDx,vegDy),tb=textureGrad(uAtlas,ub,vegDx,vegDy),tc=textureGrad(uAtlas,uc,vegDx,vegDy),td=textureGrad(uAtlas,ud,vegDx,vegDy);
vw*=vec4(ta.a,tb.a,tc.a,td.a);
float vegAlpha=vw.x+vw.y+vw.z+vw.w;
// The frames dissolve into one another instead of switching.
float vegCut=.46+(vegNoise(gl_FragCoord.yx,vTintSeed.w)-.5)*.18;
if (vegAlpha<vegCut) discard;
vw/=vegAlpha;
vec3 vegTexel=ta.rgb*ta.rgb*vw.x+tb.rgb*tb.rgb*vw.y+tc.rgb*tc.rgb*vw.z+td.rgb*td.rgb*vw.w;
vec4 vegN=textureGrad(uAtlasNormal,vFrames.y<.5?ua:ub,vegDx,vegDy)*(vw.x+vw.y)+textureGrad(uAtlasNormal,vFrames.y<.5?uc:ud,vegDx,vegDy)*(vw.z+vw.w);
vegLeaf=1.;
vegAo=vegN.a;
diffuseColor.rgb=vegColour(vegTexel,vTintSeed.rgb,1.,vegAo,0.)*uGain[int(vLayer+.5)];
vegThrough=diffuseColor.rgb*vec3(1.35,1.28,.5)*.75;
vec3 vegObject=vegN.xyz*2.-1.;
vegObject.xz=vec2(vTurn.x*vegObject.x+vTurn.y*vegObject.z,-vTurn.y*vegObject.x+vTurn.x*vegObject.z);
vegObject=normalize(vegObject);
vegIrradiance=vegSky(vegObject);`,
      '#include <normal_fragment_begin>':'vec3 normal=normalize((viewMatrix*vec4(vegObject,0.)).xyz);\nvec3 nonPerturbedNormal=normal;',
      '#include <normal_fragment_maps>':'',
      '#include <envmap_fragment>':'',
    });
  };
  material.customProgramCacheKey=()=>`vegetation-impostor-3-${count}-${far}`;
  return material;
}

/** Tree shadows: the quad turned to the sun. Two triangles per tree at every range, so no shadow ever changes tier. */
export function createImpostorShadow({atlas,uniforms}) {
  const material=new THREE.MeshDepthMaterial({side:THREE.DoubleSide}),count=atlas.forms.length;
  material.name='vegetation-impostor-shadow';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,{uAtlas:{value:atlas.albedo},uForm:{value:atlas.forms}});
    shader.vertexShader=patch(shader.vertexShader,{
      '#include <common>':`#include <common>
${INSTANCE}
attribute float iForm;
uniform vec3 uSun;
uniform vec4 uForm[${count}];
varying vec2 vQuad;
varying vec4 vFrames;
varying float vLayer;`,
      '#include <begin_vertex>':`
vec4 vegForm=uForm[int(iForm+.5)];
vec3 vegMid=iPlace.xyz+vec3(0.,vegForm.x*.5*iScale.y,0.);
vec3 vegTo=uSun;
${ORIENT}`,
    });
    shader.fragmentShader=patch(shader.fragmentShader,{
      '#include <common>':`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
varying vec2 vQuad;
varying vec4 vFrames;
varying float vLayer;
${CELL}`,
      '#include <map_fragment>':`
float vegAz=floor(vFrames.x+vFrames.y+.5);
if (mix(texture(uAtlas,vegCell(vegAz,vFrames.z)).a,texture(uAtlas,vegCell(vegAz,vFrames.z+1.)).a,vFrames.w)<.4) discard;`,
    });
  };
  material.customProgramCacheKey=()=>`vegetation-impostor-shadow-1-${count}`;
  return material;
}
