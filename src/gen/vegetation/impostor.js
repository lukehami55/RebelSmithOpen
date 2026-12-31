// Impostor materials: the distant tree quad and the tree shadow card. Both read the
// baked atlas; one faces the viewer, the other the sun.
import * as THREE from 'three';
import {AMBIENT,INSTANCE,LEAF_COLOUR,LIGHT,SEASON,TREE_REFERENCE,TURN,TWIG} from './glsl.js';
import {AZIMUTHS,ELEVATIONS,FRAME} from './atlas.js';
import {COVERAGE,patch} from './materials.js';
import {neverWet} from '../../render/add-light.js';
import {LEAF_MARK,MARK_UNIFORMS} from '../../render/leaf-mark.js';
import {HAZE_FRAGMENT_PARS,HAZE_VERTEX,HAZE_VERTEX_PARS} from '../../render/chunks.js';
import {HANG} from '../../render/sun.js';
import {leanable} from '../../render/season-variants.js';

const AZ=AZIMUTHS.toFixed(1),EL=ELEVATIONS.length.toFixed(1),TOP=(ELEVATIONS.length-1).toFixed(1);

// Inputs: vegForm (height, radius, reference, layer), vegTo (toward the viewer). Outputs the quad basis and frame blend.
const ORIENT=`
float vegFar=length(vegTo),vegPlan=max(length(vegTo.xz),.001);
vec3 vegDir=vegTo/max(vegFar,.001);
vec3 vegRight=vec3(vegTo.z,0.,-vegTo.x)/vegPlan;
vec3 vegUp=cross(vegDir,vegRight);
float vegEl=clamp(atan(vegTo.y,vegPlan),0.,1.45);
// The shadow of an oval crown narrows as the light swings along it.
float vegAzimuth=atan(vegTo.z,vegTo.x)+iPlace.w;
vec2 vegAlong=vec2(cos(vegAzimuth),sin(vegAzimuth));
float vegWide=vegForm.y*length(vegAlong.yx*iScale.xz);
float vegDeep=vegForm.y*length(vegAlong*iScale.xz);
float vegHigh=cos(vegEl)*vegForm.x*.5*iScale.y+sin(vegEl)*vegDeep;
float vegStep=fract(vegAzimuth/6.2831853)*${AZ};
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

// A crown comes and goes bough by bough: blots fixed to the tree, never to the screen.
const BLOTS=`
float vegBlot(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vegBlots(vec2 q,float seed) {
  vec2 p=q*vec2(7.,8.)+seed*61.,i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return mix(mix(vegBlot(i),vegBlot(i+vec2(1.,0.)),f.x),mix(vegBlot(i+vec2(0.,1.)),vegBlot(i+1.),f.x),f.y);
}
float vegMelt(vec2 fade,float blot) {return smoothstep(-.12,.12,fade.x*1.24-.12-blot)*smoothstep(-.12,.12,fade.y*1.24-.12-blot);}
// (glsl.js vegWithin: the top goes first.)
float vegThinned(float leaf,float up) {return clamp(leaf-4.*leaf*(1.-leaf)*.75*(up-.62),0.,1.);}
float vegRetained(vec2 quad,float code,float leaf) {
  if (leaf>=.999) return 1.;
  leaf=vegThinned(leaf,quad.y);
  // Dead leaves hang on by the spray, all over the crown, not in one great patch.
  float n=vegBlots(quad*1.7,fract(code)+.5)*.4+vegBlots(quad*13.,fract(code))*.6;
  return smoothstep(n-.14,n+.14,leaf*1.28-.14);
}
`;

// Parallax: the viewer's ray through each corner of the quad, in the tree's own frame (yaw and scale undone), set against each of the four
// nearest frames. A frame's texel is then read where the ray meets the surface that frame saw (one step on its depth), so neighbouring frames
// agree on where every bough is and blend into one tree instead of two ghosts.
const PARALLAX=`
vec3 vegFrameDir(float az,float el) {float a=mod(floor(az+.5),${AZ})/${AZ}*6.2831853;return vec3(cos(a)*cos(el),sin(el),sin(a)*cos(el));}
float vegRowAngle(float row) {
  float r=min(floor(row+.5),${TOP});
  return ${ELEVATIONS.map((e,i)=>`r<${i}.5?${e.toFixed(4)}:`).join('')}${ELEVATIONS.at(-1).toFixed(4)};
}
// -> (u0,v0) where the ray crosses the frame's middle plane, (du,dv) per unit of stored depth, in frame units 0..1.
vec4 vegFrame(vec3 q,vec3 ray,float az,float row,vec4 form) {
  float el=vegRowAngle(row);
  vec3 d=vegFrameDir(az,el),x=normalize(vec3(d.z,0.,-d.x)),y=cross(d,x);
  float r=form.y,h=cos(el)*form.x*.5+sin(el)*r,span=length(vec2(form.x*.5,r)),along=dot(ray,d);
  along=along<0.?min(along,-.05):max(along,.05);
  vec3 p=q-ray*dot(q,d)/along;
  return vec4(.5+.5*dot(p,x)/r,.5+.5*dot(p,y)/h,.5*span*dot(ray,x)/along/r,.5*span*dot(ray,y)/along/h);
}
`;

function allShown() {
  const t=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);
  t.needsUpdate=true;
  return t;
}
/** What the pixel of a crown in leaf is, from its frames; and of a bare one (twigs). */
const LEAFY_CROWN=`vw*=vec4(ta.a,tb.a,tc.a,td.a);
float vegLeafCover=vw.x+vw.y+vw.z+vw.w,vegKept=1.;
#ifndef SEASON_LEAN
vegKept=vegRetained(vQuad,vSeason.z,vSeason.x);
#endif
float vegTwigs=vegBare*(1.-vegKept);
float vegAlpha=vegLeafCover*vegKept*vCover;
// The nearest frame, eight texels wide. Where it is all leaves a gap of a texel is the shade between them, not a speck of sky.
bool vegR=vFrames.y>=.5,vegU=vFrames.w>=.5;
vec4 vegAt3=vegR?(vegU?vD:vB):(vegU?vC:vA),vegWide=vec4(0.);
// (Of a tree so small that two frames are read, a pixel is as wide as that: no need of it.)
if (vegSmall<1.) vegWide=textureLod(uAtlas,vegCellAt(vegAt3.xy+vegDown,vFrames.x+(vegR?1.:0.),vFrames.z+(vegU?1.:0.)),3.);
vegWide.rgb/=max(vegWide.a,.01);
vegAlpha+=.65*smoothstep(.6,.9,vegWide.a)*(1.-vegSmall)*vegKept*vCover;
// The outline is coverage, and so is every gap in the crown: cut softly, about the same level at every distance, a texel half full stays half
// full. A hard cut closes the small gaps, and the mean of the texels itself leaves a pale veil where the frames do not agree.
float vegSoftly=mix(.6,.8,smoothstep(.4,1.,vegTexels));
#ifdef VEG_SOFT
vegSoftly=mix(vegSoftly,.36,vegMild);
#endif
diffuseColor.a=clamp((vegAlpha-.36)/vegSoftly+.5,0.,1.);
#if !defined( SEASON_LEAN ) && defined( VEG_FAR )
// The twigs of a bare crown count by the share of the sky they hide.
diffuseColor.a=max(diffuseColor.a,vegTwigs);
#endif
diffuseColor.a*=vegKeep;
if (diffuseColor.a<=.12) discard;
// Normalise by the samples before shedding. Dividing by the remaining
// coverage would brighten a thinning crown and rotate its snow normals.
vw/=max(vegLeafCover,1e-4);
// Which leaves are in the sun and which behind differs from frame to frame: the nearest frame has nearly all of the say.
vec4 vegSay=vw*vec4(ta.a,tb.a,tc.a,td.a);vegSay*=vegSay*vegSay;vegSay/=max(dot(vegSay,vec4(1.)),1e-9);
vec3 vegTexel=ta.rgb*ta.rgb*vegSay.x+tb.rgb*tb.rgb*vegSay.y+tc.rgb*tc.rgb*vegSay.z+td.rgb*td.rgb*vegSay.w;
vec4 vegN=vegNormal/max(vegLeafCover,1e-4);
float vegHole=(1.-min(vegLeafCover*3.,1.))*(1.-vegSmall);
vegTexel=mix(vegTexel,vegWide.rgb*vegWide.rgb*.6,vegHole);vegN=mix(vegN,vec4(.5,.5,.5,.35),vegHole);
// Bark is lit and coloured as the model's wood is: its texels are not green. (Grey bark has a breath of green in it: not a leaf yet.)
float vegGreen=smoothstep(.03,.13,(vegTexel.g-vegTexel.r)/max(vegTexel.g,.002));
vegLeaf=vegGreen;
vegLight=vegKind(vSeason.z);
vegAo=vegN.a;
// A leaf has the sun or it has not. A texel is the mean of a few, of like depth in the crown: they go over from one to the other faster than
// they would were they spread through all of it. This is what sets one bough off from the next.
vegFine_=.3;
// Its picture is of leaves lit from the front, and lets less through than they do.
vegGlow=6.;
{
  // The baked light and dark of the leaves (atlas.js) is the sun's more than the sky's: what a leaf has over those about it (the nearest frame,
  // eight texels wide) is taken in part out of its colour and given to the sun on it. Under a cloud the crown is then as even as the model.
  float vegOver=clamp(dot(vegTexel,vec3(.3,.6,.1))/max(dot(vegWide.rgb*vegWide.rgb,vec3(.3,.6,.1)),1e-4),.15,3.);
  vegOver=mix(vegOver,1.,vegSmall);
  vegTexel*=pow(vegOver,-.27);// (Needles lie closer than leaves: less of it.)
  vegShine=mix(1.,.85*pow(vegOver,vSeason.z>=0. && vSeason.z<1.?.25:.5),vegGreen);
}
diffuseColor.rgb=vegColour(vegTexel,vTintSeed.rgb,vegGreen,vegAo,0.)*mix(vec3(1.),uGain[int(vLayer+.5)],vegGreen);
// In full leaf, not turning and nothing in flower (summer) every step below gives the colour back as it is: passed by, its noise not worked;
// the summer build (SEASON_LEAN, season-variants.js 'leaf') leaves it out.
#ifndef SEASON_LEAN
if (vSeason.z>=1. && (vSeason.y>0. || vSeason.x<.999 || uBloom>0. || uLeaf<1.)) {
  // Leaves turn; bark does not.
  float vegPatch=(vegBlots(vQuad*1.5,fract(vSeason.z))-.5)*(1.-smoothstep(1.8,5.,vegTexels));
  float vegOwn=.5+(vegBlots(vQuad*4.,fract(vSeason.z)*3.)-.5)*1.6*(1.-smoothstep(2.5,7.,vegTexels));
  vec2 vegStage=vegWithin(vSeason.xy,vSeason.z<7.?vegAhead(vQuad.y,vegPatch*2.,vegOwn):0.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vegTurn(diffuseColor.rgb,vSeason.z,vec2(vSeason.x,vegStage.y),vegPatch,vegOwn,vegAo),vegGreen);
  float vegTwig=VEG_TWIG_PART*vegTwigs/(vegLeafCover*vegKept+vegTwigs+1e-4);
  // The trunk that stood clear below the leaves keeps its bark.
  diffuseColor.rgb=mix(vegMossy(diffuseColor.rgb),diffuseColor.rgb,vegGreen);
  diffuseColor.rgb=mix(diffuseColor.rgb,vegTwigTone(vSeason.z),vegTwig*(1.-(1.-vegGreen)*smoothstep(.5,.95,vegLeafCover)));
  vegAo=vegBareAo(vegAo,vegTwig);
  vegSticks=vegTwig;
  vegLeaf*=1.-vegTwig;
}
#endif
vegThrough=diffuseColor.rgb*vegFilter(diffuseColor.rgb)*(.75*vegLeaf);`;
const BARE_CROWN=`// What is left when the leaves are down. The cover is the share of the sky that wood and twigs hide, as many frames as see it, no outline.
if (vegBare<=.003) discard;
vec4 vegN=vegNormal/vegBare;
float vegGone=1.-vegRetained(vQuad,vSeason.z,vSeason.x);
// Limbs come from the frame seen most, not from a blend of three: blended, each stands there three times, faint, and the crown is smoke.
vec4 vegOne=vw*vw*vw*vw;vegOne/=max(dot(vegOne,vec4(1.)),1e-6);
float vegLimbs=dot(vw,vec4(ta.w,tb.w,tc.w,td.w)),vegLimb=dot(vegOne,vec4(ta.w,tb.w,tc.w,td.w));
// Small, a limb is spread over texels wider than it: drawn as dark as it is, as far as that can still be a line.
vegLimb=mix(smoothstep(.1,.62,vegLimb),vegLimb,smoothstep(3.,7.,vegTexels))*vegGone;
// The twigs without them. Most stand at the rim, and through the middle the limbs are seen.
float vegRim=length((vQuad-vec2(.5,.52))*vec2(2.,1.9));
float vegTwigs=clamp(1.-(1.-vegBare)/max(1.-vegLimbs,.12),0.,1.)*vegGone*mix(.5,1.,smoothstep(.2,.85,vegRim));
// The atlas knows how many twigs there are, not each: strands rising out of the bole, fixed to the tree, two octaves the one going over into
// the other, gather them into sprays with gaps between.
if (vegTwigs>.02 && vegTexels>.7) {
  float vegLift=vQuad.y+.3,vegOctave=-log2(max(vegTexels*${(1.4/FRAME).toFixed(5)}/vegLift,1e-4)),vegWhole=floor(vegOctave);
  vec2 vegStem=vec2((vQuad.x-.5)/vegLift,vQuad.y*.45)*exp2(vegWhole)/7.;
  float vegGrain=mix(vegBlots(vegStem,fract(vSeason.z)),vegBlots(vegStem*2.,fract(vSeason.z*7.)),vegOctave-vegWhole);
  vegTwigs=1.-pow(max(1.-vegTwigs,1e-3),mix(1.,.3+1.4*vegGrain,.7*smoothstep(.7,1.8,vegTexels)));
}
float vegHides=1.-(1.-vegTwigs)*(1.-vegLimb),vegIsLimb=vegLimb/max(vegHides,.004);
diffuseColor.a=vegHides*vegKeep;
if (diffuseColor.a<=.006) discard;
vegLeaf=0.;
vegAo=vegBareAo(vegN.a,1.);
vegSticks=1.-.3*vegIsLimb;
diffuseColor.rgb=vegTwigTone(vSeason.z)*(1.-.38*vegIsLimb);
// Where there is more than twigs, the bark of the kind.
if (vegLimb>.7) {
  vec2 vegBest=ta.z>max(tb.z,max(tc.z,td.z))?vec2(0.):tb.z>max(tc.z,td.z)?vec2(1.,0.):tc.z>td.z?vec2(0.,1.):vec2(1.),vegAt2=vegBest.y<.5?(vegBest.x<.5?ta.xy:tb.xy):(vegBest.x<.5?tc.xy:td.xy);
  vec4 vegWood=textureGrad(uAtlas,vegCellAt(vegAt2,vFrames.x+vegBest.x,vFrames.z+vegBest.y),vegDx,vegDy);
  vegWood.rgb/=max(vegWood.a,.004);vegWood.rgb*=vegWood.rgb;
  float vegIs=smoothstep(.7,.95,vegLimb)*step(.3,vegWood.a)*(1.-smoothstep(-.004,.02,vegWood.g-vegWood.r));
  diffuseColor.rgb=mix(diffuseColor.rgb,vegMossy(vegColour(vegWood.rgb,vTintSeed.rgb,0.,vegAo,0.))*.66,vegIs);
  vegSticks=min(vegSticks,1.-.5*vegIs);
}
vegThrough=vec3(0.);`;
/** One quad per tree, all forms in one draw per tile. uForm[i] = (height, radius, stretch reference, layer); uIn[i] = where the form's impostor comes in.
 *  twigs: only the wood and twigs of trees that have shed, laid over the rest as the near model's are (glsl.js BARE_SHARE); range: where they come in.
 *  The other near one leaves them out; beyond the horizon, a few pixels high, one draws all. */
/** soft: for a screen drawn at its own size or less, with nothing after it to smooth it: a crown larger than its picture is read soft. */
export function createImpostorMaterial({atlas,uniforms,range,far=false,twigs=false,soft=false}) {
  const material=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,color:0xffffff,...(twigs?{transparent:true,forceSinglePass:true,depthWrite:false}:COVERAGE)}),count=atlas.forms.length;
  material.name=twigs?'vegetation-twigs-far':'vegetation-impostor';
  if (material.alphaToCoverage) neverWet(material);
  const own={...MARK_UNIFORMS,uAtlas:{value:atlas.albedo},uAtlasNormal:{value:atlas.normal},uAtlasBare:{value:atlas.bare},uRange:{value:range},uForm:{value:atlas.forms},uGain:{value:atlas.gain},uIn:{value:atlas.fades}};
  // Every tile counts as shown until told which are (lod.setShown).
  if (far) Object.assign(own,{uShown:{value:allShown()},uShownAt:{value:new THREE.Vector2()},uShownSpan:{value:1}});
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
${far?'uniform sampler2D uShown;\nuniform vec2 uShownAt;\nuniform float uShownSpan;':''}
uniform vec4 uForm[${count}];
uniform vec4 uIn[${count}];
varying vec2 vQuad;
varying vec4 vFrames;
varying vec4 vTintSeed;
varying vec3 vFade;
varying vec2 vTurn;
varying float vLayer;
varying vec4 vPrune;
varying vec4 vA;
varying vec4 vB;
varying vec4 vC;
varying vec4 vD;
varying float vCover;
varying vec3 vSeason;
${SEASON}
${PARALLAX}
${HAZE_VERTEX_PARS}`,
      // A quad is small against the air in front of it: the haze per corner is the same picture, and cheaper than per pixel.
      '#include <fog_vertex>':`#include <fog_vertex>\n${HAZE_VERTEX}`,
      '#include <beginnormal_vertex>':'vec3 objectNormal=vec3(0.,1.,0.);',
      '#include <begin_vertex>':`
vec4 vegForm=uForm[int(iForm+.5)];
float vegAway=distance(uEye.xz,iPlace.xz);
vec4 vegIn=uIn[int(iForm+.5)];
${far?`float vegHere=smoothstep(uHorizon.x,uHorizon.y,vegAway);
if (vegHere<1.) {
  // A tile that is late has no trees of its own yet.
  vec2 vegTile=(iPlace.xz-uShownAt)/uShownSpan;
  if (all(greaterThan(vegTile,vec2(0.))) && all(lessThan(vegTile,vec2(1.))) && textureLod(uShown,vegTile,0.).r<.5) vegHere=1.;
}
vFade=vec3(vegHere,1.-smoothstep(uFarLimit.x,uFarLimit.y,vegAway),iTint.w);`
  :`float vegD=distance(uEye,iPlace.xyz)/clamp(vegForm.x*iScale.y/vegForm.z,.5,1.3);
vFade=vec3(smoothstep(${twigs?'uRange.x,uRange.y':'vegIn.x,vegIn.y'},vegD),1.-smoothstep(uHorizon.x,uHorizon.y,vegAway),iTint.w);`}
// All four corners agree. Skip the four parallax projections entirely
// for trees hidden by the full model or on the wrong side of the ring.
if (vFade.x<=0. || vFade.y<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
vSeason=vec3(vegSeason(iTint.w,${TREE_REFERENCE}.0*vegForm.x*iScale.y/vegForm.z),iTint.w);
${far?'':`if (vSeason.x${twigs?'>=.999':'<=0.'}) {gl_Position=vec4(2.,2.,2.,1.);return;}
`}vec3 vegMid=iPlace.xyz+vec3(0.,vegForm.x*.5*iScale.y,0.);
// A stand can straddle the frustum. Test the card's circumsphere
// against the four side planes before calculating the atlas rays.
vec4 vegCentre=projectionMatrix*(viewMatrix*vec4(vegMid,1.));
float vegRadius=length(vec2(vegForm.x*.5*iScale.y,1.5*vegForm.y*max(iScale.x,iScale.z)));
vec2 vegPad=vec2(abs(projectionMatrix[0][0])+1.,abs(projectionMatrix[1][1])+1.)*vegRadius;
if (any(greaterThan(abs(vegCentre.xy),vegCentre.ww+vegPad))) {gl_Position=vec4(2.,2.,2.,1.);return;}
vec3 vegTo=uEye-vegMid;
// The viewer as the tree's own frame sees it.
float vegYaw=iPlace.w-floor(iPlace.w/6.2831853)*6.2831853,vegC=cos(vegYaw),vegS=sin(vegYaw);
vec3 vegOwn=vec3(vegC*vegTo.x-vegS*vegTo.z,vegTo.y,vegS*vegTo.x+vegC*vegTo.z)/max(iScale.xyz,vec3(.01));
vec3 vegRay=normalize(vegOwn);
float vegFar=length(vegTo),vegPlan=max(length(vegTo.xz),.001);
vec3 vegDir=vegTo/max(vegFar,.001);
vec3 vegRight=vec3(vegTo.z,0.,-vegTo.x)/vegPlan;
vec3 vegUp=cross(vegDir,vegRight);
float vegEl=clamp(atan(vegRay.y,length(vegRay.xz)),0.,1.45);
float vegWide=vegForm.y*max(iScale.x,iScale.z)*1.04;
float vegHigh=cos(vegEl)*vegForm.x*.5*iScale.y+sin(vegEl)*vegWide;
float vegStep=fract(atan(vegRay.z,vegRay.x)/6.2831853)*${AZ};
float vegRow=0.;
${ELEVATIONS.slice(1).map((e,i)=>`vegRow+=clamp((vegEl-${ELEVATIONS[i].toFixed(4)})/${(e-ELEVATIONS[i]).toFixed(4)},0.,1.);`).join('\n')}
vFrames=vec4(floor(vegStep),fract(vegStep),floor(vegRow),fract(vegRow));
vQuad=uv;
vLayer=vegForm.w;
vec3 vegCorner=vegRight*(uv.x*2.-1.)*vegWide+vegUp*(uv.y*2.-1.)*vegHigh;
vec3 transformed=vegMid+vegCorner;
vec3 vegQ=vec3(vegC*vegCorner.x-vegS*vegCorner.z,vegCorner.y,vegS*vegCorner.x+vegC*vegCorner.z)/max(iScale.xyz,vec3(.01));
vA=vegFrame(vegQ,vegRay,vFrames.x,vFrames.z,vegForm);
vB=vegFrame(vegQ,vegRay,vFrames.x+1.,vFrames.z,vegForm);
vC=vegFrame(vegQ,vegRay,vFrames.x,vFrames.z+1.,vegForm);
vD=vegFrame(vegQ,vegRay,vFrames.x+1.,vFrames.z+1.,vegForm);
vTintSeed=iTint;
vTurn=vec2(vegC,vegS);
vCover=vegIn.z;
vPrune=vec4(transformed.y-iPlace.y,${far?'0.':'iScale.w*step(vegEl,.8)'},max(.35,vegForm.x*iScale.y*.03)/vegWide,.5-cos(vegEl)*vegForm.x*.25*iScale.y/vegHigh);`,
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
uniform sampler2DArray uAtlasBare;
uniform vec3 uGain[${count}];
varying vec2 vQuad;
varying vec4 vFrames;
varying vec4 vTintSeed;
varying vec3 vFade;
varying vec2 vTurn;
varying float vLayer;
varying vec4 vPrune;
varying vec4 vA;
varying vec4 vB;
varying vec4 vC;
varying vec4 vD;
varying float vCover;
varying vec3 vSeason;
${AMBIENT}${BLOTS}${LEAF_COLOUR}${SEASON}${TURN}${TWIG}
float vegBrim=.004,vegBough=4.6,vegBole=1.,vegSmall=0.;
vec2 vegDown=vec2(0.);
vec3 vegCellAt(vec2 uv,float az,float row) {
  vec2 cell=vec2(mod(floor(az+.5),${AZ}),min(floor(row+.5),${TOP}));
  return vec3((cell+clamp(uv,vegBrim,1.-vegBrim))/vec2(${AZ},${EL}),floor(vLayer+.5));
}
vec4 vegNormal;
float vegBare;
// One frame: its depth where the ray crosses its middle, then its colour where the ray meets that depth. Off the frame it is empty.
// The depth is that of a whole bough (a fifth of the frame): the leaves of one bough move as one when the eye does. That of each leaf tears them
// into streaks, and they boil at every step. The light on them is finer, and read where the colour is, so that it moves with them.
vec4 vegRead(vec4 f,float az,float row,vec2 dx,vec2 dy,float w) {
  if (w<=0.) return vec4(0.);
#ifdef VEG_TWIGS
  vec4 n=textureGrad(uAtlasNormal,vegCellAt(f.xy,az,row),dx*4.,dy*4.);
  // Where the ray crosses the middle: the depth is that of the leaves, and would tear every limb to shreds.
  vec2 b=textureGrad(uAtlasBare,vegCellAt(f.xy,az,row),dx,dy).rg*step(0.,f.x)*step(f.x,1.)*step(0.,f.y)*step(f.y,1.);
  vegBare+=w*b.x;vegNormal+=n*w*b.x;
  return vec4(f.xy,w*b.x,b.y);
#else
  vec4 n=textureLod(uAtlasNormal,vegCellAt(clamp(f.xy,.06,.94),az,row),vegBough);
  vec2 uv=f.xy+f.zw*(n.z*2.-1.)*vegBole;
  vec4 c=textureGrad(uAtlas,vegCellAt(uv,az,row),dx,dy);
  if (w>.35 && vegSmall<1.) n=mix(n,textureGrad(uAtlasNormal,vegCellAt(uv,az,row),dx*4.,dy*4.),smoothstep(.35,.6,w)*(1.-vegSmall));
  c.rgb/=max(c.a,.004);
  c.a*=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  vegNormal+=n*w*c.a;
  // The tree bare, where the season has taken leaves.
  #if !defined( SEASON_LEAN ) && defined( VEG_FAR )
  if (vSeason.x<.999) vegBare+=w*textureGrad(uAtlasBare,vegCellAt(uv,az,row),dx,dy).r*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  #endif
  return c;
#endif
}`,
      '#include <dithering_fragment>':'#include <dithering_fragment>'+LEAF_MARK,
      '#include <lights_lambert_pars_fragment>':`#include <lights_lambert_pars_fragment>
uniform float leafWet;
${LIGHT}`,
      '#include <fog_pars_fragment>':HAZE_FRAGMENT_PARS,
      '#include <map_fragment>':`
vec2 vegDx=dFdx(vA.xy),vegDy=dFdy(vA.xy);
float vegTexels=sqrt(dot(vegDx,vegDx)+dot(vegDy,vegDy))*${FRAME.toFixed(1)};
// (What two filters in a row take from the leaves was put on them beforehand, atlas.js CRISP: read no finer than a pixel asks for, or they glitter
// as the eye moves.) No nearer to the rim of a frame than half a texel of the mip read, or the next one shows as a thread over the crown.
#ifdef VEG_SOFT
// Drawn larger than its picture the leaves' sharpening (CRISP) would stand there as dots of two pixels and more: the next mip has none of it.
float vegMild=1.-smoothstep(.85,1.5,vegTexels),vegMildly=mix(1.,1.9/max(vegTexels,.02),vegMild);
vegDx*=vegMildly;vegDy*=vegMildly;
#endif
vegDx*=1.15/vec2(${AZ},${EL});
vegDy*=1.15/vec2(${AZ},${EL});
vegBough=max(4.6,log2(max(vegTexels,.01))+2.);
// The bole stands in the middle.
vegBole=max(smoothstep(vPrune.z,vPrune.z*2.5,abs(vQuad.x*2.-1.)),smoothstep(.2,.36,vQuad.y));
vegBrim=min(.004+vegTexels*${(.5/FRAME).toFixed(6)},.03);
// Over a walk the low leaves are pruned (glsl.js); the trunk stands. With the fade, known before any texel is read: what neither keeps costs nothing more.
float vegKeep=1.;
if (vPrune.y>0.) {
  float cut=smoothstep(-.25,.3,vPrune.x-vPrune.y+(vegBlots(vQuad,vTintSeed.w)-.5)*.8);
  if (abs(vQuad.x*2.-1.)>vPrune.z) vegKeep=cut;
  // (Its leaves before the trunk are gone too: the bark of its foot goes on up behind them.)
  else if (cut<.5) vegDown.y=min(0.,(vPrune.w+.05-vQuad.y)*.92);
}
#ifdef VEG_TWIGS
vegKeep*=vFade.x*vFade.y;
if (vegKeep<=.01) discard;
#else
if (vFade.x<1. || vFade.y<1.) vegKeep*=vegMelt(vFade.xy,vegBlots(vQuad,vTintSeed.w));
if (vegKeep<=.12) discard;
#endif
#if defined( VEG_EARLY ) || defined( VEG_TWIGS )
#define VEG_COVER ${twigs?'uAtlasBare':'uAtlas'}
// (lod.setImpostorEarly) Where the nearest frame is empty even at its mip-4 cover (16 texels square), the pixel is left before the eight
// reads below: two thirds of impostor fragments are discarded, most of them in such gaps.
{
  bool vegR=vFrames.y>=.5,vegU=vFrames.w>=.5;
  vec4 vegF=vegR?(vegU?vD:vB):(vegU?vC:vA);
  if (textureLod(VEG_COVER,vegCellAt(vegF.xy,vFrames.x+(vegR?1.:0.),vFrames.z+(vegU?1.:0.)),4.)${twigs?'.r<.004':'.a<.02'}) discard;
}
#endif
vec4 vw=vec4((1.-vFrames.y)*(1.-vFrames.w),vFrames.y*(1.-vFrames.w),(1.-vFrames.y)*vFrames.w,vFrames.y*vFrames.w);
// The faintest of the four frames is let go: three at most, and the weights still change smoothly. A tree whose frame is under
// about 32 pixels lets the third go too (two frames, four reads), from about 50 pixels gradually: no switch, nothing to see.
vegSmall=smoothstep(2.6,4.,vegTexels);
float vegFourth=min(min(vw.x,vw.y),min(vw.z,vw.w)),vegThird=0.;
if (vegSmall>0.) {
  float hi=max(max(vw.x,vw.y),max(vw.z,vw.w)),second=max(min(max(vw.x,vw.y),max(vw.z,vw.w)),max(min(vw.x,vw.y),min(vw.z,vw.w)));
  vegThird=vw.x+vw.y+vw.z+vw.w-vegFourth-hi-second;
}
vw=max(vw-mix(vegFourth,vegThird,vegSmall),0.);
vw/=max(vw.x+vw.y+vw.z+vw.w,1e-4);
// A mean of frames is an even green without a gap: a gap of one is leaves in the next. So the nearest has most of the say and passes it on over
// a short turn, and one with next to none is not read at all.
#ifndef VEG_TWIGS
vw=max(vw*vw*vw-.02,0.);
vw/=max(vw.x+vw.y+vw.z+vw.w,1e-4);
#endif
vegNormal=vec4(0.);
vegBare=0.;
vec4 vegLow=vec4(vegDown,0.,0.);
vec4 ta=vegRead(vA+vegLow,vFrames.x,vFrames.z,vegDx,vegDy,vw.x),tb=vegRead(vB+vegLow,vFrames.x+1.,vFrames.z,vegDx,vegDy,vw.y);
vec4 tc=vegRead(vC+vegLow,vFrames.x,vFrames.z+1.,vegDx,vegDy,vw.z),td=vegRead(vD+vegLow,vFrames.x+1.,vFrames.z+1.,vegDx,vegDy,vw.w);
${twigs?BARE_CROWN:LEAFY_CROWN}
vec2 vegOct=vegN.xy*2.-1.;
vec3 vegObject=vec3(vegOct.x,1.-abs(vegOct.x)-abs(vegOct.y),vegOct.y);
if (vegObject.y<0.) vegObject.xz=(1.-abs(vegObject.zx))*vec2(vegObject.x>=0.?1.:-1.,vegObject.z>=0.?1.:-1.);
vegObject.xz=vec2(vTurn.x*vegObject.x+vTurn.y*vegObject.z,-vTurn.y*vegObject.x+vTurn.x*vegObject.z);
vegObject=normalize(vegObject);
vegIrradiance=vegSky(vegObject);
#ifdef SEASON_LIVE
if (rectAreaLights[6].color.x>=.5) {
  vec3 vegAt=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
  // The derivative before the branch: with one inside it every pixel pays for the snow.
  float vegPx=max(length(dFdx(vegAt.xz)),length(dFdy(vegAt.xz)))*.7+1e-4,vegLie=snowOpen(vegAt);
  if (vegLie>0.) {
    float vegSnow=snowCover(vegLie*vegSnowHold(vSeason.z,vegLeaf,snowFresh()),snowField(vegAt.xz+vegAt.y*.37,vegPx),vegObject.y,.18);
    vegSnow*=vegSnowRetention(vSeason.z,vegAo,vegObject.y,snowFresh());
    diffuseColor.rgb=mix(diffuseColor.rgb,snowTone(vegAt.xz,.04),vegSnow);
    vegThrough*=1.-vegSnow;
  }
}
#endif`,
      '#include <normal_fragment_begin>':'vec3 normal=normalize((viewMatrix*vec4(vegObject,0.)).xyz);\nvec3 nonPerturbedNormal=normal;',
      '#include <normal_fragment_maps>':'',
      '#include <envmap_fragment>':'',
    });
  };
  material.customProgramCacheKey=()=>`vegetation-impostor-52-${count}-${far}-${twigs}-${soft}`;
  material.defines={...material.defines,VEG_GROWN:'',...(far?{VEG_FAR:''}:{}),...(twigs?{VEG_TWIGS:''}:{}),...(soft?{VEG_SOFT:''}:{}),VEG_TWIG_PART:far?'1.':'0.'};
  return leanable(material,'leaf');
}

/** What a crown covers in part, whole branches cover: three layers of them, each turned its own way, as many as hide that share of the sky.
 *  One size of branch for every map, and each map looks at the same places of the same picture, a coarse one at fewer of them: the maps hand
 *  a tree's shade over to one another as one comes nearer, and where each drew branches of a size it could show well, the whole pattern under
 *  a tree gave way to another some fifty metres ahead. */
const LEAVES_WIDE=1.1,TWIGS_WIDE=2.4;
const BOUGHS=`
// The step from texel to texel, no wider than the branch can bear: past that the picture is looked at here and there, not washed out.
mat2 vegStep(mat2 across,float cell,float fine) {return across*min(1.,cell/(fine*max(length(across[0]),length(across[1]))));}
bool vegBoughs(sampler2DArray boughs,vec2 metres,mat2 across,float cover,float cut,float least,float fine) {
  if (cover<.02 || cover>.9) return cover>.9;
  float cell=max(vBough.y,least),salt=fract(vBough.z*61.),fill=max(textureLod(boughs,vec3(.5,.5,vBough.x),12.).a,.04);
  mat2 step_=vegStep(across,cell,fine);
  // The share of the places taken; when all are, the branches grow together.
  float share=(1.-pow(max(1.-cover,0.),.3333))/fill,edge=cut*(1.-.9*clamp((share-1.)*.7,0.,1.));
  for (int k=0;k<3;k++) {
    float a=float(k)*2.1+salt*6.2832,s=sin(a),c=cos(a);
    mat2 to=mat2(c,s,-s,c)/cell;
    vec2 p=to*metres+vec2(float(k)*.37+salt*5.,float(k)*.71),i=floor(p),f=p-i;
    float h=vegBlot(i+float(k)*7.+floor(salt*31.));
    if (h>=share) continue;
    float turn=fract(h*57.3);
    if (turn>.5) f.x=1.-f.x;
    if (fract(turn*2.)>.5) f=1.-f.yx;
    if (textureGrad(boughs,vec3(f,vBough.x),to*step_[0],to*step_[1]).a>edge) return true;
  }
  return false;
}
`;

/** The chinks between the leaves themselves. They lie in the card, which stands across the sun and keeps its tree: so what comes through moves
 *  with nothing but the sun. In photographs of shaded streets they are no dots but torn, drawn-out pieces from a hand to a car in size, crowded where the
 *  boughs open, and most are so fine that the sun's disc (render/chunks.js) washes them into a faint lift of the shade. So: where noise of three sizes,
 *  drawn out along two ways the sprays lie, stands above a level that falls where the crown is thin. Fitted by the spread of light on the road from 5 cm to
 *  1.6 m, by size, in six photographs (x-look/ladder/tools/dapple.py, dapsim.py). Worked out once (tools/flecks.mjs) and read as a picture: in the
 *  shader it was a quarter to a third of a frame that draws all three maps. */
const FLECKS=`
uniform sampler2D uFlecks;
bool vegFleck(vec2 metres,float salt) {
  for (int k=0;k<2;k++) {
    // The second time at another turn, larger and rounder: the slivers alone wash out to a faint lift, these stand on the ground as soft round spots of sun.
    float a=salt*6.283+float(k)*1.05,s=sin(a),c=cos(a);
    vec2 at=vec2(c*metres.x+s*metres.y,c*metres.y-s*metres.x)/(k<1?vec2(24.,8.):vec2(60.,40.))+vec2(salt*7.31+float(k)*.37,salt*3.17+float(k)*.59);
    if (textureLod(uFlecks,at,0.).r>(k<1?.505:.36)) return true;
  }
  return false;
}
`;

/** Tree shadows: the quad turned to the sun. Two triangles per tree at every range, so no shadow ever changes tier. */
export function createImpostorShadow({atlas,uniforms,textures}) {
  const material=new THREE.MeshDepthMaterial({side:THREE.DoubleSide}),count=atlas.forms.length;
  material.name='vegetation-impostor-shadow';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,{uAtlas:{value:atlas.albedo},uAtlasBare:{value:atlas.bare},uForm:{value:atlas.forms},uBough:{value:atlas.boughs},uLeaves:{value:textures.albedo},uTwigs:{value:textures.surface},uFlecks:{value:textures.flecks}});
    shader.vertexShader=patch(shader.vertexShader,{
      '#include <common>':`#include <common>
${INSTANCE}
attribute float iForm;
uniform vec3 uSun;
uniform vec4 uForm[${count}];
uniform vec2 uBough[${count}];
varying vec3 vBough;
varying vec2 vMetres;
varying vec2 vQuad;
varying vec4 vFrames;
varying float vLayer;
varying vec2 vLeafOn;
varying vec3 vPrune;
${SEASON}`,
      '#include <begin_vertex>':`
vec4 vegForm=uForm[int(iForm+.5)];
vLeafOn=vec2(vegSeason(iTint.w,${TREE_REFERENCE}.0*vegForm.x*iScale.y/vegForm.z).x,iTint.w);
vec3 vegMid=iPlace.xyz+vec3(0.,vegForm.x*.5*iScale.y,0.);
vec3 vegTo=uSun;
vec2 vegAt=uv;
${ORIENT.replaceAll('uv.','vegAt.').replace('vQuad=uv;',`// What hangs high is asked of the coarser maps alone (render/chunks.js), near by too: into the finest, drawn every frame, goes the foot of the tree.
if (projectionMatrix[0][0]>.02) {
  float vegTop=.5+.5*(HANG_HIGH-vegForm.x*.5*iScale.y)/max(vegUp.y*vegHigh,.01);
  if (vegTop<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
  vegAt.y=min(vegAt.y,vegTop);
}
vQuad=vegAt;`).replace('HANG_HIGH',HANG.toFixed(2))}
vBough=vec3(uBough[int(iForm+.5)],iTint.w);
vMetres=(vegAt*2.-1.)*vec2(vegWide,vegHigh);
// The nearest azimuth is constant across the entire card.
vFrames.x=floor(vFrames.x+vFrames.y+.5);
vPrune=vec3(transformed.y-iPlace.y,iScale.w*step(vegEl,.8),max(.35,vegForm.x*iScale.y*.03)/vegWide);`,
    });
    shader.fragmentShader=patch(shader.fragmentShader,{
      '#include <common>':`#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
uniform sampler2DArray uAtlasBare;
uniform sampler2DArray uLeaves;
uniform sampler2DArray uTwigs;
varying vec2 vQuad;
varying vec4 vFrames;
varying float vLayer;
varying vec2 vLeafOn;
varying vec3 vPrune;
varying vec3 vBough;
varying vec2 vMetres;
${BLOTS}
${BOUGHS}
${FLECKS}
${CELL}`,
      '#include <map_fragment>':`
float vegAz=vFrames.x;
vec3 vegP=vegCell(vegAz,vFrames.z),vegQ=vegCell(vegAz,vFrames.z+1.);
// (The same texels for every map, as below.)
float vegCast=mix(textureLod(uAtlas,vegP,1.).a,textureLod(uAtlas,vegQ,1.).a,vFrames.w);
float vegWood=0.,vegLimb=0.;
mat2 vegAcross=mat2(dFdx(vMetres),dFdy(vMetres));
// The picture of a crown is too coarse for the chinks between its leaves: a seventh of the sun finds a way through a shade tree in leaf, however
// thick. Its bole and limbs let none by.
if (vegCast>.4 && vegFleck(vMetres,fract(vBough.z*61.)) && textureLod(uAtlasBare,vFrames.w>.5?vegQ:vegP,1.).g<.5) vegCast=0.;
// A bare tree throws the thin shadow of its wood.
#ifndef SEASON_LEAN
if (vLeafOn.x<.999) {
  float retained=vegRetained(vQuad,vLeafOn.y,vLeafOn.x);
  // (Red all of the wood hides, green what the limbs do, atlas.js.)
  vec2 bare=mix(textureLod(uAtlasBare,vegP,0.).rg,textureLod(uAtlasBare,vegQ,0.).rg,vFrames.w)*(1.-retained);
  // A twig is thinner than the sun is wide: over some metres its shadow washes out to a faint grey. A part of what the twigs hide is cast; the
  // limbs and the bole are, line by line.
  vegLimb=bare.g;vegWood=max(0.,bare.r-bare.g)*.6;vegCast*=retained;
}
#endif
if (vPrune.y>0. && abs(vQuad.x*2.-1.)>vPrune.z) {float cut=smoothstep(-.25,.3,vPrune.x-vPrune.y+(vegBlots(vQuad,vLeafOn.y)-.5)*.8);vegCast*=cut;vegWood*=cut;vegLimb*=cut;}
if (vBough.x<0.) {if (max(vegCast,vegWood+vegLimb)<.4) discard;}
else if (vegLimb<.3 && !vegBoughs(uLeaves,vMetres,vegAcross,vegCast,.5,${LEAVES_WIDE.toFixed(1)},24.) && !vegBoughs(uTwigs,vMetres,vegAcross,vegWood,.3,${TWIGS_WIDE.toFixed(1)},60.)) discard;`,
    });
  };
  material.customProgramCacheKey=()=>`vegetation-impostor-shadow-21-${count}`;
  return leanable(material,'leaf');
}
