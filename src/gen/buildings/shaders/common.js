// Shared shader scaffolding. Each material is a MeshStandardMaterial whose surface
// is computed in metres, so lights, shadows, fog and environment stay three's own.
import * as THREE from 'three';
import {seasonal} from '../../../render/season-shade.js';
import {localUniforms} from '../../../render/local-sky.js';
import {UNEVEN} from '../../../render/uneven.js';
import {lookKey,relook} from '../../../render/surface-look.js';
import {SHADE} from '../../../render/sky-shade.js';
import {look,tone} from '../../../core/look.js';
import {paneUniforms} from '../../../render/panes.js';
import {LAMP_HOURS} from '../../../render/lamp-hours.js';

export const BUILDING_HASH=/* glsl */`
float bHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}`;
export const NOISE=/* glsl */`
${BUILDING_HASH}
// Value noise from one bilinear fetch of a table of random bytes.
uniform sampler2D uBldgNoise;
float bNoise(vec2 p) {
  vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return textureLod(uBldgNoise,(i+f+.5)/256.,0.).r;
}
// Box filtered band [a,b].
float bBand(float x,float a,float b,float w) {
  w=max(w,1e-5);
  return clamp((x-a)/w+.5,0.,1.)-clamp((x-b)/w+.5,0.,1.);
}
// Filtered periodic line: 1 inside width t of each integer boundary.
float bLine(float x,float t,float w) {
  float s=fract(x+.5)-.5;
  return mix(bBand(s,-t*.5,t*.5,w),t,smoothstep(.35,.75,w));
}
// Filtered band [a,b] of a unit period; stays alias free while it fades to its mean.
float bStripe(float x,float a,float b,float w) {
  float f=fract(x);
  float c=bBand(f,a,b,w)+bBand(f,a-1.,b-1.,w)+bBand(f,a+1.,b+1.,w);
  return mix(c,b-a,smoothstep(.35,.8,w));
}
${UNEVEN('bNoise')}
// Stable per-pixel threshold for distance dithering.
float bDither(vec2 p) {return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}
`;

const VERT_PARS='varying vec3 vWPos;\nvarying vec3 vWNrm;\nvarying vec3 vTone;\n';
const VERT_SET='vWPos=(modelMatrix*vec4(transformed,1.)).xyz;\nvWNrm=normalize(mat3(modelMatrix)*objectNormal);\nvTone=color*color;\n';

let noise=null;
function noiseTable() {
  if (noise) return noise;
  const data=new Uint8Array(256*256);
  let s=0x9e3779b9;
  for (let i=0;i<data.length;i++) {s=Math.imul(s^s>>>15,0x2c1b3c6d);s=Math.imul(s^s>>>12,0x297a2d39)+0x6d2b79f5|0;data[i]=(s^s>>>15)>>>0&255;}
  noise=new THREE.DataTexture(data,256,256,THREE.RedFormat);
  noise.wrapS=noise.wrapT=THREE.RepeatWrapping;noise.magFilter=noise.minFilter=THREE.LinearFilter;noise.needsUpdate=true;
  return noise;
}

// Shared by individual openings, facade grids and distant shells. A tenant's
// rooms dim together over a few minutes. Midnight is inside the quiet period.
export const WINDOW_LIGHT=/* glsl */`
uniform float uHour;
// At dusk one household after another puts a light on. who: 0..1, steady for a room.
float duskLight(float who,float night) {
  float from=.06+.5*fract(who*7.31);
  return smoothstep(from,from+.05,night)*mix(.75,1.,night);
}
float tenantLight(float tenant,bool home) {
  float start=(home?5.4:6.)+tenant*2.2;
  float end=(home?21.:17.)+tenant*(home?2.8:5.);
  return smoothstep(start-.18,start+.18,uHour)*(1.-smoothstep(end-.18,end+.18,uHour));
}
`;

// Projected UV overshoot as a fraction of the ray travel gives the first
// reveal face hit, including when the ray crosses both edges at a corner.
export const REVEAL=/* glsl */`
void shadeReveal(inout vec3 albedo,vec2 front,vec2 back,vec2 lo,vec2 hi) {
  vec2 over=back-clamp(back,lo,hi);
  vec2 fraction=abs(over)/max(abs(back-front),vec2(.00001));
  float inner=1.-clamp(max(fraction.x,fraction.y),0.,1.);
  vec2 side=fraction.x>fraction.y?vec2(-sign(over.x),0.):vec2(0.,-sign(over.y));
  gNm=normalize(vec3(side,.17));
  float contact=smoothstep(.52,1.,inner);
  albedo*=(.96+.12*side.y)*(1.-.16*contact);
  gAO=.92-.24*inner-.12*contact;
  gSun=1.-.36*contact;
}
`;

// Slow changes in the finish survive after individual joints disappear.
// Runoff gathers under the cap and rain splashes unevenly along the foot.
export const WEATHERING=/* glsl */`
float wallWeather(float field,float streak,float foot,float head,float px) {
  float rain=smoothstep(.48,.91,streak)*(1.-smoothstep(.18,.65,px));
  float splash=1.-smoothstep(.02,.43+.47*field,foot);
  float drip=1.-smoothstep(.04,1.15+1.8*field,head);
  return 1.014+(field-.5)*.22-rain*(.051+.105*drip)-splash*(.10+.085*rain);
}
`;

// Shared by shop glazing, its threshold and the lamp in the head frame.
// The low byte identifies the suite, the next bit marks a dining room.
export const SHOP_LIGHT=/* glsl */`
float shopTrade(float id) {return bHash(vec2(mod(id,256.),71.));}
float shopLight(float id,float trade) {
  float shift=id>=256.?tenantLight(trade,true):tenantLight(.36+.64*trade,false);
  return mix(.07+.17*step(.74,trade),.89,shift);
}
`;

// Ground reflected daylight on the first few floors. Weight by the
// existing probe and occlusion, taper where direct sun already reaches
// the wall. No emissive floor in dark rooms, no extra sky lookup.
const WALL_BOUNCE=/* glsl */`
if (vUV2.y<13. && gRough>.45 && uNight<1. && !streetLit()) {
  float shade=1.-smoothstep(.01,.25,reflectedLight.directDiffuse.g);
  float bounce=shade*(1.-uNight)*(1.-smoothstep(2.,13.,vUV2.y))*smoothstep(.45,.68,gRough);
  reflectedLight.indirectDiffuse*=1.+bounce*vec3(.17,.105,.038);
}
`;

/** layout: {vertexPars, vertexMain, pars, surface, lit} GLSL pieces. `surface` sets the g* globals. */
export function surfaceMaterial(name,{vertexPars='',vertexMain='',pars='',surface,afterLights='',options={},uniforms={}}) {
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,...options});
  m.name=name;
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,localUniforms,paneUniforms,{uBldgNoise:{value:noiseTable()}});
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\n'+VERT_PARS+vertexPars)
      .replace('#include <color_vertex>','')
      .replace('#include <color_pars_vertex>','')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+VERT_SET+vertexMain);
    // three declares the colour attribute in its prefix when vertexColors is on.
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <color_pars_fragment>',`varying vec3 vWPos;\nvarying vec3 vWNrm;\nvarying vec3 vTone;
float gRough,gMetal,gAO,gSun,gF0;
vec3 gEmissive,gT,gB,gN,gNm;
uniform float uNight;
uniform vec4 uAnchor; // world.xz*xy+zw: fixed on the Earth (render/anchor.js)
// Pale walls under the street camera (core/look.js TONES); brick and dark paint are as they were.
vec3 painted(vec3 c) {return c${tone.paint===1?'':`*mix(1.,${tone.paint.toFixed(3)},smoothstep(.1,.4,dot(c,vec3(.2126,.7152,.0722))))`};}
${LAMP_HOURS}
${NOISE}`)
      .replace('#include <lights_pars_begin>',`#include <lights_pars_begin>
${pars}`)
      .replace('#include <color_fragment>',`
gRough=.8;gMetal=0.;gAO=1.;gSun=1.;gF0=.04;gEmissive=vec3(0.);gNm=vec3(0.,0.,1.);
gN=normalize(vWNrm);
#ifdef DOUBLE_SIDED
if (!gl_FrontFacing) gN=-gN;
#endif
gT=abs(gN.y)>.97?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),gN));
gB=cross(gN,gT);
diffuseColor.rgb=vTone;
${surface}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRough;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=gMetal;')
      .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(normalize(gT*gNm.x+gB*gNm.y+gN*gNm.z),0.)).xyz);')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gEmissive;')
      .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
material.specularColor=vec3(gF0);
material.specularColorBlended=mix(vec3(gF0),diffuseColor.rgb,metalnessFactor);`)
      // Rough surfaces take the probe's light as their reflection; only glass, metal and paint look at the sky map.
      .replace('#include <lights_fragment_maps>',`if (gRough>.45 && gMetal<.3) {
#if defined( RE_IndirectSpecular )
  radiance+=irradiance*RECIPROCAL_PI;
#endif
} else {
#include <lights_fragment_maps>
}`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
reflectedLight.directDiffuse*=gSun;reflectedLight.directSpecular*=gSun;
reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=gAO;
${name==='wall' || name==='facade'?WALL_BOUNCE:''}
${look.has('shade')?SHADE:''}// (What a room gets of the day is read next: it must know of the hidden sky.)
${afterLights}`);
    relook(shader,'bldg.'+name);
  };
  seasonal(m,name==='roof' || name==='far'?'roof':/^(trim|detail|prop)/.test(name)?'thing':'wall');
  const key='bldg-'+name+'-10';
  m.customProgramCacheKey=()=>key+lookKey();
  return m;
}
/** ?look=walls: where boards and shingles overlap, the edge above throws a shadow as long as the sun is high, and none on a dull day; what is left then is
 *  the thin dark of the joint. A line as dark in shade as in sun is what makes a drawing of a wall. thick: metres the edge stands out, e: one course. */
export const LAPS=look.has('walls');
export const LAP=/* glsl */`
float lapShade(float y,float e,float thick,float w) {
#if NUM_DIR_LIGHTS > 0
  vec3 l=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;
  return bStripe(y,.99-clamp(thick*max(0.,dot(l,gB))/max(.08,dot(l,gN))/e,0.,.6),.99,w);
#else
  return 0.;
#endif
}
`;
export const SUN_LOCAL=/* glsl */`
// Direction to the sun in the wall's frame, or straight out when there is none.
vec3 sunLocal() {
#if NUM_DIR_LIGHTS > 0
  vec3 l=normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz);
  return vec3(dot(l,gT),dot(l,gB),dot(l,gN));
#else
  return vec3(0.,0.,1.);
#endif
}
`;
