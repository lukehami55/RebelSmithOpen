// Smooth fields of position, for what must never change at a tile's edge: how light the picture is here, how light
// its pavement, how green its open ground. Robust figures of 64 m cells of the coarse mosaic, blended over 200 m, so
// any point depends only on cells of the world and never on a window. A capture boundary becomes a slow change.
import {COARSE,COARSE_STEP} from '../data/imagery.js';

const CELL=64,NODE=32,RADIUS=3.2,FIELDS=['light','cast','pave','turf','turfLight','turfSpread'];
// What each field says where nothing was seen.
const USUAL={light:118,cast:0,pave:138,turf:.02,turfLight:120,turfSpread:.04};
const cells=new WeakMap();

const at=(list,f)=>list[Math.min(list.length-1,Math.floor(list.length*f))];
/** Pure: pixels [r,g,b] of one cell -> {field: [value, weight]}. */
export function cellFigures(px) {
  const out={};
  if (px.length<24) return out;
  const light=px.map(([r,g,b])=>r*.3+g*.59+b*.11),sorted=light.slice().sort((a,b)=>a-b),mid=at(sorted,.5);
  out.light=[mid,1];
  const grey=[],cast=[];
  px.forEach(([r,g,b],i)=>{
    const max=Math.max(r,g,b),chroma=(max-Math.min(r,g,b))/Math.max(30,max);
    if (chroma<.12 && light[i]>64 && light[i]<220) {grey.push(light[i]);cast.push((g-r)/Math.max(40,max));}
  });
  if (grey.length>9) {
    grey.sort((a,b)=>a-b);cast.sort((a,b)=>a-b);
    out.pave=[at(grey,.5),Math.min(1,grey.length/60)];
    out.cast=[Math.max(-.06,Math.min(.06,at(cast,.5))),Math.min(1,grey.length/60)];
  }
  // Open ground: neither shade nor crowns (darker than the middle) nor grey, nor water.
  const turf=[],turfLight=[],zero=out.cast?.[0] ?? 0;
  px.forEach(([r,g,b],i)=>{
    const max=Math.max(r,g,b),chroma=(max-Math.min(r,g,b))/Math.max(30,max);
    if (light[i]<Math.max(52,mid*.82) || light[i]>205 || chroma<.1 || b>g*1.02) return;
    turf.push((g-r)/Math.max(40,max)-zero);turfLight.push(light[i]);
  });
  if (turf.length>20) {
    turf.sort((a,b)=>a-b);turfLight.sort((a,b)=>a-b);
    const w=Math.min(1,turf.length/90);
    out.turf=[at(turf,.5),w];out.turfLight=[at(turfLight,.5),w];out.turfSpread=[at(turf,.85)-at(turf,.15),w];
  }
  return out;
}

const PER=CELL/COARSE_STEP,SIDE=COARSE/CELL;
function cellOf(block,c,r) {
  let list=cells.get(block);
  if (!list) cells.set(block,list=new Array(SIDE*SIDE));
  const k=r*SIDE+c;
  if (list[k]) return list[k];
  const px=[];
  for (let j=0;j<PER;j++) for (let i=0;i<PER;i++) {
    const o=((r*PER+j)*block.size+c*PER+i)*4;
    if (block.rgb[o+3]) px.push([block.rgb[o],block.rgb[o+1],block.rgb[o+2]]);
  }
  return list[k]=cellFigures(px);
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
