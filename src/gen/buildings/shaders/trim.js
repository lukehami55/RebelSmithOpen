// Painted, metal, concrete and timber parts. aTrim = (finish, distance at which the
// piece has dithered away). The shell's trim never discards, so it keeps early depth;
// detail trim is the same surface with the dither.
import {surfaceMaterial} from './common.js';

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
    gRough=.6;
  } else
`;
const surface=dithered=>/* glsl */`
{
  float code=floor(vTrim.x+.5);
  ${dithered?FADE:''}
  vec2 st=vec2(dot(vWPos,gT),dot(vWPos,gB));
  float px=max(fwidth(st.x),fwidth(st.y));
  float tone=1.+(bNoise(st*.7)-.5)*.05;
  gRough=.6;
  ${dithered?BALUSTERS:''}
  if (code<.5) {gRough=.58;}
  else if (code<1.5) {gRough=.42;}
  else if (code<2.5) {gRough=.34;gMetal=.75;}
  else if (code<3.5) {
    tone*=1.+(bNoise(st*2.3)-.5)*.14+((px<.02?bNoise(st*31.):.5)-.5)*.14;
    gRough=.93;
  } else if (code<4.5) {                           // boards
    float x=abs(gN.y)>.9?dot(vWPos,vec3(.6,0.,.8)):st.y,w=fwidth(x),b=x/.14;
    tone*=1.-bLine(b,.06,w/.14)*.5;
    tone*=1.+(bHash(vec2(floor(b),3.))-.5)*.2;
    tone*=1.+((px<.02?bNoise(vec2(dot(vWPos,vec3(1.,1.,.7))*2.,x*60.)):.5)-.5)*.2;
    gRough=.85;
  } else if (code<5.5) {gRough=.8;}
  else if (code<6.5) {gRough=.1;gF0=.08;}
  else if (code<7.5) {gEmissive=vTone*uNight*2.2;gRough=.4;}
  else if (code>8.5) {gEmissive=vTone*uNight*.85;gRough=.4;}   // sign cabinet
  // Undersides are lit by the ground in front of them, which no probe here records.
  diffuseColor.rgb=min(vTone*tone*mix(1.,2.6,smoothstep(-.35,-.95,gN.y)),vec3(.95));
}
`;
const make=(name,dithered)=>uniforms=>surfaceMaterial(name,{uniforms,options:{polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-5},
  vertexPars:'attribute vec2 aTrim;\nvarying vec2 vTrim;\n',vertexMain:'vTrim=aTrim;\n',surface:surface(dithered),pars:'varying vec2 vTrim;\n'});
export const trimMaterial=make('trim',false);
export const detailMaterial=make('detail',true);

/** Instanced parts: per-vertex colour times instance tint, dithered by size and collapsed once gone. */
export function propMaterial(name,uniforms,fade) {
  return surfaceMaterial('prop-'+name,{uniforms:{...uniforms,uFade:{value:fade}},pars:'uniform float uFade;\n',vertexPars:'uniform float uFade;\n',
    vertexMain:`#ifdef USE_INSTANCING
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
  float n=bNoise(vWPos.xz*3.+vWPos.y*5.);
  diffuseColor.rgb=vTone*(.95+.1*n);
  gRough=.5;gMetal=.1;
  gEmissive=step(1.2,vTone.r+vTone.g)*step(vTone.b,vTone.g*.86)*vTone*uNight*2.;
}`});
}
