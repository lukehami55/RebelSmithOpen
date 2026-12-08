// Smooth fields of position, for what must never change at a tile's edge: how light the picture is here, how light
// its pavement, how green its open ground. Robust figures of 64 m cells of the coarse mosaic, blended over 200 m, so
// any point depends only on cells of the world and never on a window. A capture boundary becomes a slow change.
import {COARSE,COARSE_STEP} from '../data/imagery.js';

const CELL=64,NODE=32,RADIUS=3.2,FIELDS=['light','cast','pave','turf','turfLight','turfSpread'];
// What each field says where nothing was seen.
const USUAL={light:118,cast:0,pave:138,turf:.02,turfLight:120,turfSpread:.04};
const cells=new WeakMap();

import {kth,selectable} from '../gen/ground/kth.js';

const at=(list,f)=>list[Math.min(list.length-1,Math.floor(list.length*f))];
/** Pure: pixels [r,g,b] of one cell -> {field: [value, weight]}. */
export function cellFigures(px) {
  const n=px.length,rgb=new Float64Array(n*3);
  px.forEach(([r,g,b],i)=>{rgb[i*3]=r;rgb[i*3+1]=g;rgb[i*3+2]=b;});
  return figuresOf(rgb,n);
}
// One cell's lists, kept between cells: a cell holds at most PER*PER pixels.
let LIGHT=new Float64Array(0),SORTED=LIGHT,GREY=LIGHT,CAST=LIGHT,TURF=LIGHT,TURF_LIGHT=LIGHT;
/** Where the sorted list's f-th would be, by selection when that is the same value. */
function quantile(list,f) {
  if (!list.length) return undefined;
  const k=Math.min(list.length-1,Math.floor(list.length*f));
  return selectable(list)?kth(list,k):Array.from(list).sort((a,b)=>a-b)[k];
}
/** cellFigures over flat [r,g,b,...] of n pixels. The same sums, tests and quantiles, in the same order. */
function figuresOf(rgb,n) {
  const out={};
  if (n<24) return out;
  if (LIGHT.length<n) {LIGHT=new Float64Array(n);SORTED=new Float64Array(n);GREY=new Float64Array(n);CAST=new Float64Array(n);TURF=new Float64Array(n);TURF_LIGHT=new Float64Array(n);}
  const light=LIGHT;
  for (let i=0;i<n;i++) light[i]=rgb[i*3]*.3+rgb[i*3+1]*.59+rgb[i*3+2]*.11;
  SORTED.set(light.subarray(0,n));
  const sorted=SORTED.subarray(0,n),mid=quantile(sorted,.5);
  out.light=[mid,1];
  let m=0;
  for (let i=0;i<n;i++) {
    const r=rgb[i*3],g=rgb[i*3+1],b=rgb[i*3+2],max=Math.max(r,g,b),chroma=(max-Math.min(r,g,b))/Math.max(30,max);
    if (chroma<.12 && light[i]>64 && light[i]<220) {GREY[m]=light[i];CAST[m]=(g-r)/Math.max(40,max);m++;}
  }
  if (m>9) {
    const grey=GREY.subarray(0,m),cast=CAST.subarray(0,m);
    out.pave=[quantile(grey,.5),Math.min(1,m/60)];
    out.cast=[Math.max(-.06,Math.min(.06,quantile(cast,.5))),Math.min(1,m/60)];
  }
  // Open ground: neither shade nor crowns (darker than the middle) nor grey, nor water.
  const zero=out.cast?.[0] ?? 0;
  let t=0;
  for (let i=0;i<n;i++) {
    const r=rgb[i*3],g=rgb[i*3+1],b=rgb[i*3+2],max=Math.max(r,g,b),chroma=(max-Math.min(r,g,b))/Math.max(30,max);
    if (light[i]<Math.max(52,mid*.82) || light[i]>205 || chroma<.1 || b>g*1.02) continue;
    TURF[t]=(g-r)/Math.max(40,max)-zero;TURF_LIGHT[t]=light[i];t++;
  }
  if (t>20) {
    const turf=TURF.subarray(0,t),turfLight=TURF_LIGHT.subarray(0,t),w=Math.min(1,t/90);
    if (selectable(turf) && selectable(turfLight)) {
      const q=f=>kth(turf,Math.min(t-1,Math.floor(t*f)));
      const p50=q(.5);
      out.turf=[p50,w];out.turfLight=[kth(turfLight,Math.min(t-1,Math.floor(t*.5))),w];out.turfSpread=[q(.85)-q(.15),w];
    } else {
      const a=Array.from(turf).sort((x,y)=>x-y),b=Array.from(turfLight).sort((x,y)=>x-y);
      out.turf=[at(a,.5),w];out.turfLight=[at(b,.5),w];out.turfSpread=[at(a,.85)-at(a,.15),w];
    }
  }
  return out;
}

const PER=CELL/COARSE_STEP,SIDE=COARSE/CELL,RGB=new Float64Array(PER*PER*3);
function cellOf(block,c,r) {
  let list=cells.get(block);
  if (!list) cells.set(block,list=new Array(SIDE*SIDE));
  const k=r*SIDE+c;
  if (list[k]) return list[k];
  let n=0;
  for (let j=0;j<PER;j++) for (let i=0;i<PER;i++) {
    const o=((r*PER+j)*block.size+c*PER+i)*4;
    if (block.rgb[o+3]) {RGB[n*3]=block.rgb[o];RGB[n*3+1]=block.rgb[o+1];RGB[n*3+2]=block.rgb[o+2];n++;}
  }
  return list[k]=figuresOf(RGB,n);
}

/** tone(x,z) -> {light,cast,pave,turf,turfLight,turfSpread}, continuous everywhere. */
export function createTone(coarse) {
  const n=COARSE/CELL,nodes=new Map();
  const cell=(i,j)=>{
    const bx=Math.floor(i/n),bz=Math.floor(j/n),block=coarse.get(`${bx},${bz}`);
    return block?cellOf(block,i-bx*n,j-bz*n):null;
  };
  const node=(i,j)=>{
    const key=(i+65536)*131072+j+65536,had=nodes.get(key);
    if (had) return had;
    const u=i*NODE/CELL-.5,v=j*NODE/CELL-.5,sum={},total={},out={};
    for (const f of FIELDS) {sum[f]=USUAL[f]*.02;total[f]=.02;}
    for (let q=Math.ceil(v-RADIUS);q<=v+RADIUS;q++) for (let p=Math.ceil(u-RADIUS);p<=u+RADIUS;p++) {
      const d=((p-u)**2+(q-v)**2)/RADIUS**2;
      if (d>=1) continue;
      const c=cell(p,q),k=(1-d)*(1-d);
      if (c) for (const f in c) {sum[f]+=c[f][0]*c[f][1]*k;total[f]+=c[f][1]*k;}
    }
    for (const f of FIELDS) out[f]=sum[f]/total[f];
    nodes.set(key,out);
    return out;
  };
  return (x,z,out={})=>{
    const u=x/NODE,v=z/NODE,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,A=node(i,j),B=node(i+1,j),C=node(i,j+1),D=node(i+1,j+1);
    for (const f of FIELDS) out[f]=(A[f]*(1-a)+B[f]*a)*(1-b)+(C[f]*(1-a)+D[f]*a)*b;
    return out;
  };
}
