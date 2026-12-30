// Every individual of every grown tree in one texture, of every bush in another: a vertex shader reads the corners of whichever an instance is,
// so one draw per stretch of distance serves a whole mixed wood. Which individual a row is, is told by the whole turns in its yaw. Main thread.
import * as THREE from 'three';
import {roster} from './kinds.js';
import {BUSHES,BUSH_QUADS,bushRoster} from './bushes.js';
import {TREE_REFERENCE} from './glsl.js';
import {QUADS,WINTER,WORDS} from './model.js';
import {FORM_SIZE} from './species.js';
import {LAYER} from './layers.js';
import {boughOf,gainOf,growOf} from './calibration.js';
import {grown} from './grow-worker.js';

const WIDTH=2048,TAU=Math.PI*2;
export const KIND_TEXELS=4;

/** Grown by a few workers at once; without workers, here. */
async function growAll(list) {
  let workers=[];
  try {workers=Array.from({length:Math.min(6,Math.max(1,(navigator.hardwareConcurrency ?? 4)-2),list.length)},()=>new Worker(new URL('./grow-worker.js',import.meta.url),{type:'module'}));} catch {workers=[];}
  if (!workers.length) return list.map(grown);
  const out=new Array(list.length);let next=0;
  await Promise.all(workers.map(w=>new Promise(done=>{
    const send=()=>{if (next<list.length) {const id=next++;w.postMessage({id,...list[id]});w.current=id;} else {w.terminate();done();}};
    w.onmessage=({data})=>{out[data.id]=data.out;send();};
    // One that cannot run leaves its work to this thread.
    w.onerror=e=>{e.preventDefault?.();out[w.current]=grown(list[w.current]);send();};
    send();
  })));
  return out;
}

/** The grown trees and the bushes: a table of models each, for the same shaders. -> {trees, bushes} */
export async function createGroves({quality='balanced'}={}) {
  const trees=roster(quality),bushes=bushRoster(quality),models=await growAll([...trees,...bushes]);
  return {trees:groveOf(trees,models.slice(0,trees.length),{quads:QUADS,reference:TREE_REFERENCE}),bushes:groveOf(bushes,models.slice(trees.length),{quads:BUSH_QUADS,reference:2})};
}
function groveOf(list,models,{quads:QUADS,reference}) {
  const height=Math.ceil(list.length*QUADS*4*WORDS/4/WIDTH),data=new Uint32Array(WIDTH*height*4);
  // Bare, a tree is drawn of its branches and twigs, laid over the rest (materials.js TWIGS_DRAWN), and of its trunk and limbs, solid: which
  // quads those are, first to leave last; the twigs from the front of its share of the list, the solid wood from the back.
  const order=new Uint16Array(WIDTH*Math.ceil(list.length*QUADS/WIDTH)).fill(65535),bare={twigs:[],bark:[]};
  models.forEach((m,i)=>{
    const twigs=[],bark=[];
    m.ranks.forEach((r,k)=>{const flags=m.data[k*4*WORDS+6]>>>16&255;if (flags&20) return;(flags&3?twigs:bark).push([r>=WINTER-.001?r-WINTER:r,k]);});
    for (const own of [twigs,bark]) own.sort((a,b)=>a[0]-b[0]);
    twigs.forEach(([,k],j)=>{order[i*QUADS+j]=k;});bark.forEach(([,k],j)=>{order[(i+1)*QUADS-1-j]=k;});
    bare.twigs.push(twigs.map(o=>o[0]));bare.bark.push(bark.map(o=>o[0]));
  });
  const orders=new THREE.DataTexture(order,WIDTH,order.length/WIDTH,THREE.RedIntegerFormat,THREE.UnsignedShortType);
  orders.internalFormat='R16UI';orders.minFilter=orders.magFilter=THREE.NearestFilter;orders.unpackAlignment=2;orders.needsUpdate=true;
  // Places a plant leaves empty leave first.
  models.forEach((m,i)=>{data.set(m.data,i*QUADS*4*WORDS);for (let k=m.data.length+3;k<QUADS*4*WORDS;k+=WORDS) data[i*QUADS*4*WORDS+k]=65535;m.data=null;});
  const corners=new THREE.DataTexture(data,WIDTH,height,THREE.RGBAIntegerFormat,THREE.UnsignedIntType);
  corners.internalFormat='RGBA32UI';corners.minFilter=corners.magFilter=THREE.NearestFilter;corners.generateMipmaps=false;corners.unpackAlignment=4;corners.needsUpdate=true;
  // Sent once: not kept twice.
  corners.onUpdate=()=>{corners.image={data:null,width:WIDTH,height};corners.onUpdate=null;};
  // Of each: height, radius, how much what stays grows, size of its branch cards; gain far off, whether a small one has fewer twigs (else
  // it is smaller all over); its flowers' two colours, and the days they open and go.
  const table=new Float32Array(list.length*KIND_TEXELS*4);
  list.forEach(({form},i)=>{
    const b=BUSHES[form]?.bloom;
    table.set([...FORM_SIZE[form],growOf(form),boughOf(form),...gainOf(form,'far'),/tuft|leaves|stalks/.test(BUSHES[form]?.make)?0:1,...(b?[...b.colours[0],b.from,...b.colours[1],b.to]:[0,0,0,0,0,0,0,0])],i*KIND_TEXELS*4);
  });
  const kinds=new THREE.DataTexture(table,KIND_TEXELS,list.length,THREE.RGBAFormat,THREE.FloatType);
  kinds.needsUpdate=true;
  const index=new Uint16Array(QUADS*6),of={};
  for (let i=0;i<QUADS;i++) {const a=i*4;index.set([a,a+1,a+2,a,a+2,a+3],i*6);}
  const place=new THREE.BufferAttribute(new Int8Array(QUADS*4*4),4,true);
  list.forEach(({form},i)=>(of[form]??=[]).push(i));
  /** The first n quads of whichever plant. */
  const geometry=n=>{
    const g=new THREE.BufferGeometry();
    // Never read (the shader looks up its corners), but what every geometry is expected to have.
    g.setAttribute('position',place);g.setAttribute('normal',place);
    g.setIndex(new THREE.BufferAttribute(n<QUADS?index.subarray(0,n*6):index,1));
    return g;
  };
  /** Most quads any individual (of these forms) still shows when a share `keep` of its ranks is left; part: of the 'twigs' or the 'bark' of a bare one. */
  const quadsAt=(keep,forms=null,part=null)=>{
    let most=0;
    models.forEach(({form,ranks:leafy},i)=>{const ranks=part?bare[part][i]:leafy;if (forms && !forms(form)) return;let lo=0,hi=ranks.length;while (lo<hi) {const m=(lo+hi)>>1;if (ranks[m]<keep*1.28+1e-4) lo=m+1;else hi=m;}most=Math.max(most,lo);});
    return most;
  };
  return {models,list,of,corners,kinds,geometry,quadsAt,reference,uniforms:{uGrove:{value:corners},uGroveBare:{value:orders},uKinds:{value:kinds},uGroveShape:{value:new THREE.Vector2(QUADS*4,reference)}},
    /** After a change of calibration.js at run time (bench). */
    retable(form,{grow,bough,gain}) {for (const i of of[form]) {const o=i*KIND_TEXELS*4;if (grow!==undefined) table[o+2]=grow;if (bough!==undefined) table[o+3]=bough;if (gain) table.set(gain,o+4);}kinds.needsUpdate=true;},
    dispose() {corners.dispose();orders.dispose();kinds.dispose();}};
}
/** Yaw and individual in one number: clear of both ends of the turn, or the rounding of a 32-bit number makes a tree at yaw 0 the one before it. */
export const withModel=(yaw,model)=>((yaw%TAU)+TAU)%TAU*.9998+.0006+model*TAU;
export const modelOf=turned=>Math.floor(turned/TAU);

/** What a vertex shader needs to be such a tree: the names of the vertex attributes stand for what is looked up. */
export const PULL=`
uniform highp usampler2D uGrove;
uniform highp sampler2D uKinds;
// Corners of each individual; the height (m) at which distances are taken as they are.
uniform highp vec2 uGroveShape;
#if defined( VEG_TWIGS ) || defined( VEG_BARK )
uniform highp usampler2D uGroveBare;
#endif
// The corner this vertex is, of those of its individual.
int pullAt;
vec3 pullPosition;vec3 pullNormal;vec2 pullUv;vec4 pullData;vec4 pullRoot;float pullRank;vec2 pullSize;vec4 pullKind;vec4 pullGain;float pullSalt;int pullFlags;bool pullNeedles;
// From end to end of a leaf card, for those that grow and shrink with distance (vegBend).
vec3 pullWay=vec3(0.);
#define position pullPosition
#define normal pullNormal
#define uv pullUv
#define vegData pullData
#define vegRoot pullRoot
#define vegRank pullRank
#define uSize pullSize
// The kind, and when this corner's card leaves.
float vegKindOf(int model) {
  pullKind=texelFetch(uKinds,ivec2(0,model),0);pullSize=vec2(pullKind.x,uGroveShape.y);
  pullAt=gl_VertexID;
#if defined( VEG_TWIGS ) || defined( VEG_BARK )
  int most=int(uGroveShape.x)>>2,nth=gl_VertexID>>2;
#ifdef VEG_BARK
  nth=most-1-nth;
#endif
  nth+=model*most;uint own=texelFetch(uGroveBare,ivec2(nth&${WIDTH-1},nth/${WIDTH}),0).r;
  if (own==65535u) return 9.;
  pullAt=int(own)*4+(gl_VertexID&3);
#endif
  int at=(model*int(uGroveShape.x)+pullAt)*2;return float(texelFetch(uGrove,ivec2(at&${WIDTH-1},at/${WIDTH}),0).w&65535u)*(2./65535.);
}
// Its place and look, after vegKindOf.
void vegPull(int model) {
  int at=(model*int(uGroveShape.x)+pullAt)*2;
  ivec2 c=ivec2(at&${WIDTH-1},at/${WIDTH});
  uvec4 a=texelFetch(uGrove,c,0),b=texelFetch(uGrove,c+ivec2(1,0),0);
  uvec2 r=uvec2(a.y>>16,a.z);
  pullPosition=vec3(a.x&65535u,a.x>>16,a.y&65535u)*(48./65535.)-16.;
  pullRoot=vec4(vec3(r.x,r.y&65535u,r.y>>16)*(48./65535.)-16.,float(a.w>>16)*(40./65535.));
  pullRank=float(a.w&65535u)*(2./65535.);
  pullNormal=(vec3(b.x&255u,b.x>>8&255u,b.x>>16&255u)-128.)/127.;
  pullUv=vec2(b.y&65535u,b.y>>16)*(34./65535.)-1.;
  pullFlags=int(b.z>>16&255u);
  int layer=int(b.z&255u);
  pullNeedles=layer>=${LAYER.twig_longpine} && layer<=${LAYER.twig_juniper} || layer>=${LAYER.bough_longpine};
  // As shape.js has it: layer (+128: thins out as it turns edge-on), occlusion, flex, leaf.
  pullData=vec4(float(b.z&255u)+((pullFlags&8)!=0?128.:0.),float(b.x>>24),float(b.z>>8&255u),(pullFlags&1)!=0?255.:0.);
  pullSalt=float(b.z>>24)/255.;
  pullGain=texelFetch(uKinds,ivec2(1,model),0);
}
// The other end of a card's side: from it the way the card grows.
vec3 vegAcross(int model) {
  int at=(model*int(uGroveShape.x)+(pullAt^3))*2;uvec4 a=texelFetch(uGrove,ivec2(at&${WIDTH-1},at/${WIDTH}),0);
  return vec3(a.x&65535u,a.x>>16,a.y&65535u)*(48./65535.)-16.;
}
// Bare, a card of twigs turns about its own stem to the eye: twigs stand round it every way, and a flat card seen from its edge would be none.
void vegTurnTwigs(int model,vec3 eye) {
  if ((pullFlags&1)==0 || (pullFlags&20)!=0) return;
  vec3 other=vegAcross(model),way=(pullAt&3)<2?other-pullPosition:pullPosition-other,middle=pullRoot.xyz+((pullAt&3)<2?vec3(0.):way),half_=pullPosition-middle;
  vec3 side=cross(way,eye-pullRoot.xyz);
  float l=length(side);
  if (l>.02*length(way)) pullPosition=middle+side/l*length(half_)*((pullAt+1&3)<2?-1.:1.);
}
// In leaf a card lies as it grew, whoever looks: one that turns to the eye, by ever so little, stirs with every step. But it is bent along its
// diagonal, as no real spray is flat: two halves that face two ways, one of them always seen. A whole branch, which is two that cross, less.
// changing: it is where distance changes its size.
void vegBend(int model,bool changing) {
  if ((pullFlags&27)!=9) return; // twigs alone: neither flowers, nor stalks and blades, which hang together
  bool bent=(pullAt&1)!=0;changing=changing && (pullFlags&4)==0;
  if (!bent && !changing) return;
  vec3 other=vegAcross(model),way=(pullAt&3)<2?other-pullPosition:pullPosition-other,wide=pullPosition-pullRoot.xyz-((pullAt&3)<2?vec3(0.):way);
  if (changing) pullWay=way;
  if (bent) pullPosition+=cross(wide,way)/max(length(way),1e-4)*((pullAt&3)<2?1.:-1.)*(pullSalt<.5?1.:-1.)*((pullFlags&4)!=0?.4:.75);
}
// The card at the size distance gives it (size), about its own middle: from its twig, every leaf of it would slide outward as one comes
// or goes, half as far again. at: this corner, own: the size it has of itself.
vec3 vegAbout(vec3 at,float own,float size) {return mix(pullRoot.xyz+pullWay*(.5*own),at,size);}
// Thin branches are bands that turn to the eye (its place in the tree's own frame): their line is kept as the normal, half their width in the root.
void vegRibbon(vec3 eye) {
  if ((pullFlags&2)==0) return;
  vec3 axis=normalize(pullNormal),to=normalize(eye-pullRoot.xyz),side=cross(axis,to);
  float l=length(side),r=distance(pullPosition,pullRoot.xyz),s=(pullAt+1&3)<2?-1.:1.;
  side=l>.02?side/l:vec3(1.,0.,0.);
  pullPosition=pullRoot.xyz+side*(s*r);
  pullNormal=normalize(cross(side,axis)+side*(s*.85));
  // A flower shows the eye its face and the sky its petals.
  if ((pullFlags&16)!=0) pullNormal=normalize(pullNormal*.7+axis+vec3(0.,.5,0.));
}
/** How far a flower is open, 0..1: each in its own place of the weeks its kind has. */
float vegBloomed(int model,float day) {
  float from=texelFetch(uKinds,ivec2(2,model),0).w,to=texelFetch(uKinds,ivec2(3,model),0).w,d=day<from-20.?day+365.:day,own=(pullSalt-.5)*.3*min(to-from,60.);
  return smoothstep(from+own-4.,from+own+6.,d)*(1.-smoothstep(to+own-5.,to+own+7.,d));
}
vec3 vegBloomColour(int model,float seed) {return mix(texelFetch(uKinds,ivec2(2,model),0).rgb,texelFetch(uKinds,ivec2(3,model),0).rgb,smoothstep(.1,.9,seed));}
`;
