import {BLOCK} from '../../data/imagery.js';
import {clamp} from './geometry.js';

export const light=([r,g,b])=>.24*r+.62*g+.14*b;
export const blue=([r,g,b])=>r<113 && g<123 && b<166 && b-r>7 && b>g+2 && g>r-8 && b-r<76;
export const slate=([r,g,b],infrared)=>r<194 && g<199 && b<212 && (b-r>-4 && b>=g-4 && g>=r-8 || infrared && b-r>-20 && b>=g-7 && g>=r-22);
export const mono=([r,g,b])=>Math.max(r,g,b)<109 && Math.max(r,g,b)-Math.min(r,g,b)<32 && b>r-22 && g-r<21;
export const water=([r,g,b])=>g-r>25 && b-r>30 && g>96 && b>100 && Math.abs(g-b)<54;
export const pale=([r,g,b])=>Math.min(r,g,b)>143 && Math.max(r,g,b)-Math.min(r,g,b)<40;
// Intersections of the building and courtyard edges with one image scanline.
export function crossings(rings,v) {
  const spans=[];
  for (const ring of rings) for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[j],b=ring[i];if ((a[1]>v)===(b[1]>v)) continue;
    spans.push(a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1]));
  }
  return spans.sort((a,b)=>a-b);
}

// Sample the surveyed footprint in its fixed world frame, including courtyards.
// Domestic laminates retain their finer sampling for partially covered modules.
export function roofRaster(tile,f,local,holes,box,house,infrared,bg,solarBg) {
  const im=tile.imagery;
  const {cx,cz}=f;
  const scratch=[0,0,0];
  const span=(box[2]-box[0])*(box[3]-box[1]);
  const step=house?clamp(Math.sqrt(span/13500),.62,6):Math.max(span<3200?.82:1,Math.sqrt(span/125000));
  const nx=Math.ceil((box[2]-box[0])/step),nz=Math.ceil((box[3]-box[1])/step),mask=new Uint8Array(nx*nz);
  const tone=new Float32Array(nx*nz),infra=new Float32Array(nx*nz),hue=house?new Float32Array(nx*nz):null;
  const valid=house?new Uint8Array(nx*nz):null,finish=house?null:new Uint8Array(nx*nz);
  const rgb=house?null:new Uint32Array(nx*nz);
  let green=0;
  const rings=[local,...holes];
  const direct=!house && tile.imageBlocks?.length?blockReader(tile.imageBlocks):null;
  for (let j=0;j<nz;j++) {
    const v=box[1]+(j+.5)*step,spans=crossings(rings,v),ox=cx-v*f.s,oz=cz+v*f.c;
    for (let k=1;k<spans.length;k+=2) {
      const first=Math.max(0,Math.ceil((spans[k-1]-box[0])/step-.5)),end=Math.min(nx,Math.ceil((spans[k]-box[0])/step-.5));
      for (let i=first;i<end;i++) {
        const u=box[0]+(i+.5)*step,x=ox+u*f.c,z=oz+u*f.s;
        const c=direct?direct(x,z,scratch):im.color(x,z,scratch);if (!c) continue;
        const k=j*nx+i,r=c[0],g=c[1],b=c[2],nd=direct?c[3]:im.ndvi?.(x,z) ?? 0,l=.24*r+.62*g+.14*b;
        tone[k]=(r+2*g+b)/4;
        infra[k]=nd;
        if (house) {hue[k]=b-r;valid[k]=1;}
        else rgb[k]=0x1000000 | (r<<16) | (g<<8) | b;
        const isBlue=r<113 && g<123 && b<166 && b-r>7 && b>g+2 && g>r-8 && b-r<76;
        let cls=0;
        if (!house && nd>.29 && (g>r*.89 || r>b+16)) cls=5;
        else if (!house && g-r>25 && b-r>30 && g>96 && b>100 && Math.abs(g-b)<54 && nd<.09) cls=4;
        else if ((isBlue || house && (mono(c) || slate(c,infrared))) && l<solarBg-(isBlue?11:house?18:26) && nd<.16) cls=1;
        else if (!house) {
          if (Math.max(r,g,b)<109 && Math.max(r,g,b)-Math.min(r,g,b)<32 && b>r-22 && g-r<21 && l<solarBg-40 && nd<.12) cls=6;
          else if (g>b+3 && (nd>.19 || (g>r+5 && g>b+7 || g>r*.94 && g-b>19) && nd>.075)) cls=5;
          else if (Math.max(r,g,b)-Math.min(r,g,b)<42) {
            if (l>bg+14 && l>110) cls=2;
            else if (bg>115 && l<bg-(bg>190?8:21) && l>40) cls=3;
          }
        }
        if (!house && !cls && nd>.035 && g>b+13 && g>=r-5 && r<195) cls=7;
        if (cls===5) green++;
        if (cls===5 || cls===7) finish[k]=r>g+5?2:g-b<16?3:r>120 && g-b>32?1:0;
        mask[j*nx+i]=cls;
      }
    }
  }
  if (!house) for (let k=0;k<mask.length;k++) if (mask[k]===7) {
    // Dry tips can have a weak IR return. Grow into them only from confirmed
    // sedum nearby, preserving the brighter, redder gravel paths.
    mask[k]=green && (mask[k-1]===5 || mask[k+1]===5 || mask[k-nx]===5 || mask[k+nx]===5)?8:0;
  }
  if (green) for (let k=0;k<mask.length;k++) if (mask[k]===8) mask[k]=5;
  if (green*step*step>100) preservePaths(mask,tone,infra,nx,nz,step);
  // The scan is anchored to the world-space footprint, independent of tile
  // bounds. Local collars and lattice confirmation read these same samples.
  const cell=(x,z)=>{
    const dx=x-cx,dz=z-cz,i=Math.floor((dx*f.c+dz*f.s-box[0])/step),j=Math.floor((dz*f.c-dx*f.s-box[1])/step);
    return i<0 || j<0 || i>=nx || j>=nz?-1:j*nx+i;
  };
  const photo=house?null:{
    color(x,z,out=[]) {const v=rgb[cell(x,z)];if (!v) return null;out[0]=v>>16&255;out[1]=v>>8&255;out[2]=v&255;return out;},
    ndvi(x,z) {const k=cell(x,z);return rgb[k]?infra[k]:null;}
  };
  return {mask,nx,nz,step,box,tone,hue,infra,valid,finish,green,photo,rgb};
}

// A pale strip is a path when greener, darker planting flanks it and the
// same contrast continues along its tangent. Connect short gaps in that run.
function preservePaths(mask,tone,ir,nx,nz,step) {
  const stripe=new Uint8Array(mask.length),r=Math.max(1,Math.round(1.8/step));
  const normals=[1,nx,nx+1,nx-1],tangents=[nx,1,nx-1,nx+1];
  for (let j=r;j<nz-r;j++) for (let i=r;i<nx-r;i++) {
    const k=j*nx+i;if (!tone[k]) continue;
    for (let d=0;d<4;d++) {
      const off=r*normals[d],a=k-off,b=k+off;
      if (mask[a]!==5 || mask[b]!==5) continue;
      if (ir[k]+.018<Math.min(ir[a],ir[b]) && tone[k]>Math.max(tone[a],tone[b])+3) stripe[k]|=1<<d;
    }
  }
  for (let j=3;j<nz-3;j++) for (let i=3;i<nx-3;i++) {
    const k=j*nx+i;if (mask[k]!==5) continue;
    for (let d=0;d<4;d++) {
      const bit=1<<d,t=tangents[d];
      const before=(stripe[k-t]|stripe[k-2*t]|stripe[k-3*t])&bit;
      const after=(stripe[k+t]|stripe[k+2*t]|stripe[k+3*t])&bit;
      if (before && after && (stripe[k]&bit || ir[k]<.17)) {mask[k]=0;break;}
    }
  }
}

// RGB and CIR share the same decoded, padded block. Sample both at one index;
// nearest native pixels suffice at the metre-scale commercial detector grid.
function blockReader(images) {
  const blocks=new Map(images.filter(Boolean).map(b=>[b.key,b]));
  let bx=NaN,bz=NaN,rgb,cir,w,n,size,scale;
  return (x,z,out)=>{
    const i=Math.floor(x/BLOCK),j=Math.floor(z/BLOCK);
    if (i!==bx || j!==bz) {
      bx=i;bz=j;const b=blocks.get(i+','+j);
      rgb=b?.rgb;cir=b?.cir;
      if (b) {w=b.bounds[0];n=b.bounds[1];size=b.size;scale=size/(b.bounds[2]-w);}
    }
    if (!rgb) return null;
    const k=(Math.floor((z-n)*scale)*size+Math.floor((x-w)*scale))*4;
    out[0]=rgb[k];out[1]=rgb[k+1];out[2]=rgb[k+2];
    out[3]=cir?(cir[k]-cir[k+1])/(cir[k]+cir[k+1]+1):0;
    return out;
  };
}
