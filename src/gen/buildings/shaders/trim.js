// Painted, metal, concrete and timber parts. aTrim = (finish, distance at which the
// piece has dithered away). The shell's trim never discards, so it keeps early depth;
// detail trim is the same surface with the dither.
import {GLASS_OUTSIDE} from './opening.js';
import {PANES} from '../../../render/panes.js';
import {tone} from '../../../core/look.js';
import {BRICK,MOTTLE,surfaceMaterial,WINDOW_LIGHT,SHOP_LIGHT} from './common.js';

const FADE=/* glsl */`
  {
    float k=1.-smoothstep(vTrim.y*.68,vTrim.y*.98,distance(vWPos,cameraPosition));
    if (k<1. && k<=bDither(gl_FragCoord.xy)) discard;
  }
`;
const BALUSTERS=/* glsl */`
  if (code>7.5 && code<8.5) {                      // 13 cm apart, cut out of a panel
    float s=st.x/.13;
    if (bStripe(s,.375,.625,fwidth(s))<=bDither(gl_FragCoord.xy+17.)) discard;
    // A spindle has a light-facing edge and a narrow return toward the rail.
    float phase=fract(s),resolved=1.-smoothstep(.12,.48,fwidth(s));
    tone*=1.-resolved*.22*bBand(phase,.58,.625,fwidth(s));
    gNm.x=resolved*.28*(bBand(phase,.375,.41,fwidth(s))-bBand(phase,.59,.625,fwidth(s)));
    gRough=.6;
  } else
`;
const surface=dithered=>/* glsl */`
{
  float code=floor(vTrim.x+.5);
  ${dithered?FADE:''}
  vec2 st=vec2(dot(vWPos,gT),dot(vWPos,gB));
  float px=max(fwidth(st.x),fwidth(st.y));
  float wear=bNoise(st*.7)-.5;
  float tone=1.+wear*.085;
  gRough=.6;
  ${dithered?BALUSTERS:''}
  if (code<-.5) {
    // Negative detail codes carry the same suite as the doorway. A
    // head lamp and a small pool of warm light on its paved landing.
    float id=mod(-code-1.,512.),trade=shopTrade(id);
    bool lamp=code< -512.;
    gEmissive=vTone*vec3(1.,.83,.59)*uNight*shopLight(id,trade)*(lamp?1.55:.145);
    gRough=lamp?.4:.89;
  } else if (code<.5) {gRough=.58+.09*wear;}
  else if (code<1.5) {gRough=.40+.09*wear;}
  else if (code<2.5) {gRough=.34+.14*wear;gMetal=.75;}
  else if (code<3.5) {
    ${tone.concrete===1?'':`tone*=${(1-.55*(1-tone.concrete)).toFixed(3)}; // steps and sills are of the same years as the walk that leads to them
    `}tone*=1.+(bNoise(st*2.3)-.5)*${PANES?'.24':'.14'}+(px<.02?(bNoise(st*31.)-.5)*(1.-smoothstep(.008,.02,px)):0.)*.14;
    gRough=.93;
  } else if (code<4.5) {                           // boards
    float x=abs(gN.y)>.9?dot(vWPos,vec3(.6,0.,.8)):st.y,w=fwidth(x),b=x/.14;
    tone*=1.-bLine(b,.06,w/.14)*.5;
    tone*=1.+(bHash(vec2(floor(b),3.))-.5)*.2;
    tone*=1.+(px<.02?(bNoise(vec2(dot(vWPos,vec3(1.,1.,.7))*2.,x*60.))-.5)*(1.-smoothstep(.006,.02,px)):0.)*.2;
    gRough=.85;
  } else if (code<5.5) {
    gRough=.8;
    if (vTrim.y==110. && gN.y>.96 && px<.035) {
      vec2 fibre=vec2(st.x*155.+st.y*57.,st.y*88.);
      float coarse=bNoise(st*48.),fine=bNoise(fibre);
      tone*=1.+.65*(coarse-.5)+.95*(fine-.5)*(1.-smoothstep(.004,.025,px));
      gRough=.97;
    }
  }
  else if (code<6.5) {
    vec3 viewRay=normalize(vWPos-cameraPosition);
    float fresnel=${PANES?'.12':'.082'}+.85*pow(1.-clamp(-dot(viewRay,gN),0.,1.),5.);
    gEmissive=glassOutside(reflect(viewRay,gN),vec2(0.),0.)*fresnel+vTone*${PANES?'.03':'.06'}*(1.-uNight);
    tone=0.;gF0=0.;gRough=.82;
  }
  else if (code<7.5) {gEmissive=vTone*uNight*1.5;gRough=.4;}
  else if (code>11.5) {                            // a line of chairs, half a metre each
    float x=st.x/.5,w=fwidth(x),k=1.-smoothstep(.25,.6,w);
    diffuseColor.rgb=vTone*(1.-bLine(x,.13,w)*.75*k)*(1.+(bHash(vec2(floor(x),floor(vWPos.y*2.3)))-.5)*.13*k);
    gNm.x=(fract(x)-.5)*.3*k;gRough=.52;
  }
  else if (code>9.5) {                             // brickwork: flat courses, or one course on end (heads and sills)
    bool flatTop=abs(gN.y)>.9,onEnd=code>10.5;
    vec2 size=onEnd?vec2(.0762,.24):vec2(.213,.0762),q=vec2(st.x+(onEnd?0.:size.x*.5*mod(floor(st.y/size.y),2.)),st.y)/size,fw=fwidth(st)/size;
    float keep=flatTop?0.:1.-smoothstep(.2,.6,max(fw.x,fw.y));
${PANES?`    if (flatTop) diffuseColor.rgb=vTone;
    else if (onEnd) {
      float k=1.-smoothstep(.6,1.4,fw.x),j=bLine(q.x,.0105/size.x,fw.x);
      diffuseColor.rgb=mix(max(vTone*.3,(vTone-.055)/.87)*mix(vec3(1.),brickFace(floor(q),.37,.4,.04),k),vec3(.40,.36,.30),j);
    } else {
      float mj,sunk;
      diffuseColor.rgb=brickwork(brickLie(st,px,.37),fwidth(st),vTone,.37,mj,sunk);gSun*=1.-.85*sunk;
    }
`:`    float joint=max(bLine(q.x,.0105/size.x,fw.x),onEnd?0.:bLine(q.y,.0105/size.y,fw.y))*(flatTop?0.:1.);
    tone*=1.+(bHash(floor(q)+3.)-.5)*.46*keep;
    diffuseColor.rgb=mix(vTone,vec3(.36,.34,.31),joint*.7);
    tone*=1.+(px<.03?(bNoise(st*38.)-.5)*(1.-smoothstep(.012,.03,px)):0.)*.2;
`}    if (!flatTop) tone*=brickMottle(st,px,.37);
    gRough=.9;
  }
  else if (code>8.5) {gEmissive=vTone*uNight*.42;gRough=.4;}   // sign cabinet
  // Undersides are lit by the ground in front of them, which no probe here records.
  diffuseColor.rgb=min((code>9.5?diffuseColor.rgb:${PANES?'code>-.5 && code<1.5?painted(vTone):vTone':'vTone'})*tone*mix(1.,2.18,smoothstep(.35,.95,-gN.y)),vec3(.95));
}
`;
const make=(name,dithered)=>uniforms=>surfaceMaterial(name,{uniforms,options:{polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-5},
  vertexPars:'attribute vec2 aTrim;\nvarying vec2 vTrim;\n',vertexMain:'vTrim=aTrim;\n',surface:surface(dithered),pars:'varying vec2 vTrim;\n'+MOTTLE+(PANES?BRICK:'')+GLASS_OUTSIDE+WINDOW_LIGHT+SHOP_LIGHT});
export const trimMaterial=make('trim',false);
export const detailMaterial=make('detail',true);

/** Instanced parts: per-vertex colour times instance tint, dithered by size and collapsed once gone. */
export function propMaterial(name,uniforms,fade) {
  // One program for every size: they differ only by the uFade uniform.
  return Object.assign(surfaceMaterial('prop-'+name,{uniforms:{...uniforms,uFade:{value:fade}},pars:'uniform float uFade;\nvarying vec3 vPartPos;\n',vertexPars:'uniform float uFade;\nvarying vec3 vPartPos;\n',
    vertexMain:`vPartPos=position;\n#ifdef USE_INSTANCING
vWPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
vWNrm=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
// Every vertex of an instance takes the same decision.
if (distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,cameraPosition)>uFade+6.) transformed=vec3(0.);
#endif
#ifdef USE_INSTANCING_COLOR
vTone*=instanceColor;
#endif
`,
    surface:/* glsl */`
{
  float k=1.-smoothstep(uFade*.68,uFade*.98,distance(vWPos,cameraPosition));
  if (k<1. && k<=bDither(gl_FragCoord.xy)) discard;
  float n=bNoise((vWPos.xz*uAnchor.xy+uAnchor.zw)*3.+vWPos.y*5.);
  diffuseColor.rgb=vTone*(.95+.1*n);
  gRough=.5;gMetal=.1;
  gEmissive=step(1.2,vTone.r+vTone.g)*step(vTone.b,vTone.g*.86)*vTone*uNight*2.;
  if (uFade<=120. && vTone.r+vTone.g>1.2 && vTone.b<vTone.g*.86) {
    float across=abs(vPartPos.x)>.062?vPartPos.z-.1075:vPartPos.x;
    float bulb=exp(-dot(vec2(across*29.,(vPartPos.y+.022)*15.),vec2(across*29.,(vPartPos.y+.022)*15.)));
    float socket=smoothstep(.044,.059,vPartPos.y);
    diffuseColor.rgb*=.72+.27*bulb-.18*socket;
    gEmissive=vTone*vec3(1.,.81,.55)*lampOn(lampTurn(vWPos.xz),uNight)*(.65+2.15*bulb);
    gRough=.23;
  }
}`}),{customProgramCacheKey:()=>'bldg-prop-8'});
}

/** Entrance light on a material whose packets may carry aPorchBulb (see ../porch-light.js). Applied once, at creation. */
export function porchLit(material) {
  const previous=material.onBeforeCompile,oldKey=material.customProgramCacheKey.bind(material);
  material.defaultAttributeValues={...material.defaultAttributeValues,aPorchBulb:[0,0,0]};
  material.customProgramCacheKey=()=>oldKey()+'-porch';
  material.onBeforeCompile=(shader,renderer)=>{
    previous.call(material,shader,renderer);
    shader.vertexShader='attribute vec3 aPorchBulb; varying vec3 vPorchBulb;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPorchBulb=aPorchBulb;');
    shader.fragmentShader='varying vec3 vPorchBulb;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      if (uNight>.001 && any(notEqual(vPorchBulb,vec3(0.)))) {
        vec3 delta=vPorchBulb-vWPos;
        float r2=dot(delta,delta);
        float face=max(0.,dot(gN,delta)+.14)*inversesqrt(.14+r2);
        float pool=(1.-smoothstep(3.,10.,r2))*face/(.31+r2);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.66,.37)*(1.05*lampOn(lampTurn(vPorchBulb.xz),uNight)*pool);
      }`);
  };
  return material;
}
