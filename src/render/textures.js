// Detail scans packed into two texture arrays. Colour layers are divided by
// their own mean, so a kit material multiplies them onto its palette colour.
import * as THREE from 'three';
import {crackTexture} from './cracks.js';
import {stoneTexture} from './stones.js';
import {look} from '../core/look.js';

const COLOR=['lawn','rough','soil','sand','mulch','asphalt','concrete'];
const NORMAL=['lawn','rough','soil','soil','rough','asphalt','concrete'];
const SIZE=512;
/** ?look=lawns: the scans of tools/ground_assets.py, in the places of the ones above: light over its own mean, a quarter of it, as a picture
 *  stores it. A lawn's layers hold the height of its tufts too. */
export const LAWNS=look.has('lawns');
const SCANS=['turf','straw','gravel','beach','litter','chips','slab'],TILTS=[null,null,'gravel','gravel','litter','chips','slab'],TALL=.05;
/** Metres each of them covers. */
export const SPAN=[1.4,2,2.25,2.2,2,2,2.4];

async function pixels(url,size,tall=size) {
  const image=await createImageBitmap(await (await fetch(url)).blob(),{resizeWidth:size,resizeHeight:tall,resizeQuality:'high',colorSpaceConversion:'none'});
  const canvas=new OffscreenCanvas(size,tall),ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  return ctx.getImageData(0,0,size,tall).data;
}
const linear=Float32Array.from({length:256},(_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;});

function arrayTexture(data,size,depth,{wrap=THREE.RepeatWrapping,anisotropy=4}={}) {
  const texture=new THREE.DataArrayTexture(data,size,size,depth);
  Object.assign(texture,{format:THREE.RGBAFormat,wrapS:wrap,wrapT:wrap,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,
    generateMipmaps:true,anisotropy,colorSpace:THREE.NoColorSpace});
  texture.needsUpdate=true;
  return texture;
}

async function loadScans(base,anisotropy) {
  const all=SIZE*SIZE*4,color=new Uint8Array(all*SCANS.length),normal=new Uint8Array(all*SCANS.length);
  await Promise.all(SCANS.map(async (name,layer)=>{
    const o=layer*all,tufted=!TILTS[layer];
    const [light,shape]=await Promise.all([pixels(`${base}${name}-color.webp`,SIZE),pixels(`${base}${tufted?name+'-height':TILTS[layer]+'-normal'}.webp`,SIZE)]);
    color.set(light,o);
    if (!tufted) {normal.set(shape,o);return;}
    // The way the tufts lean is read off their height.
    const steep=TALL/255*SIZE/SPAN[layer]/2,m=SIZE-1;
    for (let j=0;j<SIZE;j++) for (let i=0;i<SIZE;i++) {
      const k=(j*SIZE+i)*4,x=(shape[(j*SIZE+(i+1&m))*4]-shape[(j*SIZE+(i-1&m))*4])*steep,y=(shape[((j+1&m)*SIZE+i)*4]-shape[((j-1&m)*SIZE+i)*4])*steep,l=127.5/Math.hypot(x,y,1);
      color[o+k+3]=shape[k];normal[o+k]=127.5-x*l;normal[o+k+1]=127.5+y*l;normal[o+k+2]=127.5+l;
    }
  }));
  const light=arrayTexture(color,SIZE,SCANS.length,{anisotropy});light.colorSpace=THREE.SRGBColorSpace;
  return {color:light,normal:arrayTexture(normal,SIZE,SCANS.length,{anisotropy})};
}
/** ?look=leaves: dry leaves as they lie, a few and many. Their colour (twice, times their cover) and cover; the way each leans and its rank. */
async function loadLeaves(base,anisotropy) {
  const [color,cover,slope,rank]=await Promise.all([['color',1024],['cover',1024],['slope',512],['rank',512]].map(([k,n])=>pixels(`${base}leaves-${k}.webp`,n,2*n)));
  for (let i=0;i<color.length;i+=4) color[i+3]=cover[i];
  for (let i=0;i<slope.length;i+=4) slope[i+2]=rank[i];
  const leaf=arrayTexture(new Uint8Array(color.buffer),1024,2,{anisotropy});leaf.colorSpace=THREE.SRGBColorSpace;
  return {leaf,leafLie:arrayTexture(new Uint8Array(slope.buffer),512,2,{anisotropy})};
}
export async function loadGroundTextures(renderer,base) {
  const most=Math.min(16,renderer.capabilities.getMaxAnisotropy()),leaves=look.has('leaves')?loadLeaves(base,Math.min(8,most)):null;
  return {...await loadGrounds(renderer,base),...await leaves};
}
async function loadGrounds(renderer,base) {
  if (LAWNS) {
    const most=Math.min(16,renderer.capabilities.getMaxAnisotropy()),[stones,cracks,scans]=await Promise.all([stoneTexture(most),crackTexture(Math.min(8,most)),loadScans(base,most)]);
    return {stones,cracks,...scans};
  }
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
