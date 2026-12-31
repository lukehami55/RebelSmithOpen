// Main-thread materials for near/mid/far foliage: colour, depth prepass and shrub
// shadows. Lambert-based, so fog, shadows and sun lights work as usual.
import * as THREE from 'three';
import {AMBIENT,BARE_KEEP,BARE_SHARE,FADE_VERTEX,FOLD,INSTANCE,LEAF_COLOUR,LEAF_COVER,LIGHT,SEASON,SHED,SHRUB_SHADOW,SHRUB_WHOLE,SPRAY,TURN,TWIG,TWIG_FILL,WIRE} from './glsl.js';
import {LAYER} from './layers.js';
import {PULL} from './grove.js';
import {BOUGH_IN,SPRAY_LAST,WINTER} from './model.js';
import {env} from '../../render/environment.js';
import {neverWet} from '../../render/add-light.js';
import {LEAF_MARK,MARK_UNIFORMS} from '../../render/leaf-mark.js';
import {tone} from '../../core/look.js';

export function createVegetationUniforms() {
  const sky=[[.8,.85,.9],[.8,.85,.9],[1.3,1.45,1.7],[.35,.36,.3],[.8,.85,.9],[.8,.85,.9]];
  return {uEye:{value:new THREE.Vector3()},uTime:{value:0},uWind:{value:new THREE.Vector2(.8,.45)},
    uPixel:env.uPixel,uSun:{value:new THREE.Vector3(.5,.7,.4).normalize()},uMinAmbient:{value:new THREE.Vector3(.16,.18,.2)},
    uAutumn:env.uAutumn,uLeaf:env.uLeaf,uBloom:env.uBloom,uCrop:env.uCrop,uDay:env.uDay,uMoss:env.uMoss,uRest:env.uRest,uNight:env.uNight,uHorizon:{value:new THREE.Vector2(520,640)},uFarLimit:{value:new THREE.Vector2(2500,3000)},uSky:{value:sky.map(c=>new THREE.Vector3(...c))}};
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
  float f=flex*calm*gust*min(.11,.025+.0327*length(uWind));
  vec3 q=p;
  q.xz+=lean*calm;
  q+=f*vec3(sin(t*3.3+phase+p.y*1.7+p.x*2.3),.6*sin(t*2.7+phase+p.z*2.9),sin(t*3.9+phase+p.x*2.1+p.z*1.3));
  return q;
}
`;
const PLACE='mat2 vegTurn=mat2(cos(iPlace.w),-sin(iPlace.w),sin(iPlace.w),cos(iPlace.w));\n';
// A grown tree or bush (grove.js): the whole turns in its yaw say which; the eye is taken into its own frame, for bands that face it.
/** How much more of a tree stays with distance while it is bare: many fine twigs, for few grown large are strokes of a brush. */
export const WOOD_STAYS='2.6';
/** In leaf the sprays reach a little further than they grew: a summer crown closes. */
export const LEAF_FULL='.1';
const PLACE_GROVE=`float vegYaw=iPlace.w-floor(iPlace.w/6.2831853)*6.2831853;
mat2 vegTurn=mat2(cos(vegYaw),-sin(vegYaw),sin(vegYaw),cos(vegYaw));
int vegTree=int(floor(iPlace.w/6.2831853));
// What distance has thinned away altogether (glsl.js vegGrown) is let go before anything of it is worked out.
float vegOwn=vegKindOf(vegTree);
#ifdef VEG_TWIGS
// Only what a bare tree is drawn of here (grove.js), its twigs and its wood while that is thin: by day of the year, evergreens never.
if (vegSeason(iTint.w,uSize.x*iScale.y).x>=.999) {gl_Position=vec4(2.,2.,2.,1.);return;}
bool vegWinter=vegOwn>=${WINTER}-.001;if (vegWinter) vegOwn-=${WINTER};
#endif
float vegStays=vegKeep(distance(uEye,iPlace.xyz)/vegReach(iScale.y));
if (vegOwn>vegStays*WOOD_LAST) {gl_Position=vec4(2.,2.,2.,1.);return;}
vegPull(vegTree);
#ifndef VEG_TWIGS
// So is every single card that vegGrown and vegShare below would close to a point.
if ((pullFlags&1)!=0 && pullRoot.w>.5 && (pullRank>=vegStays*1.28 || (pullFlags&20)==4 && pullGain.w>=.5 && vegStays>=${BOUGH_IN[1]})) {gl_Position=vec4(2.,2.,2.,1.);return;}
#endif
#ifdef VEG_TWIGS
if (vegWinter) pullRank-=${WINTER};
#endif
vec3 vegLook=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz)-iPlace.xyz;
vegLook.xz=vegLook.xz*vegTurn;
#ifdef VEG_TWIGS
vegTurnTwigs(vegTree,vegLook/max(iScale.xyz,vec3(.01)));
#elif defined( VEG_BARK )
if ((pullFlags&3)!=0) {gl_Position=vec4(2.,2.,2.,1.);return;}
#else
if (uLeaf<1. && (pullFlags&16)==0 && (pullFlags&3)!=0) {float on=vegSeason(iTint.w,uSize.x*iScale.y).x;if (on<((pullFlags&2)!=0?.999:.001)) {gl_Position=vec4(2.,2.,2.,1.);return;}}
#endif
#ifndef VEG_TWIGS
vegBend(vegTree,vegStays<1.);
#endif
vegRibbon(vegLook/max(iScale.xyz,vec3(.01)));
#ifdef VEG_TWIGS
vWire=1.;
if ((pullFlags&2)!=0) {vec3 off=pullPosition-pullRoot.xyz;float r=length(off);vec2 w=vegWire(r,uPixel*length(vegLook)/max(iScale.x,.01));pullPosition=pullRoot.xyz+off*(w.x/max(r,1e-4));vWire=w.y;}
#endif
vNeedle=vec2(pullNeedles?1.:0.,pullSalt);
`;
// Which of a grown tree's cards stand. Leaves are the size of leaves on a young tree too: it has fewer twigs, not smaller ones. Where
// distance thins the twigs, a card for each whole branch opens in their place (model.js boughs).
export const SHARE=`
uniform float uDay;
float vegShare(float keep,float size,float leaf) {
  if (leaf<=0. || pullGain.w<.5 || (pullFlags&16)!=0) return 1.;
  if ((pullFlags&4)!=0) return (1.-smoothstep(${BOUGH_IN[0]},${BOUGH_IN[1]},keep))*pullKind.w*pow(keep,pullKind.z);
  float few=size*size,order=(vegRank-${SPRAY_LAST})/${(1-SPRAY_LAST).toFixed(2)};
  return (size<1.?smoothstep(-.02,.02,max(few,.2)-order)/max(size,.45):inversesqrt(min(size,1.7)));
}
`;
// World position of a vertex; wind dies out well before the far tier takes over.
const STAND=`
float vegD=distance(uEye,iPlace.xyz)/vegStretch(iScale.y);
float vegCalm=uAnimate*(1.-smoothstep(uSize.y*3.5,uSize.y*6.,vegD));
vec2 vegF=vegFade(vegD);
float vegLeafy=step(.5,vegData.w)*step(.9,vegRoot.w);
vSeason=vec4(vegSeason(iTint.w,uSize.x*iScale.y),iTint.w,fract(sin(dot(vegRoot.xyz,vec3(7.13,3.31,5.77)))*4375.5453));
if (vegLeafy>0. && iTint.w<7. && (vSeason.x<1. || vSeason.y>0.)) vSeason.xy=vegWithin(vSeason.xy,vegAhead(vegRoot.y/uSize.x,sin(dot(vegRoot.xyz,vec3(.9,1.3,1.1))/uSize.x*9.+iTint.w*40.),vSeason.w));
float vegFraction=vegKeep(vegD);
float vegG=vegGrown(vegF,vegFraction,iScale.y,iScale.w,vegLeafy);
// The far ridges retain their full width while sinking into the painted rows.
if (iScale.w<0. && uDetail.w==1.) vegG=vegF.x;
// Bare, a plant keeps half of its cards, for their twigs, each reaching back to its limb (atlas.js bakes the same).
if (vegLeafy>0. && vSeason.x<1.) vegG*=smoothstep(0.,1.,(${BARE_KEEP}+.5*vSeason.x-vSeason.w)/.15);
if (vegLeafy>0. && uSize.y>5.) vegG=mix(vegBareGrown(vegG),vegG,vSeason.x);
vec3 transformed=vegRoot.w>.5?mix(vegRoot.xyz,position,vegG):position;
// Crop roots have w=1. Tree pruning uses positive variants too,
// so identify trellises by their two atlas layers.
if (vegData.x==${LAYER.crop_vineyard}. || vegData.x==${LAYER.cropMass_vineyard}.) {
  if (iScale.w>0.) transformed.x=vegRoot.x+(transformed.x-vegRoot.x)*iScale.w;
}
if (vegCalm>0.) transformed=vegSway(transformed,iPlace.xyz,fract(iTint.w),vegData.z/255.,uSize.x,vegCalm);
transformed*=iScale.xyz;
vec3 vegCropTint=vec3(1.);
if (iScale.w<0.) {
  // Up in spring, tan when ripe, stubble after the harvest, nothing until the next is sown.
  float growth=uCrop.x;
  float vigor=(iScale.w+2.)*growth;
  transformed.y*=mix(.075*uCrop.z,1.,growth)*(1.+.23*vigor);
  if (uDetail.w==1.) transformed.y=mix(-.09,transformed.y,vegF.y);
  // Same dry-to-green ramp as the ground, about its midtone. A unit
  // of vigor shifts the ground condition by 70/255 before the 1.1 gain.
  vec3 shift=vec3(.48,.22,.02)*(70./255.*1.1*vigor);
  vegCropTint=1.-shift/vec3(1.,1.01,.99);
  // (Told to the pixel by a class below nought: how far the leaf has gone to straw.)
  vSeason.z=-max(uCrop.y,uCrop.z);
}
transformed.xz=vegTurn*transformed.xz;
transformed+=iPlace.xyz;
vLeafUv=vec3(uv,vegData.x>127.5?vegData.x-127.75:vegData.x);
`;
/** The same for a grown tree: its twigs stand where they grew, so bare ones need no reaching back; branch cards open as the twigs leave. */
const STAND_GROVE=patch(STAND,{
  [`(${BARE_KEEP}+.5*vSeason.x-vSeason.w)/.15`]:`(${BARE_SHARE}+.4*vSeason.x-vSeason.w)/.15`,
  // Bare, twigs and thin wood stay further off: there are no leaves to stand for them (nor whole branches on one card).
  'float vegG=vegGrown(vegF,vegFraction,iScale.y,iScale.w,vegLeafy);':`#ifdef VEG_TWIGS
vegFraction=min(1.,vegFraction*${WOOD_STAYS});
float vegG=vegGrown(vegF,vegFraction,iScale.y,iScale.w,vegLeafy);
if (vegLeafy<=0.) {vWire*=vegG;vegG=min(1.,vegG*50.);}
#else
float vegG=1.,vegSize=vegGrown(vegF,vegFraction,iScale.y,iScale.w,vegLeafy);
#endif`,
  'vSeason.x-vSeason.w)/.15);':`vSeason.x-vSeason.w)/.15);
float vegBig=(iScale.x+iScale.y+iScale.z)/3.,vegMade=vegShare(vegFraction,vegBig,vegLeafy)*(1.+${LEAF_FULL}*vegLeafy*vSeason.x);
vegG*=vegMade;`,
  'if (vegLeafy>0. && uSize.y>5.) vegG=mix(vegBareGrown(vegG),vegG,vSeason.x);\n':'',
  'vec3 transformed=vegRoot.w>.5?mix(vegRoot.xyz,position,vegG):position;':`vec3 transformed=vegRoot.w>.5?mix(vegRoot.xyz,position,vegG):position;
#ifndef VEG_TWIGS
if (vegRoot.w>.5) transformed=vegAbout(transformed,vegG,vegSize);
#endif`,
  // A flower keeps its own weeks, whatever the leaves do; beside it the stem that bears nothing else.
  'vegFraction=vegKeep(vegD);':'vegFraction=vegKeep(distance(uEye,iPlace.xyz)/vegReach(iScale.y));',
  'float vegFraction=':`bool vegFlower=(pullFlags&16)!=0;
if (vegFlower) vSeason=vec4(1.,0.,fract(iTint.w),vSeason.w+2.);
float vegFraction=`,
  'if (vegCalm>0.)':`if (vegFlower) transformed=mix(vegRoot.xyz,transformed,vegBloomed(vegTree,uDay));
if (vegCalm>0.)`});
const pulled=source=>source.replace('uniform vec2 uSize;\n','').replace('attribute vec4 vegRoot;\nattribute float vegRank;\n','').replaceAll('uDetail.z','pullKind.z');
// Whether a card thins out as it turns edge-on.
const SQUARE='step(.1,vLeafUv.z-floor(vLeafUv.z+.5))';
const HIDE='#include <project_vertex>\nif (vegF.x<=0. || vegF.y<=0.) gl_Position=vec4(2.,2.,2.,1.);';

/** Bark within some ten metres has depth: the eye goes down into its cracks, the ridge before hides what is behind it, and a low sun leaves the
 *  cracks dark. The height is the blue of the bark's own scan (paint.js); what has none stays flat. */
const RELIEF=`
float vegCrack=1.;
if (vLeaf.a<.5) { // (one and the same all over a card, so the slopes within hold)
  vec2 ux=dFdx(vLeafUv.xy),uy=dFdy(vLeafUv.xy);vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),n=normalize(vNormal);
  float near=1.-smoothstep(.8,3.2,max(length(ux),length(uy))*256.);
  if (near>0. && textureLod(uSurface,vec3(.5,.5,vegUv.z),9.).b>.03) {
    vec3 py=cross(dy,n),px=cross(n,dx),eye=normalize(vViewPosition);
    float det=dot(dx,py);det=abs(det)<1e-12?1e-12:det;
    // How the place on the bark moves with a step in space; cracks are two centimetres deep.
    mat2x3 on=mat2x3((py*ux.x+px*uy.x)/det,(py*ux.y+px*uy.y)/det);
    vec2 in_=-(eye*on)*(.02*near/max(dot(eye,n),.35)),at=vegUv.xy;
    float h=textureGrad(uSurface,vegUv,ux,uy).b,was=1.-h,d=0.;
    for (int k=1;k<5;k++) {
      float to=float(k)*.25,q=1.-textureGrad(uSurface,vec3(vegUv.xy+in_*to,vegUv.z),ux,uy).b;
      if (q<=to) {float a=was-d,b=to-q;at=vegUv.xy+in_*(d+.25*a/max(a+b,1e-3));h=1.-mix(d,to,a/max(a+b,1e-3));break;}
      was=q;d=to;
    }
    vegUv.xy=at;
    vegCrack=mix(1.,mix(.38,1.1,smoothstep(0.,.7,h)),near);
#if NUM_DIR_LIGHTS > 0
    vec3 sun=directionalLights[0].direction;float up=dot(sun,n);
    if (up>0.) {
      vec2 out_=(sun*on)*(.02/max(up,.25));
      float a=textureGrad(uSurface,vec3(at+out_*.3,vegUv.z),ux,uy).b-h-.3,b=textureGrad(uSurface,vec3(at+out_*.65,vegUv.z),ux,uy).b-h-.65;
      vegSunny=1.-near*saturate(max(a,b)*4.+.5)*smoothstep(1.,.6,h);
    }
#endif
  }
}
`;

/** What a bare tree is drawn of besides its trunk and limbs: a twig card hides the share its twigs fill, a branch the share of a pixel it is wide. */
const TWIGS_DRAWN=`
vec3 vegUv=vec3(vLeafUv.xy,floor(vLeafUv.z+.5));
float vegFeet=vegFoot(vLeafUv.xy),vegTwigs=texture(uSurface,vegUv).a;
bool vegSpray=vLeaf.a>.5;
diffuseColor.a=vegSpray?vegShed(0.,vegTwigs,vegFeet,vLeafUv.xy,vSeason.x,vSeason.w).y:vWire;
if (diffuseColor.a<.006) discard;
vegLeaf=0.;
vegAo=vegBareAo(vTone.x,1.);
vegIrradiance=vIrradiance;
// Bark: the mean of its scan; twigs by kind, those deep in the crown darker.
diffuseColor.rgb=vegSpray?vegTwigTone(vSeason.z)*(.9+.28*vSeason.w)*(1.1-.5*smoothstep(.25,.75,diffuseColor.a)):vegMossy(vegColour(textureLod(uAlbedo,vegUv,5.).rgb,vLeaf.rgb,0.,vegAo,0.))*.7;
vegSticks=vegSpray?1.:.6;
vegThrough=vec3(0.);
#ifdef SEASON_LIVE
if (rectAreaLights[6].color.x>=.5) {
  vec3 vegAt=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
  float vegLie=snowOpen(vegAt);
  if (vegLie>0.) diffuseColor.rgb=mix(diffuseColor.rgb,snowTone(vegAt.xz,.04),snowCover(vegLie*vegSnowHold(vSeason.z,0.,snowFresh()),snowField(vegAt.xz+vegAt.y*.37,.2),.6,.18)*vegSnowRetention(vSeason.z,vegAo,.6,snowFresh()));
}
#endif`;

/**
 * One foliage material per (form,tier): they differ only in uniforms, so they share one program.
 * twigs, bark: the two parts a bare grown tree is drawn of. `spread` is the crown radius of trees whose shadow is a sun-facing card (0 = no card).
 */
export function createFoliageMaterial({textures,uniforms,size,range,detail=new THREE.Vector4(),wind=true,gain=[1,1,1],prepass=false,spread=0,field=false,grove=null,twigs=false,bark=false}) {
  // Rows of a field cover most of a view of it: drawn one-sided and cut, at half of what leaves cost.
  const material=new THREE.MeshLambertMaterial({side:field?THREE.FrontSide:THREE.DoubleSide,color:0xffffff,depthWrite:!prepass && !twigs,...(field?{alphaTest:.5}:twigs?{transparent:true,forceSinglePass:true}:COVERAGE)});
  material.name=twigs?'vegetation-twigs':'vegetation-foliage';
  if (material.alphaToCoverage) neverWet(material);
  if (grove) material.defines={...material.defines,VEG_GROWN:'',WOOD_LAST:twigs?(1.28*WOOD_STAYS).toFixed(3):'1.28',...(twigs?{VEG_TWIGS:''}:bark?{VEG_BARK:''}:{})};
  const own={...MARK_UNIFORMS,uAlbedo:{value:textures.albedo},uSurface:{value:textures.surface},uRange:{value:range},uSize:{value:size},uDetail:{value:detail},
    uAnimate:{value:wind?1:0},uSpread:{value:spread},uGain:{value:new THREE.Vector3(...gain)}};
  if (grove) Object.assign(own,grove.uniforms);
  material.userData.uniforms=own;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,own);
    shader.vertexShader=patch(shader.vertexShader,{
      '#include <common>':`#undef USE_ENVMAP
#include <common>
${INSTANCE}${grove?PULL+pulled(FADE_VERTEX+FOLD)+SHARE:FADE_VERTEX+FOLD}${SWAY}${AMBIENT}${SEASON}
${grove?'varying vec2 vNeedle;':'attribute vec4 vegData;'}
${twigs?'uniform float uPixel;\nvarying float vWire;\n'+WIRE:''}uniform vec3 uSun;
uniform float uAnimate;
uniform vec3 uCrop;
uniform float uSpread;
varying vec4 vSeason;
varying vec3 vLeafUv;
varying vec4 vLeaf;
varying vec3 vTone;
varying vec3 vIrradiance;
${field?'varying float vFieldVisibility;':''}`,
      '#include <beginnormal_vertex>':`${grove?PLACE_GROVE:PLACE}
vec3 objectNormal=normal/max(iScale.xyz,vec3(.05));
objectNormal.xz=vegTurn*objectNormal.xz;
objectNormal=normalize(objectNormal);`,
      '#include <begin_vertex>':`${grove?STAND_GROVE:STAND}
vLeaf=vec4(iTint.rgb*vegCropTint,vegData.w/255.);
vTone=vec3(vegData.y/255.,sin(dot(position,vec3(.9,1.3,1.1))/uSize.x*9.+iTint.w*40.),uDetail.x>0.?(1.-vegFraction)/(1.-uDetail.w):uDetail.w);
${grove?`vLeaf.rgb=!vegFlower?vLeaf.rgb*mix(vec3(1.),pullGain.rgb,vTone.z*vTone.z):vegData.x==${LAYER.herb_straps}.?vec3(.85,.95,.75):vegBloomColour(vegTree,fract(iTint.w*7.13));`:''}
vIrradiance=vegSky(objectNormal);
${field?`// Height alone cannot hide a horizontal canopy seen from above.
float rowDistance=length(uEye-transformed)/vegStretch(iScale.y);
vFieldVisibility=1.-smoothstep(.68*uRange.z,.91*uRange.w,rowDistance);`:''}`,
      '#include <project_vertex>':HIDE,
      // A tree's shadow is cast by a card through its middle: lift its own receivers to the sunny side of that card.
      '#include <worldpos_vertex>':`#include <worldpos_vertex>
#if defined(USE_SHADOWMAP)
worldPosition.xyz+=uSun*(${grove?'true':'uSpread>0.'}?${grove?'min(.35,uSize.y*.05)':'.35'}+(vegData.w>0.?${grove?'pullKind.y*(uSize.y>5.?1.:.75)':'uSpread'}*max(iScale.x,iScale.z):max(0.,(uSize.x*iScale.y*.5+iPlace.y-transformed.y)*uSun.y)):.12);
#endif`,
    });
    shader.fragmentShader=patch(shader.fragmentShader,{
      '#include <common>':`#undef USE_ENVMAP
#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
uniform sampler2DArray uSurface;
uniform vec3 uGain;
varying vec4 vSeason;
varying vec3 vLeafUv;
varying vec4 vLeaf;
varying vec3 vTone;
varying vec3 vIrradiance;
${field?'varying float vFieldVisibility;':''}
${grove?'varying vec2 vNeedle;\n'+SPRAY+LEAF_COVER:SPRAY}${LEAF_COLOUR}${SEASON}${grove?TWIG_FILL:''}${SHED}${TURN}${TWIG}${twigs?'varying float vWire;\n':''}`,
      '#include <lights_lambert_pars_fragment>':`#include <lights_lambert_pars_fragment>\nuniform float leafWet;\n${LIGHT}`,
      '#include <dithering_fragment>':'#include <dithering_fragment>'+LEAF_MARK,
      '#include <map_fragment>':twigs?TWIGS_DRAWN:`
vec3 vegUv=vec3(vLeafUv.xy,floor(vLeafUv.z+.5));
${grove?RELIEF:''}vec4 vegTexel=texture(uAlbedo,vegUv);
// (No finer than a pixel asks for, neither this nor its light: leaves read finer boil at every step of the eye.)
vec4 vegSurface=texture(uSurface,vegUv);
float vegA=${grove?`vLeaf.a>.5?vegLeafCover(vegTexel.a,vLeafUv.xy,${SQUARE},vNeedle.x,vNeedle.y):1.`:`vegCover(vegTexel.a,vLeafUv.xy,${SQUARE})`};
float vegFeet=vegFoot(vLeafUv.xy);
${grove?'if (vLeaf.a>.5) vegSurface.a=vSeason.x<.999?texture(uSurface,vegUv,-1.2).a*vegEdge(vLeafUv.xy,vNeedle.y):0.;':''}
vec2 vegOn=vLeaf.a>.5?vegShed(vegA,vegSurface.a,vegFeet,vLeafUv.xy,vSeason.x,vSeason.w):vec2(vegA,0.);
${grove?'vegOn.y=0.; // (its twigs: TWIGS_DRAWN)\n':''}diffuseColor.a=max(vegOn.x,vegOn.y);
if (diffuseColor.a<=0.) discard;
${field?`// Fade coverage into the actual ground material without blending or another pass.
float rowNoise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
if (vFieldVisibility<=rowNoise) discard;`:''}
float vegTwig=vegOn.y/(vegOn.x+vegOn.y+1e-4);
vegLeaf=vLeaf.a*(1.-vegTwig);
vegLight=vSeason.w>1.5?1.:vegKind(vSeason.z); // (a flower is as light as its colour)
// (A twig thinner than the pixel is read beside its triangle, where what runs along it runs on past its ends.)
vec2 vegTone=clamp(vTone.xy,vec2(0.,-1.),vec2(1.));
vegAo=vegTone.x;
vegIrradiance=vIrradiance;
diffuseColor.rgb=vegColour(vegTexel.rgb,vLeaf.rgb,vLeaf.a,vegAo,vegTone.y)${grove?'':'*mix(vec3(1.),uGain,vLeaf.a*vTone.z)'};
if (vLeaf.a>.5) diffuseColor.rgb=mix(vegTurn(diffuseColor.rgb,vSeason.z,vSeason.xy,vegTone.y,vSeason.w,vegAo),vegTwigTone(vSeason.z)*(.9+.2*vSeason.w),vegTwig);
else {
  if (vSeason.z>=1.) diffuseColor.rgb=vegMossy(diffuseColor.rgb);
  // Bare trunks stand a little darker against the winter sky; no bole is one tone from root to fork.
  diffuseColor.rgb*=mix(.9,1.,vSeason.x)*(1.+.13*vegTone.y)${grove?'*vegCrack':''};
${grove && tone.bark<1?`  // Hands wide, darker and lighter: damp, algae and lichen. The scan itself read coarse, and by the height over the ground: the stem's own count starts anew at every length of it.
  float vegMean=dot(textureLod(uAlbedo,vegUv,9.).rgb,vec3(.2126,.7152,.0722))+1e-3,vegStain=dot(textureLod(uAlbedo,vec3(vegUv.x+.37,dot((vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition,vec3(.07,.27,.05)),vegUv.z),4.2).rgb,vec3(.2126,.7152,.0722))/vegMean-1.;
  vegStain=clamp(vegStain*2.,-.32,.3);
  diffuseColor.rgb*=(1.+vegStain)*mix(vec3(1.),vec3(.96,1.03,.88),saturate(-vegStain*2.4));
`:''}}
vegAo=vegBareAo(vegAo,vegTwig);
if (vSeason.z<0.) diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.3,.6,.1))*vec3(2.5,2.05,1.4),-vSeason.z);
vegSticks=vegTwig*vLeaf.a;
${field?'diffuseColor.rgb*=mix(mix(vec3(1.18,1.07,1.02),vec3(1.05,.97,.92),vFieldVisibility),vec3(1.05,1.15,1.1),max(0.,-vSeason.z)); // (as light, green or dry, as the ground that stands for the crop farther off)':''}
vegThrough=diffuseColor.rgb*vegFilter(diffuseColor.rgb)*(vegLeaf*${grove?'smoothstep(.02,.18,vegSurface.b)*mix(.92,.34,vNeedle.x)':'vegSurface.b'});
${grove?`vegBury=mix(.5,saturate((vegSurface.b-.2)*1.25),vLeaf.a);
vegFine_=mix(1.,smoothstep(3.,30.,vegFeet*2.),vLeaf.a);
vegMany=max(vegFine_,.5*smoothstep(.2,.85,vTone.z));
vegGlint=mix(9.*pow(fract(vegSurface.b*7.3),8.),1.,max(vNeedle.x,smoothstep(1.5,9.,vegFeet*2.)));
// Needles stand close and every way: dark, green, without glitter, and light and shade lie on them in masses.
float vegPin=vNeedle.x*vLeaf.a;
vegGloss=1.-.65*vegPin;
// Those one stands beneath or beside show their shaded side: against the crown beyond they are the dark ones, in photographs a third of its light.
float vegClose=vLeaf.a*(1.-smoothstep(3.,10.,length(vViewPosition)));
vegGloss*=1.-.6*vegClose;diffuseColor.rgb*=1.-.35*vegClose;vegThrough*=1.-.35*vegClose;vegFine_=max(vegFine_,.6*vegPin);
diffuseColor.rgb*=mix(vec3(1.),vec3(.76,.84,1.08),vegPin);`:''}
#ifdef SEASON_LIVE
// Snow anywhere in sight (season-shade.js): the same for every pixel, so most of the year all of it is passed by.
if (rectAreaLights[6].color.x>=.5) {
  // Snow lies on what faces up (vegSnowHold: how much of it a crown keeps).
  vec3 vegAt=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
  // The derivative before the branch on the pixel (see SHED).
  float vegPx=max(length(dFdx(vegAt.xz)),length(dFdy(vegAt.xz)))*.7+1e-4,vegLie=snowOpen(vegAt);
  if (vegLie>0.) {
    float vegUp=(vec4(normalize(vNormal),0.)*viewMatrix).y;
    float vegSnow=snowCover(vegLie*vegSnowHold(vSeason.z,vegLeaf,snowFresh()),snowField(vegAt.xz+vegAt.y*.37,vegPx),vegUp,.18);
    vegSnow*=vegSnowRetention(vSeason.z,vegAo,vegUp,snowFresh());
    diffuseColor.rgb=mix(diffuseColor.rgb,snowTone(vegAt.xz,.04),vegSnow);
    vegThrough*=1.-vegSnow;
  }
}
#endif`,
      '#include <normal_fragment_begin>':twigs?'vec3 normal=normalize(vNormal);\nvec3 nonPerturbedNormal=normal;':grove?`
// Each leaf's and ridge's own tilt, in the frame of the card or bark it is on; less of it as the model thins into its atlas.
vec3 normal=normalize(vNormal);
{
  // The far card of a bush holds a few tufts (model.js boughs): each lies its own way.
  vec2 tuft=floor(vLeafUv.xy)*vLeaf.a,sway=sin(tuft.x*vec2(2.4,4.7)+tuft.y*vec2(5.3,1.9))*.6;
  normal=normalize(normal+viewMatrix[0].xyz*sway.x+viewMatrix[2].xyz*sway.y);
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),py=cross(dy,normal),px=cross(normal,dx);
  vec2 sx=dFdx(vLeafUv.xy),sy=dFdy(vLeafUv.xy);
  vec3 along=py*sx.x+px*sy.x,down=py*sx.y+px*sy.y;
  float size=max(dot(along,along),dot(down,down));
  vec2 tilt=(vegSurface.xy*2.-1.)*mix(1.25,.85-.4*vTone.z,vegLeaf);
  if (size>0.) {
    float s=inversesqrt(size);
    vec2 own=(vegSurface.xy*2.-1.)*1.7;
    // The leaf itself, as the card holds it: the crown's round is in how much of the sun comes in, not in how a leaf lies.
    vec3 flat_=cross(dx,dy);flat_*=inversesqrt(max(dot(flat_,flat_),1e-30));
    vegFace=normalize(flat_*sqrt(max(.04,1.-dot(own,own)))+(along*own.x+down*own.y)*s);
    normal=normalize(normal+(along*tilt.x+down*tilt.y)*s);
  }
}
vec3 nonPerturbedNormal=normal;`:`
// Keep the painted tilt fixed in the world as the view turns. Let the
// bent crown normal take over as the model thins into its atlas.
vec2 vegTilt=(vegSurface.xy*2.-1.)*vec2(1.,-1.)*mix(.6,.39-.17*vTone.z,vegLeaf);
vec3 normal=normalize(normalize(vNormal)+viewMatrix[0].xyz*vegTilt.x+viewMatrix[1].xyz*vegTilt.y);
vec3 nonPerturbedNormal=normal;`,
      '#include <normal_fragment_maps>':'',
      '#include <envmap_fragment>':'',
    });
  };
  material.customProgramCacheKey=()=>'vegetation-foliage-66'+(field?'-field':twigs?'-twigs':bark?'-bark':grove?'-grove':'');
  return material;
}

/** Depth-only twin, drawn first so each pixel of leaf is lit once. */
export function createFoliagePrepass({textures,uniforms,size,range,detail=new THREE.Vector4(),wind=true,grove=null}) {
  // Pushed back a hair: the colour pass then passes its depth test without bit-equal positions.
  const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,alphaToCoverage:true,polygonOffset:true,polygonOffsetFactor:.5,polygonOffsetUnits:2});
  material.name='vegetation-prepass';
  if (grove) material.defines={WOOD_LAST:'1.28'};
  const own={uAlbedo:{value:textures.albedo},uSurface:{value:textures.surface},uRange:{value:range},uSize:{value:size},uDetail:{value:detail},uAnimate:{value:wind?1:0},...grove?.uniforms};
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,own);
    shader.vertexShader=patch(shader.vertexShader,{
      '#include <common>':`#include <common>
${INSTANCE}${grove?PULL+pulled(FADE_VERTEX+FOLD)+SHARE:FADE_VERTEX+FOLD}${SWAY}${SEASON}
${grove?'varying vec2 vNeedle;':'attribute vec4 vegData;'}
uniform float uAnimate;
uniform vec3 uCrop;
varying vec4 vSeason;
varying float vLeafy;
varying vec3 vLeafUv;`,
      '#include <begin_vertex>':(grove?PLACE_GROVE+STAND_GROVE:PLACE+STAND)+'vLeafy=vegData.w/255.;',
      '#include <project_vertex>':HIDE,
    });
    shader.fragmentShader=patch(shader.fragmentShader,{
      '#include <common>':`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
uniform sampler2DArray uSurface;
uniform float uLeaf;
varying vec4 vSeason;
varying float vLeafy;
varying vec3 vLeafUv;
${grove?'varying vec2 vNeedle;\n'+SPRAY+LEAF_COVER+TWIG_FILL:SPRAY}${SHED}`,
      '#include <map_fragment>':`
vec3 vegUv=vec3(vLeafUv.xy,floor(vLeafUv.z+.5));
float vegA=${grove?`vLeafy>.5?vegLeafCover(texture(uAlbedo,vegUv).a,vLeafUv.xy,${SQUARE},vNeedle.x,vNeedle.y):1.`:`vegCover(texture(uAlbedo,vegUv).a,vLeafUv.xy,${SQUARE})`};
diffuseColor.a=vegA;
// At full leaf every species keeps every card. This branch is uniform,
// so the texture gradients stay valid during shedding.
if (uLeaf<1.) {
  float vegTwigs=${grove?'texture(uSurface,vegUv,-1.2).a*vegEdge(vLeafUv.xy,vNeedle.y)':'texture(uSurface,vegUv).a'},vegFeet=vegFoot(vLeafUv.xy);
  vec2 vegOn=vLeafy>.5 && vSeason.x<.999?vegShed(vegA,vegTwigs,vegFeet,vLeafUv.xy,vSeason.x,vSeason.w):vec2(vegA,0.);
  diffuseColor.a=${grove?'vegOn.x':'max(vegOn.x,vegOn.y)'};
}
if (diffuseColor.a<=0.) discard;`,
    });
  };
  material.customProgramCacheKey=()=>'vegetation-prepass-20'+(grove?'-grove':'');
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
vec3 transformed=position*iScale.xyz*(1.-smoothstep(${SHRUB_WHOLE}.,${SHRUB_SHADOW}.,distance(uEye,iPlace.xyz)));
transformed.xz=vegTurn*transformed.xz;
transformed+=iPlace.xyz;
vLeafUv=vec3(uv,mod(vegData.x,128.));`,
    });
    shader.fragmentShader=patch(shader.fragmentShader,{
      '#include <common>':'#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray uAlbedo;\nvarying vec3 vLeafUv;',
      '#include <map_fragment>':'if (texture(uAlbedo,vec3(vLeafUv.xy,floor(vLeafUv.z+.5))).a<.5) discard;',
    });
  };
  material.customProgramCacheKey=()=>'vegetation-depth-3';
  return material;
}

/** The shadows of bushes (grove.js): their branch cards and stems, as far on in the year as they are. */
export function createGroveDepth({textures,uniforms,grove}) {
  const material=new THREE.MeshDepthMaterial({side:THREE.DoubleSide});
  material.name='vegetation-bush-depth';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,grove.uniforms,{uAlbedo:{value:textures.albedo}});
    shader.vertexShader=patch(shader.vertexShader,{
      '#include <common>':`#include <common>\n${INSTANCE}${PULL}${SEASON}uniform vec3 uEye;\nuniform vec3 uSun;\nvarying vec3 vLeafUv;\nvarying float vLeafy;`,
      '#include <begin_vertex>':`float vegYaw=iPlace.w-floor(iPlace.w/6.2831853)*6.2831853;
mat2 vegTurn=mat2(cos(vegYaw),-sin(vegYaw),sin(vegYaw),cos(vegYaw));
int vegTree=int(floor(iPlace.w/6.2831853));
if (vegKindOf(vegTree)>${SHADOWED}) {gl_Position=vec4(2.,2.,2.,1.);return;}
vegPull(vegTree);
if ((pullFlags&16)!=0) {gl_Position=vec4(2.,2.,2.,1.);return;}
vec3 vegLook=uSun*200.;vegLook.xz=vegLook.xz*vegTurn;
vegRibbon(vegLook);
vLeafy=vegData.w/255.;
float vegOpen=vLeafy>.5?((pullFlags&4)!=0?pullKind.w:pullGain.w<.5?1.6:1.)*mix(.4,1.,vegSeason(iTint.w,uSize.x*iScale.y).x):1.;
vec3 transformed=mix(vegRoot.xyz,position,vegOpen)*iScale.xyz*(1.-smoothstep(${SHRUB_WHOLE}.,${SHRUB_SHADOW}.,distance(uEye,iPlace.xyz)));
transformed.xz=vegTurn*transformed.xz;
transformed+=iPlace.xyz;
vLeafUv=vec3(uv,mod(vegData.x,128.));`,
    });
    shader.fragmentShader=patch(shader.fragmentShader,{
      '#include <common>':'#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray uAlbedo;\nvarying vec3 vLeafUv;\nvarying float vLeafy;',
      '#include <map_fragment>':'if (vLeafy>.5 && texture(uAlbedo,vec3(vLeafUv.xy,floor(vLeafUv.z+.5))).a<.4) discard;',
    });
  };
  material.customProgramCacheKey=()=>'vegetation-bush-depth-2';
  return material;
}
/** Ranks (model.js) below this cast shadows. */
export const SHADOWED='.2';
