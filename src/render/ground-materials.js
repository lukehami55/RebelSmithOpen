// Ground and pavement kit materials. Every colour is a palette entry; a cover
// map says which kit applies where (see gen/ground/cover.js). Detail scans fade
// to each material's own mean with distance, so nothing shifts on approach.
import * as THREE from 'three';

// Linear reflectances. parched..lush for turf; one value for the rest.
const PALETTES={
  default:{lush:[.112,.142,.052],parched:[.25,.215,.115],rough:[.098,.112,.042],forest:[.062,.05,.031],soil:[.135,.1,.066],gravel:[.27,.25,.22],sand:[.43,.38,.28],crop:[.085,.125,.032]},
  desert:{lush:[.12,.148,.055],parched:[.25,.2,.12],rough:[.2,.165,.1],forest:[.16,.12,.08],soil:[.27,.19,.125],gravel:[.33,.265,.2],sand:[.44,.35,.24],crop:[.1,.13,.04]},
  southeast:{lush:[.105,.142,.048],parched:[.22,.2,.095],rough:[.09,.115,.038],forest:[.095,.06,.035],soil:[.23,.115,.066],gravel:[.28,.25,.21],sand:[.46,.41,.32],crop:[.085,.125,.03]},
  florida:{lush:[.112,.148,.05],parched:[.24,.22,.12],rough:[.1,.125,.045],forest:[.085,.07,.04],soil:[.2,.17,.12],gravel:[.34,.32,.28],sand:[.55,.5,.41],crop:[.09,.13,.035]},
  california:{lush:[.115,.145,.052],parched:[.27,.215,.11],rough:[.22,.18,.09],forest:[.09,.07,.042],soil:[.2,.15,.1],gravel:[.29,.26,.22],sand:[.45,.39,.29],crop:[.09,.125,.035]},
  northwest:{lush:[.092,.135,.046],parched:[.2,.185,.09],rough:[.075,.11,.036],forest:[.05,.044,.028],soil:[.1,.077,.052],gravel:[.23,.22,.2],sand:[.38,.35,.28],crop:[.08,.12,.032]},
  mountain:{lush:[.115,.142,.056],parched:[.245,.21,.12],rough:[.15,.145,.075],forest:[.085,.064,.04],soil:[.2,.15,.1],gravel:[.3,.27,.235],sand:[.4,.34,.25],crop:[.09,.125,.035]},
};
PALETTES.highdesert=PALETTES.desert;PALETTES.south=PALETTES.southeast;PALETTES.hawaii=PALETTES.florida;PALETTES.plains=PALETTES.mountain;
export const paletteFor=biome=>PALETTES[biome] ?? PALETTES.default;
const NAMES=['lush','parched','rough','forest','soil','gravel','sand','crop'];

const PARS=/* glsl */`
varying vec3 vGround;
uniform mediump sampler2DArray cover;
uniform vec4 coverBox; // west, north, 1/width, 1/height
uniform vec3 pal[8];   // lush parched rough forest soil gravel sand crop
uniform mediump sampler2DArray detailColor;
uniform mediump sampler2DArray detailNormal;
vec2 gDx,gDy;float gNear;
float gHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(gHash(i),gHash(i+vec2(1,0)),f.x),mix(gHash(i+vec2(0,1)),gHash(i+vec2(1,1)),f.x),f.y);}
float gFbm(vec2 p){return gNoise(p)*.55+gNoise(p*2.13+7.1)*.29+gNoise(p*4.31+3.7)*.16;}
vec4 coverAt(vec2 w,float layer){return texture(cover,vec3((w-coverBox.xy)*coverBox.zw,layer));}
// Two rotated scales of a layer, mixed by slow noise, hide the repeat. Gradients
// are explicit so a layer can be skipped where it does not show.
vec3 detail(vec2 w,float scale,float layer){
  float k=smoothstep(.36,.64,gNoise(w*.23+layer*9.));
  vec3 a=vec3(0.),b=vec3(0.);
  if (k<.99) a=textureGrad(detailColor,vec3(w/scale,layer),gDx/scale,gDy/scale).rgb;
  if (k>.01) {
    mat2 m=mat2(.809,-.588,.588,.809);
    b=textureGrad(detailColor,vec3(m*w/(scale*1.63)+.37,layer),m*gDx/(scale*1.63),m*gDy/(scale*1.63)).rgb;
  }
  vec3 c=mix(a,b,k);
  return c*c*4.;
}
vec3 detailSlope(vec2 w,float scale,float layer){return gNear>0.?textureGrad(detailNormal,vec3(w/scale,layer),gDx/scale,gDy/scale).xyz*2.-1.:vec3(0.,0.,1.);}
`;

// near: full kit finish. flatColor: the same finish averaged, used beyond its range.
const KINDS={
  ground:{range:[70,240],body:/* glsl */`
    // Break class outlines with blade-scale noise so kits interlock instead of blurring.
    vec2 j=w+(vec2(gNoise(w*1.7),gNoise(w*1.7+31.))-.5)*1.1*mix(1.,0.,f);
    vec4 A=coverAt(j,0.),B=coverAt(j,1.);
    float lushness=coverAt(w,2.).r;
    float macro=gFbm(w*.06),patchy=gFbm(w*.31+5.);
    float wet=clamp(lushness*1.15-.06+(patchy-.5)*.3,0.,1.);
    vec3 turf=mix(pal[1],pal[0],smoothstep(.05,.6,wet));
    vec3 dryTurf=mix(pal[1],pal[0],smoothstep(.3,1.,wet)*.4);
    vec3 cLawn=turf*mix(.9,1.1,macro),cDry=dryTurf*mix(.86,1.1,macro),cRough=mix(pal[2],pal[0],wet*.35)*mix(.82,1.12,patchy),cForest=pal[3]*mix(.75,1.15,patchy);
    vec3 cSoil=pal[4]*mix(.85,1.12,patchy),cGravel=pal[5]*mix(.9,1.08,patchy),cSand=pal[6]*mix(.92,1.06,macro),cCrop=pal[7];
    float total=max(.001,dot(A,vec4(1.))+dot(B,vec4(1.)));
    A/=total;B/=total;
    flatColor=cLawn*A.x+cDry*A.y+cRough*A.z+cForest*A.w+cSoil*B.x+cGravel*B.y+cSand*B.z+cCrop*B.w;
    if (f<1.) {
      vec3 blades=vec3(1.),worn=vec3(1.),litter=vec3(1.),grit=vec3(1.),grain=vec3(1.);
      if (A.x+A.y+A.z+B.w>.02) blades=detail(w,1.55,0.);
      if (A.y+A.z>.02) worn=mix(blades,detail(w,2.4,1.),.6);
      if (A.w>.02) litter=detail(w,1.7,4.);
      if (B.x+B.y>.02) grit=detail(w,1.9,2.);
      if (B.z>.02) grain=detail(w,2.2,3.);
      near=cLawn*blades*A.x+cDry*worn*A.y+cRough*worn*A.z+cForest*litter*A.w+cSoil*grit*B.x+cGravel*grit*B.y+cSand*grain*B.z+cCrop*blades*B.w;
      slope=detailSlope(w,1.55,0.)*(A.x+A.y+A.z+B.w)+detailSlope(w,1.9,2.)*(A.w+B.x+B.y+B.z);
    }`},
  street:{range:[90,300],body:/* glsl */`
    float age=coverAt(w,2.).g,drift=gFbm(w*.035);
    float tone=mix(.05,.125,smoothstep(.1,.9,age))*mix(.92,1.08,drift);
    flatColor=vec3(1.,.985,.955)*tone;
    if (f<1.) {
      near=flatColor*detail(w,1.15,5.)*mix(.92,1.08,gFbm(w*2.3))*mix(.93,1.05,gFbm(w*.31+11.));
      slope=detailSlope(w,1.15,5.)*vec3(.55,.55,1.);
    }`},
  lot:{range:[90,300],body:/* glsl */`
    float age=coverAt(w,2.).g,drift=gFbm(w*.045+5.);
    float tone=mix(.058,.15,smoothstep(.1,.9,age))*mix(.9,1.1,drift);
    flatColor=vec3(1.,.985,.96)*tone;
    if (f<1.) {
      near=flatColor*detail(w,1.2,5.)*mix(.88,1.08,smoothstep(.25,.75,gFbm(w*.27+3.)));
      slope=detailSlope(w,1.2,5.)*vec3(.55,.55,1.);
    }`},
  driveAsphalt:{range:[80,260],body:/* glsl */`
    flatColor=vec3(1.,.985,.96)*mix(.07,.1,gFbm(w*.06))*mix(.94,1.05,gFbm(w*.5));
    if (f<1.) {near=flatColor*detail(w,1.1,5.);slope=detailSlope(w,1.1,5.)*vec3(.5,.5,1.);}`},
  driveConcrete:{range:[80,260],body:/* glsl */`
    flatColor=vec3(1.,.98,.94)*mix(.31,.4,gFbm(w*.06))*mix(.94,1.04,gFbm(w*.5));
    if (f<1.) {near=flatColor*mix(vec3(1.),detail(w,2.4,6.),.85);slope=detailSlope(w,2.4,6.)*vec3(.4,.4,1.);}`},
  concrete:{range:[70,240],body:/* glsl */`
    float tone=mix(.36,.46,gFbm(w*.12));
    flatColor=vec3(1.,.975,.93)*tone;
    if (f<1.) {
      near=flatColor*mix(.94,1.04,gFbm(w*1.7))*mix(vec3(1.),detail(w,2.2,6.),.8);
      slope=detailSlope(w,2.2,6.)*vec3(.4,.4,1.);
    }`},
  gutter:{range:[60,200],body:/* glsl */`
    flatColor=vec3(1.,.975,.93)*mix(.26,.33,gFbm(w*.2));
    if (f<1.) {
      near=flatColor*mix(.92,1.05,gFbm(w*2.1))*mix(vec3(1.),detail(w,2.,6.),.8);
      slope=detailSlope(w,2.,6.)*vec3(.4,.4,1.);
    }`},
  trail:{range:[60,200],body:/* glsl */`
    flatColor=vec3(1.,.985,.96)*mix(.075,.115,gFbm(w*.1+4.));
    if (f<1.) {near=flatColor*detail(w,1.1,5.);slope=detailSlope(w,1.1,5.)*vec3(.6,.6,1.);}`},
  bed:{range:[60,200],body:/* glsl */`
    flatColor=vec3(.06,.062,.045);
    if (f<1.) near=flatColor*detail(w,2.,2.);`},
};
// Kinds whose finish does not depend on a tile's cover map share one material.
const FIXED=new Set(['concrete','gutter','trail','bed','driveAsphalt','driveConcrete']);

const fragment=kind=>/* glsl */`
  {
    vec2 w=vGround.xz;
    float range=length(vViewPosition),f=smoothstep(${KINDS[kind].range.map(v=>v.toFixed(1)).join(',')},range);
    gDx=dFdx(w);gDy=dFdy(w);gNear=1.-smoothstep(14.,60.,range);
    vec3 near=vec3(.2),flatColor=vec3(.2),slope=vec3(0.,0.,1.);
    ${KINDS[kind].body}
    diffuseColor.rgb*=f<1.?mix(near,flatColor,f):flatColor;
    groundSlope=slope.xy*gNear;
  }
`;

export function groundProgram(program,kind) {
  program.vertexShader=program.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGround;')
    .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvGround=(modelMatrix*vec4(transformed,1.)).xyz;');
  program.fragmentShader=program.fragmentShader.replace('#include <common>',`#include <common>\n${PARS}\nvec2 groundSlope=vec2(0.);`)
    .replace('#include <map_fragment>',fragment(kind))
    .replace('#include <normal_fragment_maps>',`
      {
        vec3 tx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),tz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);
        normal=normalize(normal+(tx*groundSlope.x-tz*groundSlope.y)*.55);
      }`);
}

/** source: {key, cover: texture|null, bounds} of the tile; null for fixed kinds. */
export function createGroundMaterials(textures) {
  const cache=new Map();
  const blank=new THREE.DataArrayTexture(new Uint8Array([255,0,0,0, 0,0,0,0, 150,110,0,0]),1,1,3);
  blank.needsUpdate=true;
  const shared={detailColor:{value:textures.color},detailNormal:{value:textures.normal},pal:{value:NAMES.map(()=>new THREE.Vector3())}};
  function build(kind,source) {
    const uniforms={...shared,cover:{value:source?.cover ?? blank},
      coverBox:{value:source?new THREE.Vector4(source.bounds[0],source.bounds[1],1/(source.bounds[2]-source.bounds[0]),1/(source.bounds[3]-source.bounds[1])):new THREE.Vector4(0,0,1,1)}};
    const material=new THREE.MeshLambertMaterial();
    if (kind==='curb') {material.polygonOffset=true;material.polygonOffsetFactor=-1;material.polygonOffsetUnits=-2;}
    const shader=kind==='curb' || kind==='sidewalk'?'concrete':kind==='deck'?'street':kind;
    material.onBeforeCompile=program=>{Object.assign(program.uniforms,uniforms);groundProgram(program,shader);};
    material.customProgramCacheKey=()=>`ground:${shader}`;
    material.name=`ground.${kind}`;
    return material;
  }
  const paint=new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});
  paint.onBeforeCompile=program=>{
    program.vertexShader=program.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGround;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvGround=(modelMatrix*vec4(transformed,1.)).xyz;');
    program.fragmentShader=program.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vGround;
      float pHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float pNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pHash(i),pHash(i+vec2(1,0)),f.x),mix(pHash(i+vec2(0,1)),pHash(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      {
        float r=length(vViewPosition);
        float wear=pNoise(vGround.xz*7.)*.5+pNoise(vGround.xz*23.)*.3+pNoise(vGround.xz*.35)*.2;
        diffuseColor.a*=mix(.92,smoothstep(.16,.36,wear)*.9,1.-smoothstep(12.,45.,r));
        diffuseColor.a*=1.-smoothstep(420.,640.,r);
        diffuseColor.rgb*=.78;
      }`);
  };
  paint.customProgramCacheKey=()=>'ground:paint';
  paint.name='ground.paint';
  return {
    paint,uniforms:shared,
    /** The turf colour the shader settles to, for things that grow out of it. */
    turf(lushness,cls) {
      const p=shared.pal.value,s=(e0,e1,v)=>{const t=Math.max(0,Math.min(1,(v-e0)/(e1-e0)));return t*t*(3-2*t);};
      const wet=Math.max(0,Math.min(1,lushness*1.15-.06)),k=cls===1?s(.3,1,wet)*.4:s(.05,.6,wet),base=cls===2?p[2]:cls===3?p[3]:null;
      if (base) return [base.x,base.y,base.z].map((v,i)=>v*(cls===2?1-wet*.35:1)+(cls===2?[p[0].x,p[0].y,p[0].z][i]*wet*.35:0));
      return [p[1].x+(p[0].x-p[1].x)*k,p[1].y+(p[0].y-p[1].y)*k,p[1].z+(p[0].z-p[1].z)*k];
    },
    setRegion(biome) {const p=paletteFor(biome);NAMES.forEach((n,i)=>shared.pal.value[i].set(...p[n]));},
    get(kind,source) {
      const fixed=FIXED.has(kind) || kind==='curb' || kind==='sidewalk',key=`${kind}|${fixed?'':source?.key ?? 'none'}`;
      if (!cache.has(key)) cache.set(key,build(kind,fixed?null:source));
      return cache.get(key);
    },
    release(source) {
      for (const [key,material] of cache) if (key.endsWith(`|${source.key}`)) {material.dispose();cache.delete(key);}
    },
  };
}
