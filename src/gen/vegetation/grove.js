// Every individual of every grown tree in one texture: a vertex shader reads the corners of whichever tree an instance is, so one draw per
// stretch of distance serves a whole mixed wood. Which individual a row is, is told by the whole turns in its yaw. Main thread.
import * as THREE from 'three';
import {GROWN,roster} from './kinds.js';
import {QUADS,WORDS} from './model.js';
import {FORM_SIZE} from './species.js';
import {LAYER} from './layers.js';
import {boughOf,gainOf,growOf} from './calibration.js';
import {grown} from './grow-worker.js';

const WIDTH=2048,TAU=Math.PI*2;
export const KIND_TEXELS=2;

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

export async function createGrove({quality='balanced'}={}) {
  const list=roster(quality),models=await growAll(list),height=Math.ceil(list.length*QUADS*4*WORDS/4/WIDTH),data=new Uint32Array(WIDTH*height*4);
  // Places a tree leaves empty leave first.
  models.forEach((m,i)=>{data.set(m.data,i*QUADS*4*WORDS);for (let k=m.data.length+3;k<QUADS*4*WORDS;k+=WORDS) data[i*QUADS*4*WORDS+k]=65535;m.data=null;});
  const corners=new THREE.DataTexture(data,WIDTH,height,THREE.RGBAIntegerFormat,THREE.UnsignedIntType);
  corners.internalFormat='RGBA32UI';corners.minFilter=corners.magFilter=THREE.NearestFilter;corners.generateMipmaps=false;corners.unpackAlignment=4;corners.needsUpdate=true;
  // Sent once: not kept twice.
  corners.onUpdate=()=>{corners.image={data:null,width:WIDTH,height};corners.onUpdate=null;};
  const table=new Float32Array(list.length*KIND_TEXELS*4);
  list.forEach(({form},i)=>table.set([...FORM_SIZE[form],growOf(form),boughOf(form),...gainOf(form,'far'),1],i*KIND_TEXELS*4));
  const kinds=new THREE.DataTexture(table,KIND_TEXELS,list.length,THREE.RGBAFormat,THREE.FloatType);
  kinds.needsUpdate=true;
  const index=new Uint16Array(QUADS*6);
  for (let i=0;i<QUADS;i++) {const a=i*4;index.set([a,a+1,a+2,a,a+2,a+3],i*6);}
  const place=new THREE.BufferAttribute(new Int8Array(QUADS*4*4),4,true),of=Object.fromEntries(GROWN.map(f=>[f,[]]));
  list.forEach(({form},i)=>of[form].push(i));
  /** The first n quads of whichever tree. */
  const geometry=n=>{
    const g=new THREE.BufferGeometry();
    // Never read (the shader looks up its corners), but what every geometry is expected to have.
    g.setAttribute('position',place);g.setAttribute('normal',place);
    g.setIndex(new THREE.BufferAttribute(n<QUADS?index.subarray(0,n*6):index,1));
    return g;
  };
  /** Most quads any individual still shows when a share `keep` of its ranks is left. */
  const quadsAt=keep=>{
    let most=0;
    for (const {ranks} of models) {let lo=0,hi=ranks.length;while (lo<hi) {const m=(lo+hi)>>1;if (ranks[m]<keep*1.28+1e-4) lo=m+1;else hi=m;}most=Math.max(most,lo);}
    return most;
  };
  return {models,list,of,corners,kinds,geometry,quadsAt,uniforms:{uGrove:{value:corners},uKinds:{value:kinds}},
    /** After a change of calibration.js at run time (bench). */
    retable(form,{grow,bough,gain}) {for (const i of of[form]) {if (grow!==undefined) table[i*8+2]=grow;if (bough!==undefined) table[i*8+3]=bough;if (gain) table.set(gain,i*8+4);}kinds.needsUpdate=true;},
    dispose() {corners.dispose();kinds.dispose();}};
}
/** Yaw and individual in one number. */
export const withModel=(yaw,model)=>((yaw%TAU)+TAU)%TAU*.99999+model*TAU;
export const modelOf=turned=>Math.floor(turned/TAU);

/** What a vertex shader needs to be such a tree: the names of the vertex attributes stand for what is looked up. */
export const PULL=`
uniform highp usampler2D uGrove;
uniform highp sampler2D uKinds;
vec3 pullPosition;vec3 pullNormal;vec2 pullUv;vec4 pullData;vec4 pullRoot;float pullRank;vec2 pullSize;vec4 pullKind;vec3 pullGain;float pullSalt;int pullFlags;bool pullNeedles;
#define position pullPosition
#define normal pullNormal
#define uv pullUv
#define vegData pullData
#define vegRoot pullRoot
#define vegRank pullRank
#define uSize pullSize
// The kind, and when this corner's card leaves.
float vegKindOf(int model) {
  pullKind=texelFetch(uKinds,ivec2(0,model),0);pullSize=vec2(pullKind.x,12.);
  int at=(model*${QUADS*4}+gl_VertexID)*2;return float(texelFetch(uGrove,ivec2(at&${WIDTH-1},at/${WIDTH}),0).w&65535u)*(2./65535.);
}
// Its place and look, after vegKindOf.
void vegPull(int model) {
  int at=(model*${QUADS*4}+gl_VertexID)*2;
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
  pullGain=texelFetch(uKinds,ivec2(1,model),0).rgb;
}
// Thin branches are bands that turn to the eye (its place in the tree's own frame): their line is kept as the normal, half their width in the root.
void vegRibbon(vec3 eye) {
  if ((pullFlags&2)==0) return;
  vec3 axis=normalize(pullNormal),to=normalize(eye-pullRoot.xyz),side=cross(axis,to);
  float l=length(side),r=distance(pullPosition,pullRoot.xyz),s=pullUv.x<.5?-1.:1.;
  side=l>.02?side/l:vec3(1.,0.,0.);
  pullPosition=pullRoot.xyz+side*(s*r);
  pullNormal=normalize(cross(side,axis)+side*(s*.85));
}
`;
