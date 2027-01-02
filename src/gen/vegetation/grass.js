// Camera-following grass. Blades have fixed world positions: two patch lattices
// tile the ground and every blade shrinks smoothly to nothing by its own distance,
// so neither the edge nor a moving camera ever makes one pop.
import * as THREE from 'three';
import {rng} from '../../core/rng.js';
import {SEASON_GLSL,seasonUniforms} from '../../render/season-shade.js';
import {env} from '../../render/environment.js';
import {LAWN_GLSL} from '../../render/lawn-shade.js';
import {ANCHOR_PARS,uAnchor} from '../../render/anchor.js';
import {lookKey,relook} from '../../render/surface-look.js';
import {TURF_TONE,look} from '../../core/look.js';

// Must match COVER in plan-planting.js. Ground classes of the ground kit map onto the same codes.
const CLASS={lawn:1,rough:2,woodland:3,'woodland floor':3,gravel:4,sand:4,crop:5,dry:6,soil:0,none:0};
// metres across, cover texels per metre, frames to read the field anew at least, ms a frame for reading ahead, cover not read yet
const FIELD=128, FINE=2, ROWS=16, SPARE=.6, UNREAD=255;
// metres between the heights that say how far aside a blade can stand, how many to a side, and the eye's height from which they are asked
const RIB=4, RIBS=32, HIGH=15;
// ms a frame for what is owed when the eye is half the reach up or more
const ALOFT=4;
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
uniform float uTime,uBlow;
uniform vec2 uReach;
uniform float uWidth;
varying vec3 vGrass;
float grassHeight(vec2 p) {
  vec2 q=p-.5,i=floor(q),f=q-i;
  ivec2 a=ivec2(mod(i,${FIELD}.)),b=ivec2(mod(i+1.,${FIELD}.));
  return mix(mix(texelFetch(uHeight,a,0).r,texelFetch(uHeight,ivec2(b.x,a.y),0).r,f.x),
    mix(texelFetch(uHeight,ivec2(a.x,b.y),0).r,texelFetch(uHeight,b,0).r,f.x),f.y);
}
// rgb: the turf's colour, a: how much it lies under crowns (behind the point; before it how much lusher the photo has it than all round, in 32 steps, 16 for no more)
vec4 grassTexel(ivec2 a){vec4 t=texelFetch(uTint,a,0);t.a=fract(t.a);return t;}
vec4 grassTint(vec2 p) {
  vec2 q=p*.5-.5,i=floor(q),f=q-i;
  ivec2 a=ivec2(mod(i,${FIELD/2}.)),b=ivec2(mod(i+1.,${FIELD/2}.));
  return mix(mix(grassTexel(a),grassTexel(ivec2(b.x,a.y)),f.x),
    mix(grassTexel(ivec2(a.x,b.y)),grassTexel(b),f.x),f.y);
}
${SEASON_GLSL}
uniform vec4 uRest,uWild;uniform vec2 uTurf;uniform float uDay;
${ANCHOR_PARS}${LAWN_GLSL}
float grassHash(vec2 p) {p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float grassNoise(vec2 p) {vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(grassHash(i),grassHash(i+vec2(1.,0.)),f.x),mix(grassHash(i+vec2(0.,1.)),grassHash(i+1.),f.x),f.y);}
int grassCell(vec2 p) {return int(texelFetch(uCover,ivec2(mod(floor(p*${FINE}.),${FIELD*FINE}.)),0).r*255.+.5);}
// 16 and up: a lawn, 48 numbers to a class, and whose it is (lawn-shade.js) in what is left over.
int grassClass(vec2 p) {int k=grassCell(p);return k<16 || k>=160?k:k<64?1:k<112?6:8;}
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
int grassKind=grassClass(grassXZ);float grassLot=-1.;
if (grassKind==0) {gl_Position=vec4(2.,2.,2.,1.);return;}
${look.has('lawns')?`// A mown lawn stands up by itself (render/ground-materials.js): loose blades are for what is let grow, and for the grass at the eye's own feet.
if (grassKind==1 || grassKind==6 || grassKind==8) {grassLimit=min(grassLimit,8.*(1.-.6*blade.z));if (grassFar>=grassLimit) {gl_Position=vec4(2.,2.,2.,1.);return;}}
`:''}// A cover cell is half a metre wide. Its centre may be lawn even when
// the blade is on a curb. Check adjacent cell centres at close range.
if (grassFar<16.+6.*blade.w) {
  vec2 stepToEdge=sign(fract(grassXZ*${FINE}.)-.5)*.5;
  if (grassClass(grassXZ+vec2(stepToEdge.x,0.))==0 || grassClass(grassXZ+vec2(0.,stepToEdge.y))==0) {
    gl_Position=vec4(2.,2.,2.,1.);return;
  }
}
// Where kinds of cover meet, each blade asks a little way off, by noise at the scale of tufts: the border frays blade by blade.
// What grows nothing (paving, beds, anything standing on the ground) is asked exactly, so no blade crosses onto it.
if (grassKind>0) {
  vec2 grassOff=grassXZ+(vec2(grassNoise(grassXZ*1.3),grassNoise(grassXZ*1.3+17.))-.5)*1.1+(vec2(grassHash(grassXZ*5.1),grassHash(grassXZ*5.7+3.))-.5)*.35;
  int grassNear=grassClass(grassOff),grassWhose=grassCell(grassOff);
  if (grassWhose>=16 && grassWhose<160) grassLot=float((grassWhose-16)%48);
  if (grassNear>0) grassKind=grassNear;
}
float grassSeed=blade.w,grassRand=grassHash(grassXZ*7.3),grassPatchy=grassNoise(grassXZ*.8)*.65+grassNoise(grassXZ*2.1+7.)*.35,grassClump=.5+.25*sin(grassXZ.x*1.9+sin(grassXZ.y*1.1)*2.)+.25*sin(grassXZ.y*2.3+sin(grassXZ.x*.9+1.)*2.4);
float grassTall=0.,grassThick=1.,grassRise=grassKind==9?.42:grassKind==10?.7:1.;
// (11: the strip before a thicket, never cut.)
bool grassFoot=grassKind==11;
if (grassFoot || grassKind==9 || grassKind==10) grassKind=2;
if (grassKind==1) grassTall=mix(.038,.078,grassRand)*mix(.78,1.2,grassClump);
else if (grassKind==2) {
  // Drifts of a few steps that run together, taller and lower; the patches of a stride only ruffle them.
  float grassDune=grassNoise(grassXZ*.23+31.);
  grassTall=mix(.16,.5,grassRand*grassRand)*mix(.72,1.12,grassPatchy)*mix(.6,1.35,smoothstep(.2,.75,grassDune))*grassRise;grassThick=1.5;
  if (grassFoot) {grassTall=mix(.4,1.15,grassRand)*mix(.8,1.1,grassPatchy)*mix(.65,1.15,smoothstep(.2,.75,grassDune));grassThick=1.2;}
}
else if (grassKind==3) {grassTall=mix(.1,.3,grassRand)*smoothstep(.36,.56,grassPatchy+(grassRand-.5)*.2);grassThick=1.5;}
else if (grassKind==4) {grassTall=grassRand>.35?mix(.12,.32,grassRand)*smoothstep(.66,.8,grassPatchy+(grassRand-.5)*.12):0.;grassThick=1.3;}
else if (grassKind==6) {grassTall=grassRand>mix(.66,.14,grassPatchy)?mix(.023,.067,grassRand)*mix(.7,1.2,grassClump):0.;grassThick=.72;}
else if (grassKind==5) {grassTall=mix(.12,.3,grassRand);grassThick=1.5;}
else if (grassKind==7) {grassTall=mix(.1,.26,grassRand)*mix(.75,1.15,grassPatchy);grassThick=1.25;}
else if (grassKind==8) grassTall=mix(.021,.055,grassRand)*smoothstep(.21,.52,grassPatchy);
vec4 grassTone=grassTint(grassXZ),lawn=vec4(0.);
// In a lawn some of the blades are something else: 1 a head of clover, 2 a dandelion, 3 a fallen leaf lying on the grass.
int grassOther=0;
if (grassFar<34. && (grassKind==1 || grassKind==6 || grassKind==8)) {
  lawn=lawnMix(grassXZ*uAnchor.xy+uAnchor.zw,grassTone.a*(1.+.9*uTurf.x),grassLot)*(1.-smoothstep(24.,34.,grassFar));
  float pick=fract(grassSeed*61.7+grassRand*7.);
  vec2 heads=lawnBloom(uDay);
  if (pick<.05*lawn.x*heads.x) grassOther=1;
  else if (pick>1.-.0075*heads.y*(.1+.9*lawn.z)*smoothstep(.4,.62,grassPatchy)) grassOther=2;
  if (uLitter>.01 && fract(pick*17.3)<uLitter*lawnLeaves(grassLot)*(.03+(.3*grassTone.a))) grassOther=3;
  if (grassRand<lawn.y*.8) grassTall*=.35;
  grassTall*=1.-.22*lawn.x+.18*lawn.z*(grassPatchy-.3);
  grassThick*=1.+.9*lawn.x;
  // Cut to its owner's height; where it is let go it stands in tufts, where it is worn out little stands at all.
  grassTall*=lawnCut(grassLot)*(grassLot>=27. && grassLot<36.?mix(.55,1.5,smoothstep(.25,.75,grassPatchy)):1.);
  if (grassLot>=36. && grassRand<.35+.6*lawn.y) grassTall*=.3;
}
// Dead stems lie down under rain, wind and snow.
if (grassKind==2) grassTall*=1.-.4*uWild.a*(.6+.8*grassPatchy);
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
vec2 grassBend=grassLean*(.28+.5*grassRand)*(grassKind==2?1.+1.3*uWild.a:1.)*t*t+vec2(.8,.45)*uBlow*(grassGust+.55*(uBlow-1.))*t*t*.22*smoothstep(.06,.4,grassTall);
// What stands so high leans, a tuft this way and the next that.
if (grassFoot) {float way=6.2832*grassNoise(grassXZ*.45+9.);grassBend+=vec2(cos(way),sin(way))*(.2+.45*grassPatchy)*t*t;}
vec3 transformed=vec3(grassXZ.x,grassGround-.012,grassXZ.y);
transformed.xz+=grassFace*position.x*uWidth*.017*grassThick*(1.-.75*t)*step(.004,grassTall)*(1.+grassFar*.028)+grassBend*grassTall;
transformed.y+=t*grassTall;
if (grassOther>0) {
  // The same three corners, laid out flat about the head and no smaller than can be seen.
  float size=(grassOther==1?.021:grassOther==2?.036:mix(.03,.052,grassRand))*mix(1.,uWidth,.5)*grassKeep*(1.+grassFar*.02);
  vec2 at=vec2(position.x*(grassOther==3?.7:1.),t*.87-.29)*size;
  transformed=vec3(grassXZ.x,grassGround+(grassOther==3?.7*grassTall+.008:grassTall*1.15+.018),grassXZ.y);
  transformed.xz+=grassFace*at.x+grassLean*at.y;
  transformed.y+=(at.y*(grassRand-.5)+at.x*(grassSeed-.5))*(grassOther==3?2.2:.7);
}
// Use the same tufts for colour and growth. As individual blades shrink
// below a pixel, retain the tuft colour and lose their lighting contrast.
float grassDetail=1.-smoothstep(uReach.y*.22,uReach.y*.77,grassFar);
float grassRest=lawnRest(grassLot,uDormant),grassWilt=1.;
float grassDrift=mix(grassClump,grassPatchy,.57);
if (grassLot>=0.) grassTone.rgb*=lawnTone(grassLot,grassRest)*(1.+lawnStripe(grassXZ*uAnchor.xy+uAnchor.zw,grassLot,normalize(uEye.xz-grassXZ+1e-3),.01)*(1.-.6*grassRest));
// What nobody waters is green or straw by the month and the country, as the ground under it (render/ground-materials.js).
bool grassMown=grassKind==1 || grassKind==6 || grassKind==8;
if (grassMown && (grassLot<0. || grassLot>=27.)) {
  float dry=clamp(uRest.w*1.1-.04+(grassPatchy-.5)*.4*(1.-uRest.w)*smoothstep(0.,.2,uRest.w),0.,1.),kept=smoothstep(1.07,1.12,grassTone.g/max(grassTone.r,.001))*smoothstep(.3,.6,uRest.w);
  grassTone.rgb=mix(grassTone.rgb,mix(vec3(.121,.135,.082),vec3(.24,.21,.134),dry),(grassLot<0.?.7:.12)*(1.-kept));
  grassWilt=mix(1.,smoothstep(.05,.6,dry),grassLot<0.?.95:.17);
}
// And all that is mown grows green to its edges where it rains, or is let go straw where summers are dry (the ground does the same).
if (grassMown) {
  grassTone.rgb=mix(grassTone.rgb,vec3(.083,.121,.052)*mix(vec3(1.),lawnTone(grassLot,grassRest),.5)*mix(.88,1.1,grassPatchy),.77*uTurf.x);
  // (Each blade asks the texel nearest to it, give or take a step, so that there is no line between two.)
  if (uTurf.x>0.) grassTone.rgb*=mix(vec3(1.),lawnDrift(floor(texelFetch(uTint,ivec2(mod(floor(grassXZ*.5+vec2(grassRand,grassSeed)-.5),${FIELD/2}.)),0).a)/31.-.5+(grassPatchy-.5)*.3),uTurf.x*(1.-grassRest));
  grassTone.rgb=mix(grassTone.rgb,vec3(.24,.21,.134),uTurf.y*(grassLot>=0. && grassLot<9.?.25:.9)*mix(.72,1.,grassPatchy));
}
vec3 grassBase=grassTone.rgb*(1.+.32*grassDetail*(grassHash(grassXZ*3.1)-.5));
grassBase*=mix(mix(vec3(1.18,1.055,.83),vec3(1.05,1.03,.92),grassMown?uTurf.x:0.),vec3(.87,.97,.96),grassDrift);
grassBase*=1.+vec3(.22,.1,-.18)*step(.9,grassSeed)*grassDetail;
grassBase*=mix(vec3(1.),vec3(.72,.97,.84),lawn.x*.85);
grassBase=mix(grassBase,vec3(.21,.185,.115),lawn.y*(.3+.5*grassRand));
// Tall grass that is still growing is green, with last year's straw matted into it by the patch and one stalk in six ripe, less where all round it is green; the rest of the
// straw comes with the autumn (below).
if (grassKind==2) {
  grassBase*=mix(vec3(.86,1.02,.8)*mix(vec3(1.),vec3(.88,1.02,.84),uTurf.x),vec3(1.),uWild.a);
  grassBase=mix(grassBase,vec3(.3,.265,.15)*mix(.7,1.15,grassRand),(1.-uWild.a)*(.1+.3*smoothstep(.45,.85,grassPatchy)+.38*step(.84,grassSeed))*mix(.4,1.,smoothstep(.02,.4,uRest.w)));
  // Tall and in seed, it is pale from the hip up.
  if (grassFoot) grassBase=mix(grassBase,vec3(.31,.28,.185)*mix(.8,1.15,grassRand),(1.-uWild.a)*(.2+.5*t*step(.45,grassSeed)));
}
if (grassKind==4) grassBase=mix(grassBase,vec3(.34,.29,.15),.6);
if (grassKind==6) grassBase=mix(grassBase*vec3(.78,.94,.68),grassBase*vec3(1.06,1.02,.9),step(mix(.62,.2,grassClump),grassRand));
if (grassKind==3) grassBase=mix(grassBase,vec3(.081,.114,.046),.6);
// At rest through winter, the dry and thin first (as ground-materials.js does to the turf), the tips before the roots; tall grass dead and tan.
float grassTip=mix(.62,t,grassDetail);
if (uDormant>0. || uWild.a>0.) {
  float grassRich=clamp(.35+(grassPatchy-.5)*.7,0.,1.),grassGone=grassRest*(1.+(grassTip-.62)*.4);
  float grassDry=grassMown?smoothstep(0.,.3+.27*grassRich,grassGone)*(1.-.25*grassRich)*grassWilt:uWild.a*mix(.92,.6,grassRich*(1.-t));
  grassBase=mix(grassBase,(grassMown?uRest.rgb:uWild.rgb)*mix(.8,1.18,grassRand),clamp(grassDry,0.,1.));
}
// Sheltered roots and straw-coloured tips. Interpolate the finished tint
// across the blade, and tilt the lighting gently with its resting lean.
vGrass=grassBase*mix(vec3(.59,.65,.6),vec3(1.29,1.22,1.09),grassTip);
if (grassOther==1) vGrass=vec3(.42,.41,.35);
else if (grassOther==2) vGrass=vec3(.62,.43,.03);
else if (grassOther==3) vGrass=(grassSeed<.4?vec3(.25,.13,.045):grassSeed<.75?vec3(.29,.2,.07):vec3(.135,.083,.042))*mix(.75,1.15,grassRand);
${TURF_TONE?'vGrass=turfTone(vGrass,grassOther>0?1.:grassKind==2 || grassKind<9 && grassKind!=3 && grassKind!=4 && grassLot<0.?0.:grassKind==1 || grassKind==6 || grassKind==8?grassRest:uWild.a);\n':''}vec2 grassTilt=grassLean*grassDetail*(.09+.18*grassTall);
vec3 objectNormal=vec3(grassTilt.x,1.,grassTilt.y);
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
  const shared={uHeight:{value:heightMap},uCover:{value:coverMap},uTint:{value:tintMap},uEye:{value:new THREE.Vector3()},uTime:{value:0},uBlow:env.uWind,...seasonUniforms,uRest:env.uRest,uWild:env.uWild,uTurf:env.uTurf,uDay:env.uDay,uLitter:env.uLitter,uAnchor,...uniforms};
  const heightAt=world.heightAt ?? ((x,z)=>world.groundAt?.(x,z)?.y ?? 0);
  // tintAt may return [r,g,b], [r,g,b,class], [r,g,b,class,crown] or {tint|color, class}: the ground kit's own lawn colour, linear.
  const read=(x,z)=>world.tintAt?.(x,z) ?? [.11,.16,.05];
  const tintAt=(x,z)=>{const t=read(x,z);return Array.isArray(t)?t:t.tint ?? t.color;};
  const classAt=world.grassClass ?? ((x,z)=>{
    const t=read(x,z),c=Array.isArray(t)?t[3]:t.class ?? t.cls;
    return c==null?null:typeof c==='number'?c:CLASS[c] ?? 0;
  });
  const coverAt=(x,z)=>(world.clearanceAt?.(x,z) ?? 1)<.12?0:classAt(x,z) ?? world.coverAt?.(x,z) ?? 1;
  const rings=RINGS[quality].map((spec,index)=>createRing(spec,index,shared));
  for (const r of rings) object.add(r.mesh);
  let centre=null;
  const stats={read:0,forced:0,fresh:0,stale:0};
  // The most ms a frame reading may take, even what is owed near the eye (Infinity: what is owed is read at once).
  let cap=Infinity;

  const fillHeight=(i,j)=>{height[mod(j,FIELD)*FIELD+mod(i,FIELD)]=heightAt(i+.5,j+.5);};
  const fillCover=(i,j)=>{cover[mod(j,FIELD*FINE)*FIELD*FINE+mod(i,FIELD*FINE)]=coverAt((i+.5)/FINE,(j+.5)/FINE);};
  const fillTint=(i,j)=>{const c=tintAt((i+.5)*2,(j+.5)*2);tint.set([c[0],c[1],c[2],Math.floor(Math.max(0,Math.min(1,.5+(c[5] ?? 0)))*31.99)+.99*(c[4] ?? 0)],(mod(j,FIELD/2)*FIELD/2+mod(i,FIELD/2))*4);};
  // The field is a window about the eye on three wrapped lattices: what stays in it when the eye moves is kept. Each lattice lists
  // rectangles [i0,i1,j0,j1) (texels, world-fixed): `fresh` came into the window and is unread (its cover says UNREAD, which grows
  // nothing); `stale` is read again after a tile came or went, its old texels standing till then. Rows are read nearest first, a
  // share of a millisecond a frame, and at once where a blade could stand (within the reach of the rings): never a finished row again.
  const lattices=[{fill:fillHeight,per:1,side:FIELD,map:heightMap},{fill:fillCover,per:FINE,side:FIELD*FINE,map:coverMap,unread:true},
    {fill:fillTint,per:.5,side:FIELD/2,map:tintMap}].map(l=>({...l,fresh:[],stale:[]}));
  const reach=Math.max(...RINGS[quality].map(r=>r.radius)),need=reach+3.5;
  const windowOf=(l,c)=>[Math.floor(c[0]*l.per)-l.side/2,Math.floor(c[1]*l.per)-l.side/2];
  const blank=(l,r)=>{
    if (!l.unread) return;
    const s=l.side,i0=mod(r[0],s),n=r[1]-r[0];
    for (let j=r[2];j<r[3];j++) {const o=mod(j,s)*s;if (i0+n<=s) cover.fill(UNREAD,o+i0,o+i0+n);else {cover.fill(UNREAD,o+i0,o+s);cover.fill(UNREAD,o,o+i0+n-s);}}
  };
  const enter=(l,r,join=true)=>{
    if (r[0]>=r[1] || r[2]>=r[3]) return;
    // A wide and deep rectangle (a jump) goes in squares 8 m across, so that what is owed at once is about the reach, not whole lines of the field.
    const w=8*l.per;
    if (r[1]-r[0]>w && r[3]-r[2]>w) {for (let j=r[2];j<r[3];j+=w) for (let i=r[0];i<r[1];i+=w) enter(l,[i,Math.min(r[1],i+w),j,Math.min(r[3],j+w)],false);return;}
    blank(l,r);
    // A steady eye adds a strip a frame beside the last: one rectangle, while it stays a strip.
    const q=join && l.fresh.at(-1),strip=(i0,i1,j0,j1)=>i1-i0<=w || j1-j0<=w;
    if (q && q[0]===r[0] && q[1]===r[1] && (q[3]===r[2] || q[2]===r[3]) && strip(q[0],q[1],Math.min(q[2],r[2]),Math.max(q[3],r[3]))) {q[2]=Math.min(q[2],r[2]);q[3]=Math.max(q[3],r[3]);}
    else if (q && q[2]===r[2] && q[3]===r[3] && (q[1]===r[0] || q[0]===r[1]) && strip(Math.min(q[0],r[0]),Math.max(q[1],r[1]),q[2],q[3])) {q[0]=Math.min(q[0],r[0]);q[1]=Math.max(q[1],r[1]);}
    else l.fresh.push(r);
  };
  const shift=(l,from,to)=>{
    const [a,b]=windowOf(l,to),s=l.side,old=from && windowOf(l,from);
    if (old && old[0]===a && old[1]===b) return;
    const clip=r=>{r[0]=Math.max(r[0],a);r[1]=Math.min(r[1],a+s);r[2]=Math.max(r[2],b);r[3]=Math.min(r[3],b+s);return r[0]<r[1] && r[2]<r[3];};
    if (!old || Math.abs(a-old[0])>=s || Math.abs(b-old[1])>=s) {
      l.fresh=[];l.stale=[];
      enter(l,[a,a+s,b,b+s]);
      return;
    }
    l.fresh=l.fresh.filter(clip);l.stale=l.stale.filter(clip);
    const [p,q]=old;
    // Columns that came in, every row; then rows that came in, over the columns both windows hold.
    if (a>p) enter(l,[p+s,a+s,b,b+s]);else if (a<p) enter(l,[a,p,b,b+s]);
    const c0=Math.max(a,p),c1=Math.min(a,p)+s;
    if (b>q) enter(l,[c0,c1,q+s,b+s]);else if (b<q) enter(l,[c0,c1,b,q]);
  };
  // Lines of a list nearest the eye first: a wide rectangle by rows, a tall one by columns, from the end nearer the eye (one the eye's
  // row or column runs through is split there, so its nearest line is an end).
  const readRows=(l,list,ex,ez,limit,quota,end,stop)=>{
    let n=0;
    const ei=Math.floor(ex),ej=Math.floor(ez),L2=limit*limit;
    for (let k=0;k<list.length;k++) {
      const r=list[k];
      if (r[1]-r[0]>=r[3]-r[2]) {if (ej>r[2] && ej<r[3]-1) {list.push([r[0],r[1],ej+1,r[3]]);r[3]=ej+1;}}
      else if (ei>r[0] && ei<r[1]-1) {list.push([ei+1,r[1],r[2],r[3]]);r[1]=ei+1;}
    }
    for (;;) {
      let best=null,line=0,d2=Infinity;
      for (const r of list) {
        if (r[0]>=r[1] || r[2]>=r[3]) continue;
        let d,at;
        if (r[1]-r[0]>=r[3]-r[2]) {at=Math.abs(r[2]+.5-ez)<=Math.abs(r[3]-.5-ez)?r[2]:r[3]-1;const dx=ex<r[0]?r[0]-ex:ex>r[1]?ex-r[1]:0,dz=at+.5-ez;d=dx*dx+dz*dz;}
        else {at=Math.abs(r[0]+.5-ex)<=Math.abs(r[1]-.5-ex)?r[0]:r[1]-1;const dz=ez<r[2]?r[2]-ez:ez>r[3]?ez-r[3]:0,dx=at+.5-ex;d=dx*dx+dz*dz;}
        if (d<d2) {d2=d;best=r;line=at;}
      }
      if (!best || d2>=L2 && n>=quota && performance.now()>=end || (n || d2>=L2) && performance.now()>=stop) break;
      // (Of what is owed a line is read however late it is: on a machine so busy that the time is gone before the first one the ground would stay bare,
      // and a frame that read nothing owed means that nothing is.)
      let m;
      if (best[1]-best[0]>=best[3]-best[2]) {for (let i=best[0];i<best[1];i++) l.fill(i,line);m=best[1]-best[0];if (line===best[2]) best[2]++;else best[3]--;}
      else {for (let j=best[2];j<best[3];j++) l.fill(line,j);m=best[3]-best[2];if (line===best[0]) best[0]++;else best[1]--;}
      n+=m;
      if (d2<L2) stats.forced+=m;
    }
    for (let k=list.length-1;k>=0;k--) if (list[k][0]>=list[k][1] || list[k][2]>=list[k][3]) list.splice(k,1);
    if (n) l.map.needsUpdate=true;
    stats.read+=n;
    return n;
  };
  // A blade's range is a straight line from the eye, so from high up only a small disc below can hold any, sqrt(reach²-height²) across to
  // the side: just that is owed at once. The height is taken over the ground of each square all round, not over what lies right below:
  // a hillside beside the eye can be nearer than the valley floor.
  const ribs=new Float32Array(RIBS*RIBS).fill(NaN),ribAt=new Int32Array(RIBS*RIBS*2);
  const rib=(i,j)=>{
    const o=mod(j,RIBS)*RIBS+mod(i,RIBS);
    if (Number.isNaN(ribs[o]) || ribAt[o*2]!==i || ribAt[o*2+1]!==j) {ribs[o]=heightAt(i*RIB,j*RIB);ribAt[o*2]=i;ribAt[o*2+1]=j;}
    return ribs[o];
  };
  const sideways=(eye,above)=>{
    if (above<HIGH) return need;
    const ci=Math.floor(eye.x/RIB),cj=Math.floor(eye.z/RIB),n=Math.ceil(reach/RIB);
    let far=0;
    for (let j=cj-n;j<=cj+n;j++) for (let i=ci-n;i<=ci+n;i++) {
      const dx=Math.max(i*RIB-eye.x,0,eye.x-(i+1)*RIB),dz=Math.max(j*RIB-eye.z,0,eye.z-(j+1)*RIB),d2=dx*dx+dz*dz;
      if (d2>=reach*reach) continue;
      // The square's highest corner, and a little for what stands up between corners.
      const dy=Math.max(0,eye.y-Math.max(rib(i,j),rib(i+1,j),rib(i,j+1),rib(i+1,j+1))-.5),r2=reach*reach-dy*dy;
      if (d2<r2) far=Math.max(far,Math.min(Math.sqrt(r2),Math.sqrt(d2)+RIB*1.42));
    }
    return Math.min(need,far+need-reach);
  };
  // At full speed over ground out of reach the field falls behind, and a rise that comes within reach then owes it all in one frame. From
  // half the reach up a blade is finer than a pixel (beside a picture without any, no lawn can be told apart), so there it comes over a few.
  const work=(eye,owed,above,spare=SPARE)=>{
    const now=performance.now(),end=now+spare,stop=now+(above<reach/2?cap:Math.min(cap,ALOFT));
    stats.read=stats.forced=0;
    for (const l of lattices) readRows(l,l.fresh,eye.x*l.per,eye.z*l.per,owed*l.per,0,end,stop);
    // What is read again goes at least as fast as a sixteenth of the field a frame.
    for (const l of lattices) readRows(l,l.stale,eye.x*l.per,eye.z*l.per,0,Math.ceil(l.side/ROWS)*l.side,end,stop);
    stats.fresh=lattices.reduce((s,l)=>s+l.fresh.reduce((t,r)=>t+(r[1]-r[0])*(r[3]-r[2]),0),0);
    stats.stale=lattices.reduce((s,l)=>s+l.stale.reduce((t,r)=>t+(r[1]-r[0])*(r[3]-r[2]),0),0);
  };

  return {object,rings,stats,
    /** A game may bound the ms read a frame: blades near the eye then come over a few frames after a fast move instead of in one long one. */
    get cap() {return cap;},set cap(v) {cap=v;},
    /** Where the field stands: [x,z] metres, or null before the first look. */
    get centre() {return centre && [...centre];},
    /** Re-read ground data, e.g. after a tile near the camera arrived or left: inside bounds [w,n,e,s] (metres), or everywhere, over the next frames. */
    invalidate(bounds=null) {
      if (!centre) return;
      ribs.fill(NaN);
      for (const l of lattices) {
        const [a,b]=windowOf(l,centre),s=l.side,p=l.per;
        const r=bounds?[Math.max(a,Math.floor(bounds[0]*p)-1),Math.min(a+s,Math.ceil(bounds[2]*p)+1),Math.max(b,Math.floor(bounds[1]*p)-1),Math.min(b+s,Math.ceil(bounds[3]*p)+1)]:[a,a+s,b,b+s];
        if (r[0]>=r[1] || r[2]>=r[3]) continue;
        l.stale=l.stale.filter(q=>q[0]<r[0] || q[1]>r[1] || q[2]<r[2] || q[3]>r[3]);
        l.stale.push(r);
      }
    },
    /** seen=false: the field is read toward this eye but nothing is drawn (a stand-in eye walking ahead): no reads are owed at once,
     *  and spare ms a frame go to reading (a picture that has just cut far away reads its new ground over a few frames). */
    update(camera,time=0,seen=true,spare=SPARE) {
      const eye=shared.uEye.value.setFromMatrixPosition(camera.matrixWorld),next=[Math.round(eye.x),Math.round(eye.z)];
      shared.uTime.value=time%3600;
      const ground=heightAt(eye.x,eye.z),above=eye.y-ground;
      // High above the ground every blade has already shrunk away; the field follows while the eye may come down to it soon.
      const drawn=seen && above<reach;
      object.visible=drawn;
      if (!drawn && above>=reach*3) return;
      if (!centre || centre[0]!==next[0] || centre[1]!==next[1]) {
        for (const l of lattices) shift(l,centre,next);
        centre=next;
      }
      work(eye,drawn?sideways(eye,above):0,above,spare);
      if (!drawn) return;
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
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+TURF_TONE+vertexHead)
      .replace('#include <beginnormal_vertex>',vertexBody)
      .replace('#include <begin_vertex>','');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 vGrass;\n')
      .replace('#include <map_fragment>','diffuseColor.rgb=vGrass;')
      .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <envmap_fragment>','');
    relook(shader,'grass');
  };
  material.customProgramCacheKey=()=>'vegetation-grass-15'+lookKey();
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
