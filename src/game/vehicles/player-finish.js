// What the player's own car is finished with, seen from 3 to 8 m all the time: a clear lacquer that mirrors the street sharply (the same
// street traffic mirrors: skin-shader.js), panes that do, beads of rain, carbon cloth under lacquer. GLSL for player-car.js, which
// hands over vWearAt (metres in the car's own axes, up from the road), vFacing (car to world), uDamp and the material.
import {CAR} from '../physics/car.js';

/** Before STREET_MIRROR: the names it reads, as this car has them. */
export const MIRROR_PARS=/* glsl */`
uniform float uRain;varying mat3 vFacing;
float vDist=6.;const vec4 uCabinA=vec4(.98,0.,0.,0.);
#define vAt vWearAt
`;

// The sun and the open sky, as traffic reads them (SKIN_EMISSIVE).
const LIGHT=/* glsl */`
  vec3 here=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz,sunny=vec3(0.),sun=vec3(0.);float slide=(here.x+here.z)*.031;vDist=length(vViewPosition);
  vec3 dome=textureCubeUV(envMap,envMapRotation*vec3(0.,1.,0.),1.).rgb;
  #if NUM_DIR_LIGHTS > 0
  sun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);sunny=directionalLights[0].color*max(0.,sun.y)*.318;
  #endif
`;
/** After the environment has been read: what the lacquer and the paint under it mirror is the street, not the bare sky; low down little light comes. */
export const LACQUER=/* glsl */`
#if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV) && !defined(FLIP_SIDED)
{
  ${LIGHT}
  vec3 deep=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix),to=deep;
  #ifdef USE_CLEARCOAT
  to=inverseTransformDirection(reflect(-geometryViewDir,geometryClearcoatNormal),viewMatrix);
  #endif
  skyline=skylineOf(here,to);
  if (streetLit()) {
    #if defined(USE_CLEARCOAT) && NUM_RECT_AREA_LIGHTS > 9
    clearcoatRadiance+=nightOf(to,streetAbout.rgb,slide);
    #endif
  } else {
    #ifdef USE_CLEARCOAT
    clearcoatRadiance=mirrorOf(to,textureCubeUV(envMap,envMapRotation*to,.03).rgb,dome,sunny,sun,slide,0.)*envMapIntensity;
    #endif
    radiance=mirrorOf(deep,radiance/envMapIntensity,dome,sunny,sun,slide,1.)*envMapIntensity;
  }
  // Low down a level look meets the kerb, the next car and the road in this one's shade, not the houses behind them.
  float foot=1.-smoothstep(.14,.52,vWearAt.y);
  #ifdef USE_CLEARCOAT
  clearcoatRadiance*=1.-.8*foot*(1.-smoothstep(.05,.45,to.y));
  #endif
  radiance*=1.-.8*foot*(1.-smoothstep(.05,.45,deep.y));
  float up=inverseTransformDirection(geometryNormal,viewMatrix).y;
  irradiance*=1.-.6*(1.-smoothstep(-.1,.75,up))*(1.-smoothstep(.10,.80,vWearAt.y));
}
#endif`;
export const PANE_MIRROR=/* glsl */`
#if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV) && !defined(FLIP_SIDED)
{
  ${LIGHT}
  vec3 to=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);skyline=skylineOf(here,to);
  #if NUM_RECT_AREA_LIGHTS > 9
  if (streetLit()) radiance+=nightOf(to,streetAbout.rgb,slide);
  else
  #endif
  radiance=aroundOf(to,textureCubeUV(envMap,envMapRotation*to,.03).rgb,dome+sunny,slide)*envMapIntensity;
}
#endif`;

/** Beads of water: a bed of cells, a round drop in some of them. -> how the surface leans in the plane, and how much of it is drop. */
export const DROPS=/* glsl */`
vec3 beads(vec2 p,float size,float fill,float px) {
  float seen=1.-smoothstep(size*.10,size*.30,px);if (seen<=0.) return vec3(0.);
  vec2 g=p/size,k=floor(g);vec4 h=fract(sin(vec4(dot(k,vec2(127.1,311.7)),dot(k,vec2(269.5,183.3)),dot(k,vec2(419.2,371.9)),dot(k,vec2(83.7,57.1))))*43758.5453);
  if (h.z>fill) return vec3(0.);
  float r=.16+.26*h.w*h.w;vec2 d=(g-k-r-h.xy*(1.-2.*r))/r;float l=dot(d,d),in_=1.-smoothstep(.75,1.05,l);
  return vec3(d*in_,in_)*seen;
}
`;
/** How long ago a blade went over a point of the glass, as the share of the drops that lie there again (wipers.js). */
export const WIPED=/* glsl */`
uniform vec4 uWipe;uniform vec4 uArms[4];
float wiped(vec3 p) {
  float ago=1e3;
  for (int i=0;i<2;i++) {
    vec4 arm=uArms[i*2],to=uArms[i*2+1];if (to.x<=0.) continue; // hinge x, z, first angle, sweep; foreshortening
    vec2 q=vec2(arm.x-p.x,(arm.y-p.z)/to.x);float r=length(q),a=(atan(q.y,q.x)-arm.z)/arm.w;
    if (r<.09||r>.65||a<0.||a>1.) continue;
    float u=acos(1.-2.*a)/3.14159; // the crank is slow at both ends
    ago=min(ago,min(mod(uWipe.x-u,uWipe.y),mod(uWipe.x-2.+u,uWipe.y)));
  }
  return ago>=1e3?1.:smoothstep(.02,4.5,ago*uWipe.z);
}
`;
export const dropsOn=glass=>/* glsl */`
{
  float wet=${glass?'uWipe.w*wiped(vWearAt)':'smoothstep(.12,.6,max(uRain,uDamp))'},px=length(fwidth(vWearAt))*.6;
  if (wet>0. && px<.02) {
    vec3 n=normalize(inverseTransformDirection(normal,viewMatrix)*vFacing),a,b;vec2 p;
    if (${glass?'abs(n.y)>.3':'n.y>.5'}) {p=vWearAt.xz${glass?'*vec2(1.,.5)':''};a=vec3(1.,0.,0.);b=vec3(0.,0.,1.);}
    else if (abs(n.x)>abs(n.z)) {p=vWearAt.zy*vec2(1.,.72);a=vec3(0.,0.,1.);b=vec3(0.,1.,0.);}
    else {p=vWearAt.xy*vec2(1.,.72);a=vec3(1.,0.,0.);b=vec3(0.,1.,0.);}
    float top=smoothstep(-.1,.5,n.y),fill=wet*mix(.42,.8,top);
    vec3 d=beads(p,${glass?'.0075':'.011'},fill,px),e=beads(p+7.3,${glass?'.015':'.026'},fill*.55,px),c=beads(p+3.1,${glass?'.026':'.052'},fill*.22*top,px);
    vec2 lean=d.xy*(1.-e.z)*(1.-c.z)+e.xy*(1.-c.z)+c.xy*.7;float on=max(d.z,max(e.z,c.z));
    vec3 view=(viewMatrix*vec4(vFacing*(a*lean.x+b*lean.y),0.)).xyz;
    #ifdef USE_CLEARCOAT
    clearcoatNormal=normalize(clearcoatNormal+view*.62);
    #else
    normal=normalize(normal+view*.55);
    #endif
    diffuseColor.rgb*=1.-.22*on; // under a drop the paint is a shade deeper
    ${glass?`#ifdef USE_FOG
    // From the seat a drop is a small lens: it shows the street upside down, the sky at its foot.
    if (uGlow>0.) {totalEmissiveRadiance+=fogColor*on*mix(.12,1.15,smoothstep(.45,-.75,lean.y));diffuseColor.a=mix(diffuseColor.a,.5,on);}
    #endif`:''}
  }
}`;

/** Carbon cloth under lacquer, two over two: bundles of 3 mm lying along and across, each bright from another side. */
export const TWILL=/* glsl */`
{
  vec3 q=vWearAt,m=abs(normalize(cross(dFdx(vWearAt),dFdy(vWearAt))));vec2 p=(m.y>.6?q.xz:m.x>m.z?q.zy:q.xy)/.0034;p=vec2(p.x+p.y,p.y-p.x)*.7071;
  float px=length(fwidth(p)),seen=1.-smoothstep(.35,1.1,px);vec2 k=floor(p),f=fract(p)-.5;
  float along=step(1.5,mod(k.x+k.y,4.)),round_=1.-1.6*mix(f.y*f.y,f.x*f.x,along);
  diffuseColor.rgb*=mix(1.,mix(.45,1.75,along)*round_,seen);
}`;

// The seam across each wing of the dash, metres over the centre of mass: it falls from the door toward the wheel.
const SEAM=[.095,.46,.46]; // height at the inner end, where that is, rise per metre outward
export const seamAt=x=>SEAM[0]+(Math.abs(x)-SEAM[1])*SEAM[2];

/** Suede over the dash and the seats, smooth hide under a seam with a coloured piping and two rows of stitches: near to, the nap of
 *  suede lies in clouds a hand across and it is brighter at a glancing look. The clouds stay faint: strong ones are stains.
 *  Only from inside. kind: 1 all suede, 2 the seam decides, 3 suede that keeps the ribs sewn into it (the middle of the seats). */
export const hideOf=kind=>/* glsl */`
float napOn=0.;
if (uGlow>0.) {
  float over=vWearAt.y-${CAR.cg}-(${SEAM[0]}+(abs(vWearAt.x)-${SEAM[1]})*${SEAM[2]}),wing=step(.88,vWearAt.z)*step(.40,abs(vWearAt.x)),px=length(fwidth(vWearAt))*.6;
  napOn=${kind!==2?'1.':'wing*smoothstep(-px,px,over)'};
  float cloud=(nap(vWearAt*19.)-.5)*.2+(nap(vWearAt*47.+9.)-.5)*.13+(nap(vWearAt*420.)-.5)*.4*(1.-smoothstep(.0008,.003,px));
  float glance=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
  diffuseColor.rgb*=mix(1.,(1.6+cloud)*(1.+1.1*glance*glance),napOn);
  roughnessFactor=mix(roughnessFactor,.97,napOn);
  ${kind!==2?'':`if (wing>0.) {
    diffuseColor.rgb*=mix(.62,1.,napOn);
    roughnessFactor=mix(.40,roughnessFactor,napOn);
    float w=max(px,.0004),line=smoothstep(.0015+w,.0015-w,abs(over)),fold=smoothstep(.0052,.0015,abs(over))*(1.-line);
    diffuseColor.rgb*=1.-.6*fold;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.016,.012),line);roughnessFactor=mix(roughnessFactor,.45,line);
    float run=fract(dot(vWearAt.xz,vec2(sign(vWearAt.x)*-.56,.83))/.0062),row=abs(abs(over)-.0092);
    float stitch=smoothstep(.0006+w*.7,.0006-w*.3,row)*smoothstep(.40,.26,abs(run-.5))*(1.-smoothstep(.0012,.0026,px));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.05,.035),stitch*.85);
  }`}
}`;
export const NAP=/* glsl */`
float nap(vec3 p) {
  vec3 k=floor(p),f=p-k;f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);
  #define H(o) fract(sin(dot(mod(k+o,289.),vec3(12.989,78.233,37.719)))*43758.5453)
  return mix(mix(mix(H(e.xxx),H(e.yxx),f.x),mix(H(e.xyx),H(e.yyx),f.x),f.y),mix(mix(H(e.xxy),H(e.yxy),f.x),mix(H(e.xyy),H(e.yyy),f.x),f.y),f.z);
}
`;
