// Leaf, needle, frond and bark textures, made at startup into two texture
// arrays: albedo+alpha (sRGB) and surface (normal.xy, transmission): the leaves of trees modelled and photographed (sprays.js), the rest
// painted (paint.js), barks from CC0 photographs. Main thread only.
import {nextFrame,sendLayers} from '../../render/send-layers.js';
import * as THREE from 'three';
import {rng} from '../../core/rng.js';
import {PAINTERS} from './paint.js';
import {photographSprays} from './sprays.js';
import {LAYER,LAYERS,OPAQUE} from './layers.js';
export {LAYER,LAYERS};

const mipCount=size=>Math.log2(size)+1;

/** Alpha-weighted box halving: colour never bleeds in from transparent texels. */
function halve(src,size) {
  const half=size/2,out=new Uint8ClampedArray(half*half*4);
  for (let y=0;y<half;y++) for (let x=0;x<half;x++) {
    let r=0,g=0,b=0,a=0,R=0,G=0,B=0;
    for (let k=0;k<4;k++) {
      const o=((y*2+(k>>1))*size+x*2+(k&1))*4,w=src[o+3];
      r+=src[o]*w;g+=src[o+1]*w;b+=src[o+2]*w;a+=w;R+=src[o];G+=src[o+1];B+=src[o+2];
    }
    const o=(y*half+x)*4;
    if (a>0) {out[o]=r/a;out[o+1]=g/a;out[o+2]=b/a;}
    else {out[o]=R/4;out[o+1]=G/4;out[o+2]=B/4;}
    out[o+3]=a/4;
  }
  return out;
}

/** Halves a single-channel mask: thin twigs fade with distance into a haze of their own share. */
function shrink(src,size) {
  const half=size/2,out=new Uint8ClampedArray(half*half);
  for (let y=0;y<half;y++) for (let x=0;x<half;x++) {
    const o=y*2*size+x*2;
    out[y*half+x]=(src[o]+src[o+1]+src[o+size]+src[o+size+1])/4;
  }
  return out;
}

/** How many texels have each alpha. */
function histogram(data) {
  const n=new Uint32Array(256);
  for (let k=3;k<data.length;k+=4) n[data[k]]++;
  return n;
}
/** Share of the texels that pass the alpha test, all alphas scaled. */
function coverage(n,scale) {
  let on=0,all=0;
  for (let a=0;a<256;a++) {all+=n[a];if (a*scale>=127.5) on+=n[a];}
  return on/all;
}

/** Scale each mip's alpha so as many texels pass the alpha test as in the full image: leaves keep their density far away. */
function keepCoverage(data,target) {
  const n=histogram(data);
  let lo=.25,hi=8;
  for (let i=0;i<12;i++) {
    const mid=(lo+hi)/2;
    if (coverage(n,mid)<target) lo=mid;else hi=mid;
  }
  const out=new Uint8ClampedArray(data),s=(lo+hi)/2;
  for (let k=3;k<out.length;k+=4) out[k]=data[k]*s;
  return out;
}

/** Leaves finer than a texel lie in tufts, some in the sun and some behind: of the light and dark of a crown (surface.b, sprays.js) each doubling
 *  of the distance takes a tenth, as photographs from 3 to 150 m have it, where a plain mean of the texels would take half. */
function keepDepths(level,l,first) {
  let n=0,sum=0,square=0;
  for (let k=2;k<level.length;k+=4) {const v=level[k];if (v<51) continue;n++;sum+=v;square+=v*v;}
  if (n<8) return first;
  const mean=sum/n,spread=Math.sqrt(Math.max(square/n-mean*mean,1e-3));
  if (l) {const k=Math.min(4,Math.max(1,first*.9**l/spread));for (let i=2;i<level.length;i+=4) if (level[i]>=51) level[i]=Math.max(51,Math.min(255,mean+(level[i]-mean)*k));}
  return first ?? spread;
}

function arrayTexture(size,depth,srgb) {
  const levels=mipCount(size),mips=[];
  for (let l=0;l<levels;l++) {const s=size>>l;mips.push({data:new Uint8Array(s*s*4*depth),width:s,height:s,depth});}
  // The compressed array type with a plain format is the one whose mip levels three uploads as given.
  const texture=new THREE.CompressedArrayTexture(mips,size,size,depth,THREE.RGBAFormat,THREE.UnsignedByteType);
  texture.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.generateMipmaps=false;
  texture.anisotropy=1;
  return {texture,mips};
}

function bleed(data,fallback) {
  // Fill fully clear texels with the sprite's mean colour so filtering has no dark rim.
  let r=0,g=0,b=0,n=0;
  for (let k=0;k<data.length;k+=4) if (data[k+3]>200) {r+=data[k];g+=data[k+1];b+=data[k+2];n++;}
  const m=n?[r/n,g/n,b/n]:fallback;
  for (let k=0;k<data.length;k+=4) if (data[k+3]<24) {data[k]=m[0];data[k+1]=m[1];data[k+2]=m[2];}
  return m;
}

async function photo(url) {
  try {
    const response=await fetch(url);
    if (!response.ok) return null;
    return await createImageBitmap(await response.blob());
  } catch {return null;}
}

/** Where the chinks between the leaves lie (tools/flecks.mjs), as it was stored. Without the file there are none. */
async function fleckTexture(url) {
  let data=new Uint8Array(1),n=1;
  try {
    const answer=await fetch(url);
    if (!answer.ok) throw new Error(String(answer.status));
    const image=await createImageBitmap(await answer.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=new OffscreenCanvas(image.width,image.height).getContext('2d',{willReadFrequently:true});
    c.drawImage(image,0,0);n=image.width;data=c.getImageData(0,0,n,n).data.filter((_,k)=>k%4===0);data=new Uint8Array(data.buffer);
  } catch {/* no chinks */}
  const texture=new THREE.DataTexture(data,n,n,THREE.RedFormat);
  Object.assign(texture,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,unpackAlignment:1,needsUpdate:true});
  return texture;
}

/** Photographed barks: bark-<name>.jpg and its normals (green toward the root, as v runs). */
const BARKS=['furrow','ridge','plate','plane','skin'];
/** Returns {albedo, surface, means} texture arrays shared by every vegetation material. */
export async function createVegetationTextures({renderer,size=512,base='assets/vegetation/'}) {
  const surfaceSize=size/2,depth=LAYERS.length,albedo=arrayTexture(size,depth,true),surface=arrayTexture(surfaceSize,depth,false);
  const flecks=fleckTexture(base+'flecks.png');
  const canvas=()=>{const c=new OffscreenCanvas(size,size);return c.getContext('2d',{willReadFrequently:true});};
  const small=new OffscreenCanvas(surfaceSize,surfaceSize).getContext('2d',{willReadFrequently:true});
  const sprays=await photographSprays(renderer,size),photos=Object.fromEntries(await Promise.all(BARKS.map(async n=>[n,await Promise.all([photo(`${base}bark-${n}.jpg`),photo(`${base}bark-${n}-normal.jpg`)])])));
  photos.rough=await Promise.all([photo(base+'bark-color.jpg'),photo(base+'bark-normal.jpg')]);
  const means={};
  const stems=canvas();
  let since=performance.now();
  for (const [layer,name] of LAYERS.entries()) {
    // The page has other things to do meanwhile, and a picture to move.
    if (renderer && performance.now()-since>30) {await nextFrame();since=performance.now();}
    const opaque=OPAQUE.has(name),spray=sprays[name];
    let data,sdata,bare;
    if (spray) ({colour:data,surface:sdata,bare}=spray);
    else {
      const a=canvas(),n=canvas(),w=stems;
      w.clearRect(0,0,size,size);
      PAINTERS[name]({a,n,w,size,random:rng(layer*7919+13),photos});
      data=a.getImageData(0,0,size,size).data;
      small.globalCompositeOperation='copy';
      small.drawImage(n.canvas,0,0,surfaceSize,surfaceSize);
      sdata=small.getImageData(0,0,surfaceSize,surfaceSize).data;
      // Surface alpha: the bare twigs (paint.js stem mask). Wood layers are all wood; what has none stays clear.
      small.drawImage(w.canvas,0,0,surfaceSize,surfaceSize);
      bare=small.getImageData(0,0,surfaceSize,surfaceSize).data.filter((_,k)=>k%4===3);
    }
    means[name]=bleed(data,[90,110,60]);
    const target=opaque?1:coverage(histogram(data),1);
    for (let l=0;l<albedo.mips.length;l++) {
      // (The sprays of trees keep their true alphas: far off, glsl.js vegLeafCover reads them as the share of each pixel that is leaf.)
      const s=size>>l,kept=l && !opaque && !spray?keepCoverage(data,target):data;
      albedo.mips[l].data.set(kept,layer*s*s*4);
      if (s>1) data=halve(data,s);
    }
    bleed(sdata,[128,128,160]);let depths;
    for (let k=0;k<sdata.length;k+=4) sdata[k+3]=255;
    for (let l=0;l<surface.mips.length;l++) {
      const s=surfaceSize>>l,level=sdata.slice();
      for (let k=0;k<s*s;k++) level[k*4+3]=opaque?255:bare[k];
      if (spray) depths=keepDepths(level,l,depths);
      surface.mips[l].data.set(level,layer*s*s*4);
      if (s>1) {sdata=halve(sdata,s);bare=shrink(bare,s);}
    }
  }
  if (renderer) {await sendLayers(renderer,albedo.texture);await nextFrame();await sendLayers(renderer,surface.texture);}
  else albedo.texture.needsUpdate=surface.texture.needsUpdate=true;
  return {albedo:albedo.texture,surface:surface.texture,means,flecks:await flecks};
}
