// Main thread. One material for faces and stones: the kit's tones (kinds.js) under one of five scanned surfaces, laid on from three
// sides so nothing stretches on a wall. Lightness and relief are the scan's; no colour comes from it, nor from the aerial picture.
import * as THREE from 'three';
import data from '../../../public/assets/rock/stones.json' with {type:'json'};
import {withDissolve} from '../../render/instancer.js';
import {seasonal} from '../../render/season-shade.js';
import {uAnchor} from '../../render/anchor.js';
import {SCANS} from './kinds.js';

const SIZE=1024,WALL_RANGE=170;
/** Even grey until a place has rock: then the scans are fetched, once. */
function scans(base) {
  const blank=new Uint8Array(4*SCANS.length).map((_,i)=>i%4===3?255:128),texture=new THREE.DataArrayTexture(blank,1,1,SCANS.length);
  const dress=t=>Object.assign(t,{format:THREE.RGBAFormat,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,anisotropy:4,colorSpace:THREE.NoColorSpace,needsUpdate:true});
  const uniform={value:dress(texture)};
  let asked=false;
  const load=async ()=>{
    if (asked || typeof fetch==='undefined' || typeof OffscreenCanvas==='undefined') return;
    asked=true;
    try {
      const all=new Uint8Array(SIZE*SIZE*4*SCANS.length);
      const pictures=await Promise.all(SCANS.map(async n=>createImageBitmap(await (await fetch(`${base}${n}.webp`)).blob(),{colorSpaceConversion:'none'})));
      for (const [k,picture] of pictures.entries()) {
        const ctx=new OffscreenCanvas(SIZE,SIZE).getContext('2d',{willReadFrequently:true});
        ctx.drawImage(picture,0,0,SIZE,SIZE);
        all.set(ctx.getImageData(0,0,SIZE,SIZE).data,k*SIZE*SIZE*4);
        picture.close();
        await new Promise(done=>setTimeout(done)); // a frame may be drawn between two of them
      }
      const full=dress(new THREE.DataArrayTexture(all,SIZE,SIZE,SCANS.length));
      full.onUpdate=()=>{full.image.data=null;full.onUpdate=null;};
      uniform.value=full;
      texture.dispose();
    } catch (error) {console.warn('Rock scans did not arrive',error.message);asked=false;}
  };
  return {uniform,load};
}

const PARS=/* glsl */`
varying vec3 vRock;varying vec4 vMark;varying vec2 vTurn;
uniform mediump sampler2DArray rockScan;
vec3 rockN;
float rHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rHash(i),rHash(i+vec2(1,0)),f.x),mix(rHash(i+vec2(0,1)),rHash(i+vec2(1,1)),f.x),f.y);}
// How light the scan is here (1: its mean) and its relief along u and v. Farther off a wider laying of the same scan takes over, so its repeat is never seen.
vec3 rockTap(vec2 uv,vec2 dx,vec2 dy,float size,float layer,float wide){
  vec3 t=textureGrad(rockScan,vec3(uv/size,layer),dx/size,dy/size).xyz;
  if (wide>0.) {float s=size*3.7;t=mix(t,textureGrad(rockScan,vec3(uv.yx/s*vec2(1.,-1.)+.31,layer),dx.yx/s*vec2(1.,-1.),dy.yx/s*vec2(1.,-1.)).yyy*vec3(0.,1.,0.)+vec3(.5,0.,.5),wide*.55);}
  return vec3(4.*t.y*t.y,(t.x-.5)*2.,(t.z-.5)*2.);
}
`;
const BODY=/* glsl */`
{
  vec3 rx=dFdx(vRock),ry=dFdy(vRock),N=normalize(cross(rx,ry));
  float layer=floor(vMark.a*5.+.02),drilled=step(.2,fract(vMark.a*5.+.02)),size=layer<.5?8.:layer<1.5?2.9:layer<2.5?4.3:layer<3.5?5.:7.,range=length(vViewPosition),wide=smoothstep(18.,70.,range);
  vec3 f=abs(N);f*=f;f*=f;f/=f.x+f.y+f.z;
  float light=0.;vec3 bend=vec3(0.);
  if (f.x>.04) {vec3 t=rockTap(vRock.zy,rx.zy,ry.zy,size,layer,wide);light+=f.x*t.x;bend+=f.x*vec3(0.,t.z,t.y);}
  if (f.z>.04) {vec3 t=rockTap(vRock.xy,rx.xy,ry.xy,size,layer,wide);light+=f.z*t.x;bend+=f.z*vec3(t.y,t.z,0.);}
  if (f.y>.04) {vec3 t=rockTap(vRock.xz,rx.xz,ry.xz,size,layer,wide);light+=f.y*t.x;bend+=f.y*vec3(t.y,0.,t.z);}
  light/=max(.3,step(.04,f.x)*f.x+step(.04,f.y)*f.y+step(.04,f.z)*f.z);
  rockN=normalize(N+bend*1.15);
  float along=f.x>f.z?vRock.z:vRock.x,steep=1.-smoothstep(.35,.75,N.y);
  // Iron in the rock and what water leaves on it: broad, and drawn out down the face.
  float stain=rNoise(vec2(along*.23,vRock.y*.31)+3.),run=rNoise(vec2(along*1.3,vRock.y*.11)+17.)*steep;
  vec3 c=diffuseColor.rgb*mix(1.,min(light,2.4),.85);
  c*=mix(vec3(1.05,1.02,.98),vec3(1.02,.9,.76),smoothstep(.45,.85,stain)*.32);
  c*=1.-.3*smoothstep(.55,.95,run);
  // A cut for a big road was split off along a row of drill holes: half of each is left in the face, here and there.
  float tiny=fwidth(along);
  if (drilled*steep>.5 && tiny<.12) {
    float hole=along/.92,u=(fract(hole)-.5)*.92,left=smoothstep(.5,.54,rNoise(vec2(floor(hole)*.31,vRock.y*.2)+31.))*smoothstep(.12,.04,tiny);
    float groove=(1.-smoothstep(.04,.05+tiny,abs(u)))*left;
    c*=1.+groove*.3-.34*left*smoothstep(.03+tiny,0.,abs(abs(u)-.055));
    rockN=normalize(rockN+(f.x>f.z?vec3(0.,0.,1.):vec3(1.,0.,0.))*clamp(u/.05,-1.,1.)*groove*.8);
  }
  c*=vMark.g;
  // Soil, moss and litter keep on what lies level and in the open.
  float lie=N.y+(rNoise(vRock.xz*1.9)-.5)*.35-(light-1.)*.12;
  float grown=vMark.r*smoothstep(.72,.95,lie);
  c=mix(c,mix(vec3(.105,.098,.052),vec3(.075,.1,.038),rNoise(vRock.xz*.7+9.))*mix(.75,1.25,rNoise(vRock.xz*6.)),grown);
  diffuseColor.rgb=c;
}`;

export function createRock(base) {
  const {uniform,load}=scans(base);
  const make=stone=>{
    const m=seasonal(new THREE.MeshLambertMaterial({vertexColors:!stone,flatShading:true}),stone?'thing':'land');
    m.onBeforeCompile=p=>{
      p.uniforms.rockScan=uniform;p.uniforms.uAnchor=uAnchor;
      p.vertexShader=p.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vRock;varying vec4 vMark;varying vec2 vTurn;uniform vec4 uAnchor;${stone?'':'attribute vec4 aRock;'}`)
        .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>\n${stone?`{
          vec3 sx=instanceMatrix[0].xyz,sz=instanceMatrix[2].xyz;float lx=length(sx);
          vTurn=sx.xz/max(1e-4,lx);vMark=vec4(0.,1.,.5,.8);
          vRock=transformed*vec3(lx,length(instanceMatrix[1].xyz),length(sz))+fract(instanceMatrix[3].xyz*.37)*40.;
        }`:'vRock=(modelMatrix*vec4(transformed,1.)).xyz;vRock.xz=vRock.xz*uAnchor.xy+uAnchor.zw;vMark=aRock;vTurn=vec2(1.,0.);'}`);
      p.fragmentShader=p.fragmentShader.replace('#include <common>',`#include <common>\n${PARS}`).replace('#include <color_fragment>',`#include <color_fragment>\n${BODY}`)
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mat3(viewMatrix)*vec3(rockN.x*vTurn.x-rockN.z*vTurn.y,rockN.y,rockN.x*vTurn.y+rockN.z*vTurn.x));');
    };
    m.customProgramCacheKey=()=>stone?'rockStone':'rockFace';
    // The scans are asked for by the first real face or stones drawn, not by the specks that warm the shaders (render/warm.js).
    m.onBeforeRender=(renderer,scene,camera,geometry,object)=>{if (geometry.attributes.aRock || object.count>1) load();};
    return m;
  };
  return {face:make(false),stone:make(true),laid:make(true)};
}

/** Four stones, each as wide, high and deep as 1. laid: the same material once more, for the plainer stones of a field wall. */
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
  }
  return kinds;
}
