// Detail scans packed into two texture arrays. Colour layers are divided by
// their own mean, so a kit material multiplies them onto its palette colour.
import * as THREE from 'three';
import {crackTexture} from './cracks.js';
import {stoneTexture} from './stones.js';

const COLOR=['lawn','rough','soil','sand','mulch','asphalt','concrete'];
const NORMAL=['lawn','rough','soil','soil','rough','asphalt','concrete'];
const SIZE=512;

async function pixels(url,size) {
  const image=await createImageBitmap(await (await fetch(url)).blob(),{resizeWidth:size,resizeHeight:size,resizeQuality:'high',colorSpaceConversion:'none'});
  const canvas=new OffscreenCanvas(size,size),ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  return ctx.getImageData(0,0,size,size).data;
}
const linear=Float32Array.from({length:256},(_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;});

function arrayTexture(data,size,depth,{wrap=THREE.RepeatWrapping,anisotropy=4}={}) {
  const texture=new THREE.DataArrayTexture(data,size,size,depth);
  Object.assign(texture,{format:THREE.RGBAFormat,wrapS:wrap,wrapT:wrap,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,
    generateMipmaps:true,anisotropy,colorSpace:THREE.NoColorSpace});
  texture.needsUpdate=true;
  return texture;
}

export async function loadGroundTextures(renderer,base) {
  const unique=[...new Set(NORMAL)],anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const [stones,cracks,colors,normals]=await Promise.all([
    stoneTexture(Math.min(16,renderer.capabilities.getMaxAnisotropy())),
    crackTexture(anisotropy),
    Promise.all(COLOR.map(n=>pixels(`${base}${n}-color.webp`,SIZE))),
    Promise.all(unique.map(n=>pixels(`${base}${n}-normal.webp`,SIZE))),
  ]);
  const color=new Uint8Array(SIZE*SIZE*4*COLOR.length);
  colors.forEach((source,layer)=>{
    const mean=[0,0,0];
    for (let i=0;i<source.length;i+=4) for (let k=0;k<3;k++) mean[k]+=linear[source[i+k]];
    for (let k=0;k<3;k++) mean[k]/=SIZE*SIZE;
    const offset=layer*SIZE*SIZE*4;
    // Stored as ratio/4 of the linear mean, square-rooted for precision.
    for (let i=0;i<source.length;i+=4) {
      for (let k=0;k<3;k++) color[offset+i+k]=Math.round(Math.min(1,Math.sqrt(Math.min(4,linear[source[i+k]]/mean[k])/4))*255);
      color[offset+i+3]=255;
    }
  });
  const normal=new Uint8Array(SIZE*SIZE*4*NORMAL.length);
  NORMAL.forEach((name,layer)=>normal.set(normals[unique.indexOf(name)],layer*SIZE*SIZE*4));
  return {stones,cracks,color:arrayTexture(color,SIZE,COLOR.length,{anisotropy}),normal:arrayTexture(normal,SIZE,NORMAL.length,{anisotropy})};
}

/** What the card holds need not be held here too: the texture lets go of its picture once it has been sent. */
export function shedTexture(texture) {
  texture.onUpdate=()=>{texture.image.data=null;texture.onUpdate=null;};
  return texture;
}
/** Cover of one tile (four layers) or distant patch (three), and one more where its slopes have the colour of their rock (gen/rock/country.js): see gen/ground/cover.js and gen/vegetation/ground-marks.js. */
export function coverTexture(data,size) {
  return arrayTexture(data,size,Math.round(data.length/(size*size*4)),{wrap:THREE.ClampToEdgeWrapping,anisotropy:2});
}
