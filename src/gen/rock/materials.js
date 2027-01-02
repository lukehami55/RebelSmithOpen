// Main thread. One material for faces and stones: the kit's tones (kinds.js) under one of five scanned surfaces, laid on from three
// sides so nothing stretches on a wall. Lightness and relief are the scan's; no colour comes from it, nor from the aerial picture.
import * as THREE from 'three';
import data from '../../../public/assets/rock/stones.json' with {type:'json'};
import {withDissolve} from '../../render/instancer.js';
import {seasonal} from '../../render/season-shade.js';
import {uAnchor} from '../../render/anchor.js';
import {SCANS} from './kinds.js';

const SIZE=1024,WALL_RANGE=140;
/** Even grey until a place has rock: then the scans are fetched, once. load(renderer): true once they are on the card (or cannot be had
 *  just now: nobody waits for those). */
function scans(base) {
  const blank=new Uint8Array(4*SCANS.length).map((_,i)=>i%4===3?255:128),texture=new THREE.DataArrayTexture(blank,1,1,SCANS.length);
  const dress=t=>Object.assign(t,{format:THREE.RGBAFormat,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,anisotropy:4,colorSpace:THREE.NoColorSpace,needsUpdate:true});
  const uniform={value:dress(texture)};
  let asked=false,there=typeof OffscreenCanvas==='undefined';
  const frame=()=>new Promise(done=>requestAnimationFrame(done)),fetchAll=async renderer=>{
    if (asked || typeof fetch==='undefined' || typeof OffscreenCanvas==='undefined') return;
    asked=true;
    try {
      const pictures=await Promise.all(SCANS.map(async n=>createImageBitmap(await (await fetch(`${base}${n}.webp`)).blob(),{colorSpaceConversion:'none'})));
      const full=dress(new THREE.DataArrayTexture(new Uint8Array(SIZE*SIZE*4*SCANS.length),SIZE,SIZE,SCANS.length)),all=full.image.data;
      // One at a time to the card: all twenty megabytes with the first rock in view held that frame for fifty milliseconds.
      for (const [k,picture] of pictures.entries()) {
        const ctx=new OffscreenCanvas(SIZE,SIZE).getContext('2d',{willReadFrequently:true});
        ctx.drawImage(picture,0,0,SIZE,SIZE);
        all.set(ctx.getImageData(0,0,SIZE,SIZE).data,k*SIZE*SIZE*4);
        picture.close();
        await frame();
        full.addLayerUpdate(k);
        full.needsUpdate=true;
        renderer.initTexture(full);
        await frame();
      }
      full.image.data=null;
      uniform.value=full;
      texture.dispose();
      there=true;
    } catch (error) {console.warn('Rock scans did not arrive',error.message);there=true;setTimeout(()=>{asked=false;},15000);}
  };
  return {uniform,load:renderer=>{fetchAll(renderer);return there;}};
}

const PARS=/* glsl */`
varying vec3 vRock;varying vec4 vMark;varying vec2 vTurn;varying vec4 vLie;
uniform mediump sampler2DArray rockScan;
vec3 rockN,rockF; // with its relief; of the plain face
// Into the frame its layers and cracks lie in, and back.
vec3 rockIn(vec3 p){float u=p.x*vLie.x+p.z*vLie.y;return vec3(u*vLie.z+p.y*vLie.w,p.y*vLie.z-u*vLie.w,p.z*vLie.x-p.x*vLie.y);}
vec3 rockOut(vec3 q){float u=q.x*vLie.z-q.y*vLie.w;return vec3(u*vLie.x-q.z*vLie.y,q.y*vLie.z+q.x*vLie.w,u*vLie.y+q.z*vLie.x);}
float rHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rHash(i),rHash(i+vec2(1,0)),f.x),mix(rHash(i+vec2(0,1)),rHash(i+vec2(1,1)),f.x),f.y);}
// How light the scan is here (1: its mean) and its relief along u and v. Farther off a wider laying of the same scan takes over, so its repeat is never seen.
vec3 rockTap(vec2 uv,vec2 dx,vec2 dy,float size,float layer,float wide){
  vec3 t=textureGrad(rockScan,vec3(uv/size,layer),dx/size,dy/size).xyz;
  if (wide>0.) {float s=size*3.7;t=mix(t,textureGrad(rockScan,vec3(uv.yx/s*vec2(1.,-1.)+.31,layer),dx.yx/s*vec2(1.,-1.),dy.yx/s*vec2(1.,-1.)).yyy*vec3(0.,1.,0.)+vec3(.5,0.,.5),wide*.55);}
  return vec3(4.*t.y*t.y,(t.x-.5)*2.,(t.z-.5)*2.);
}
// Thin beds show where weather has picked them out. All over a big block they looked like the grain of a plank: between such places the rock is plain.
vec3 rockLay(vec2 uv,vec2 dx,vec2 dy,float size,float layer,float wide,float plain){
  vec3 t=plain<.98?rockTap(uv,dx,dy,size,layer,wide):vec3(0.);
  return plain>.02?mix(t,rockTap(uv,dx,dy,6.,4.,wide),plain):t;
}
`;
const BODY=/* glsl */`
{
  // A sliver less than a pixel wide has no slope to be read: such a pixel looks up. (A broken normal is a spark that the glow makes a lamp of.)
  vec3 rx=dFdx(vRock),ry=dFdy(vRock),N=cross(rx,ry);
  float flat_=dot(N,N);N=flat_>1e-20 && flat_<1e8?N*inversesqrt(flat_):vec3(0.,1.,0.);
  rockF=N;
  vec3 P=rockIn(vRock),px=rockIn(rx),py=rockIn(ry);
  float layer=floor(vMark.a*5.+.02),drilled=step(.2,fract(vMark.a*5.+.02)),size=layer<.5?8.:layer<1.5?2.9:layer<2.5?4.3:layer<3.5?5.:7.,range=length(vViewPosition),wide=smoothstep(18.,70.,range);
  vec3 f=abs(rockIn(N));f*=f;f*=f;f/=f.x+f.y+f.z;f=max(f-.1,0.);f/=f.x+f.y+f.z; // (a side that weighs next to nothing is not read)
  float plain=layer>.5 && layer<1.5?.2+.8*smoothstep(.34,.6,rNoise(vec2(P.x*.21+P.z*.17,P.y*.34)+5.)):0.;
  float light=0.;vec3 bend=vec3(0.);
  if (f.x>0.) {vec3 t=rockLay(P.zy,px.zy,py.zy,size,layer,wide,plain);light+=f.x*t.x;bend+=f.x*vec3(0.,t.z,t.y);}
  if (f.z>0.) {vec3 t=rockLay(P.xy,px.xy,py.xy,size,layer,wide,plain);light+=f.z*t.x;bend+=f.z*vec3(t.y,t.z,0.);}
  if (f.y>0.) {vec3 t=rockLay(P.xz,px.xz,py.xz,size,layer,wide,plain);light+=f.y*t.x;bend+=f.y*vec3(t.y,0.,t.z);}
  rockN=normalize(N+rockOut(bend)*1.15);
  bool east=abs(N.x)>abs(N.z);
  float along=east?vRock.z:vRock.x,steep=1.-smoothstep(.35,.75,N.y);
  // Iron in the rock and what water leaves on it: broad, and drawn out down the face.
  float stain=rNoise(vec2(along*.23,vRock.y*.31)+3.),old=vMark.b,run=steep>0.?rNoise(vec2(along*1.3,vRock.y*.11)+17.)*steep:0.;
  vec3 c=diffuseColor.rgb*mix(1.,min(light,2.4),.85);
  // (Grey rock has little iron in it to rust.)
  float iron=mix(.3,1.,smoothstep(.04,.2,1.-diffuseColor.b/max(1e-3,diffuseColor.r)));
  c*=mix(mix(vec3(1.02),vec3(1.05,1.02,.98),iron),vec3(1.02,.9,.76),smoothstep(.45,.85,stain)*.32*iron);
  c*=1.-.3*smoothstep(.55,.95,run);
  // Where water comes down again and again it leaves a dark curtain, and here and there a pale one of lime or salt.
  if (steep>0.) {
  float seep=smoothstep(.5,.8,rNoise(vec2(along*.17,vRock.y*.035)+71.)),drip=smoothstep(.42,.8,rNoise(vec2(along*.85,vRock.y*.05)+43.))*seep*steep*smoothstep(.2,.5,old);
  c*=1.-.5*drip;
  c=mix(c,c*1.25+vec3(.045,.042,.036),smoothstep(.66,.9,rNoise(vec2(along*.7,vRock.y*.06)+127.))*(1.-seep)*steep*.6);
  }
  // What broke off of late left the rock's own pale inside; what has stood for ages is dark with weather and lichen.
  c*=mix(1.34,mix(1.06,.8,smoothstep(.45,1.,old)),smoothstep(.1,.4,old));
  // A cut for a big road was split off along a row of drill holes: half of each is left in the face, here and there.
  float tiny=fwidth(along);
  if (drilled*steep>.5 && tiny<.12) {
    float hole=along/.92,u=(fract(hole)-.5)*.92,left=smoothstep(.64,.68,rNoise(vec2(floor(hole)*7.31,vRock.y*.2)+31.))*smoothstep(.12,.04,tiny);
    float groove=(1.-smoothstep(.04,.05+tiny,abs(u)))*left;
    c*=1.+groove*.3-.34*left*smoothstep(.03+tiny,0.,abs(abs(u)-.055));
    rockN=normalize(rockN+(east?vec3(0.,0.,1.):vec3(1.,0.,0.))*clamp(u/.05,-1.,1.)*groove*.8);
  }
  c*=vMark.g;
  // Soil, moss and litter keep on what lies level and in the open.
  if (vMark.r>0.) { // (none of it on rock under water that falls)
  float lie=N.y+(rNoise(vRock.xz*1.9)-.5)*.35-(light-1.)*.12;
  float grown=vMark.r*smoothstep(.72,.95,lie);
  c=mix(c,mix(vec3(.105,.098,.052),vec3(.075,.1,.038),rNoise(vRock.xz*.7+9.))*mix(.75,1.25,rNoise(vRock.xz*6.)),grown);
  }
  diffuseColor.rgb=clamp(c,0.,1.);
  float whole=dot(rockN,rockN);rockN=whole>1e-6 && whole<1e6?rockN*inversesqrt(whole):vec3(0.,1.,0.);
}`;

export function createRock(base) {
  const {uniform,load}=scans(base);
  const make=stone=>{
    const m=seasonal(new THREE.MeshLambertMaterial({vertexColors:!stone,flatShading:true}),stone?'thing':'land');
    m.onBeforeCompile=p=>{
      p.uniforms.rockScan=uniform;p.uniforms.uAnchor=uAnchor;
      p.vertexShader=p.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vRock;varying vec4 vMark;varying vec2 vTurn;varying vec4 vLie;uniform vec4 uAnchor;${stone?'':'attribute vec4 aRock;attribute vec4 aLie;'}`)
        .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>\n${stone?`{
          vec3 sx=instanceMatrix[0].xyz,sz=instanceMatrix[2].xyz;float lx=length(sx);
          vTurn=sx.xz/max(1e-4,lx);vMark=vec4(0.,1.,.6,.8);vLie=vec4(1.,0.,1.,0.);
          vRock=transformed*vec3(lx,length(instanceMatrix[1].xyz),length(sz))+fract(instanceMatrix[3].xyz*.37)*40.;
        }`:'vRock=(modelMatrix*vec4(transformed,1.)).xyz;vRock.xz=vRock.xz*uAnchor.xy+uAnchor.zw;vMark=aRock;vLie=aLie;vTurn=vec2(1.,0.);'}`);
      p.fragmentShader=p.fragmentShader.replace('#include <common>',`#include <common>\n${PARS}`).replace('#include <color_fragment>',`#include <color_fragment>\n${BODY}`)
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mat3(viewMatrix)*vec3(rockN.x*vTurn.x-rockN.z*vTurn.y,rockN.y,rockN.x*vTurn.y+rockN.z*vTurn.x));\nnonPerturbedNormal=normalize(mat3(viewMatrix)*vec3(rockF.x*vTurn.x-rockF.z*vTurn.y,rockF.y,rockF.x*vTurn.y+rockF.z*vTurn.x));');
    };
    m.customProgramCacheKey=()=>stone?'rockStone':'rockFace';
    // The scans are asked for as a tile with rock arrives, seconds before it is shown (render/prepare.js), at the latest by the first
    // real face or stones drawn; not by the specks that warm the shaders (render/warm.js).
    m.needs=load;
    m.onBeforeRender=(renderer,scene,camera,geometry,object)=>{if (geometry.attributes.aRock || object.count>1) load(renderer);};
    return m;
  };
  return {face:make(false),stone:make(true),laid:make(true)};
}

/** Four stones, each as wide, high and deep as 1. laid: the same material once more, for the plainer stones of a field wall (and of a boulder field). */
export function createStones(material,laid) {
  const range=420,skin=withDissolve(material,range),kinds={};
  data.stones.forEach((reach,k)=>{
    const position=new Float32Array(data.points.length*3);
    data.points.forEach((q,i)=>{for (let a=0;a<3;a++) position[i*3+a]=q[a]*reach[i]/2000;});
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(position,3));
    geometry.setIndex(data.faces.flat());
    geometry.computeVertexNormals();
    geometry.translate(0,.36,0);
    kinds[`rock.boulder${k}`]={geometry,material:skin,range,castShadow:true};
  });
  // Every fourth of their corners is enough for a stone half a metre wide among hundreds.
  const course=laid && withDissolve(laid,WALL_RANGE),faces=[];
  for (let i=0;i<data.faces.length;i+=4) faces.push(data.faces[i][0],data.faces[i+1][1],data.faces[i+2][2]);
  if (laid) for (let k=0;k<2;k++) {
    const whole=kinds[`rock.boulder${k}`].geometry.getAttribute('position').array,geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(whole.slice(0,(Math.max(...faces)+1)*3),3));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    kinds[`rock.laid${k}`]={geometry,material:course,range:WALL_RANGE,castShadow:true};
    kinds[`rock.talus${k}`]={geometry,material:skin,range,castShadow:true}; // hundreds side by side in a boulder field, seen from afar
  }
  return kinds;
}
