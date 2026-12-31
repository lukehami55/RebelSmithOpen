// What this part of the picture calls pavement, turf, shade and crown. Histograms of 64 m cells of the world, summed
// with a smooth kernel 150 m wide: the figures at a point are the same whichever tile asks, and drift where tiles used
// to jump. Reads no further than 240 m past a tile, which its photograph blocks always cover.
import {pixelReader} from '../gen/ground/pixels.js';

const BLOCK=512,CELL=64,NODE=32,RADIUS=2.4,BINS=64;
const VEG=[-.35,.75],HIST={all:VEG,grey:VEG,turf:VEG,live:VEG,lum:[0,256],pave:[0,256],lawn:[0,256],nir:[0,256],cast:[-.16,.16],fresh:[-.3,.3]};
const NAMES=Object.keys(HIST),KEYS=['paved','turf','light','pave','cast','fresh','floor','photo','lawn','bright','full','lit'];
const bin=(v,range)=>{const a=range[0];return Math.max(0,Math.min(BINS-1,Math.floor((v-a)/(range[1]-a)*BINS)));};

function readCell(imagery,w,n,stride) {
  const out={n:0,sum:0},p=pixelReader(imagery);
  for (const k of NAMES) out[k]=new Float32Array(BINS);
  const {all,grey,turf,live,lum,pave,lawn,nir:glow,cast,fresh}=out;
  for (let z=n+stride/2;z<n+CELL;z+=stride) for (let x=w+stride/2;x<w+CELL;x+=stride) {
    if (!p.at(x,z) || p.v!==p.v) continue;
    const {r,g,b,v,nir}=p,max=Math.max(r,g,b),l=r*.3+g*.59+b*.11,chroma=(max-Math.min(r,g,b))/Math.max(30,max);
    out.n++;out.sum+=l;
    all[bin(v,VEG)]++;lum[bin(l,HIST.lum)]++;
    if (chroma<.12 && l>60 && l<215) {grey[bin(v,VEG)]++;pave[bin(l,HIST.pave)]++;cast[bin((g-r)/Math.max(40,max),HIST.cast)]++;}
    if (g<r*.84) continue;
    if (v>.06) {live[bin(v,VEG)]++;if (nir===nir) glow[bin(nir,HIST.nir)]++;}
    if (l<58 || l>205 || chroma<.09 || b>g*1.02) continue;
    // Smooth, lit and coloured: open ground that something grows on.
    let rough=0;
    for (let k=0;k<4;k++) if (p.colour(x+AX[k],z+AZ[k])) rough=Math.max(rough,Math.abs(p.r*.3+p.g*.59+p.b*.11-l));
    if (rough>l*.085+3) continue;
    turf[bin(v,VEG)]++;lawn[bin(l,HIST.lawn)]++;fresh[bin((g-r)/Math.max(40,max),HIST.fresh)]++;
  }
  return out;
}
const AX=[1,-1,0,0],AZ=[0,0,1,-1];
const quantile=(h,f,[a,b],least)=>{
  let total=0;
  for (let i=0;i<BINS;i++) total+=h[i];
  if (total<least) return null;
  let s=0;
  for (let i=0;i<BINS;i++) {
    if (s+h[i]>=total*f) return a+(i+(h[i]?(total*f-s)/h[i]:.5))/BINS*(b-a);
    s+=h[i];
  }
  return b;
};
// Between-class variance, as raster.js otsu does over samples.
function split(h,[a,b]) {
  let total=0,sum=0,w=0,s=0,best=-1,at=0;
  for (let i=0;i<BINS;i++) {total+=h[i];sum+=h[i]*i;}
  for (let i=0;i<BINS-1;i++) {
    w+=h[i];s+=h[i]*i;
    if (!w || w===total) continue;
    const d=s/w-(sum-s)/(total-w),v=w*(total-w)*d*d;
    if (v>best) {best=v;at=i+1;}
  }
  return a+at/BINS*(b-a);
}

const ramp=t=>Math.max(0,Math.min(1,t));
/** Pure: summed histograms -> figures. */
export function groundFigures(h,n,sum) {
  const grey=quantile(h.grey,.3,VEG,14),all5=quantile(h.all,.05,VEG,20) ?? 0,paved0=grey ?? all5,photo=n?sum/n:115;
  // In a yard what is coloured and smooth is earth and rust, no greener than the grey, and its deep shade, black in infrared, drags
  // the low side of the grey far down. Then the grey's middle is pavement, and turf lies where the live ground of this picture says.
  const live=quantile(h.live,.9,VEG,14) ?? .4,seen=quantile(h.turf,.66,VEG,14),mid=grey===null?paved0:Math.max(paved0,quantile(h.grey,.6,VEG,14));
  const yard=seen===null || grey===null?0:(1-ramp((seen-quantile(h.grey,.8,VEG,14))/.12))*ramp((mid-paved0-.09)/.07);
  const paved=paved0+(mid-paved0)*yard,turf=seen===null?null:seen+(Math.max(seen,paved+.75*(live-paved))-seen)*yard;
  const floor=n>40?Math.max(.07,Math.min(.2,split(h.all,VEG))):.12;
  return {lit:quantile(h.pave,.8,[0,256],14) ?? 150,paved,turf:turf ?? Math.max(paved+.2,quantile(h.all,.8,VEG,20) ?? .25),
    light:quantile(h.lum,.6,[0,256],20) ?? 125,pave:quantile(h.pave,.5,[0,256],14) ?? 138,
    cast:Math.max(-.06,Math.min(.06,quantile(h.cast,.5,[-.16,.16],14) ?? 0)),fresh:quantile(h.fresh,.5,[-.3,.3],14) ?? .02,
    floor,photo,lawn:Math.max(Math.max(88,photo*.75),Math.min(165,quantile(h.lawn,.5,[0,256],14) ?? Math.max(90,Math.min(150,photo*.95)))),
    bright:quantile(h.nir,.7,[0,256],14) ?? 150,full:Math.max(floor+.05,live)};
}

/** figures(x,z,out): continuous in position. cellsOf(bx,bz): where finished cells of a 512 m block are kept, or null. */
export function createGroundTone(imagery,{stride=3,cellsOf=null}={}) {
  const own=new Map(),nodes=new Map();
  // Grass is .3 and more in infrared and .1 in what stands in for it (data/imagery.js pseudoInfrared). Where a tile holds blocks of both
  // kinds each is measured by its own: beside a true one the lawns of a block without infrared would pass for pavement.
  const guessed=b=>b?.source==='naip without infrared',blocks=[...(imagery.blocks?.values() ?? [])],kinds=blocks.some(guessed) && !blocks.every(guessed),kindAt=(x,z)=>kinds && guessed(imagery.blockAt(Math.floor(x/BLOCK),Math.floor(z/BLOCK)));
  const cell=(i,j)=>{
    const store=cellsOf?.(Math.floor(i/8),Math.floor(j/8)) ?? own,key=`${stride}:${i},${j}`;
    let c=store.get(key);
    if (!c) store.set(key,c=readCell(imagery,i*CELL,j*CELL,stride));
    return c;
  };
  const node=(i,j,kind)=>{
    const key=((i+65536)*131072+j+65536)*2+(kind?1:0),had=nodes.get(key);
    if (had) return had;
    const u=i*NODE/CELL-.5,v=j*NODE/CELL-.5,h={};
    let n=0,sum=0;
    for (const k of NAMES) h[k]=new Float32Array(BINS);
    for (let q=Math.ceil(v-RADIUS);q<=v+RADIUS;q++) for (let p=Math.ceil(u-RADIUS);p<=u+RADIUS;p++) {
      const d=((p-u)**2+(q-v)**2)/RADIUS**2;
      if (d>=1 || kinds && kindAt((p+.5)*CELL,(q+.5)*CELL)!==kind) continue;
      const c=cell(p,q),k=(1-d)*(1-d);
      n+=c.n*k;sum+=c.sum*k;
      for (const name of NAMES) {const a=h[name],b=c[name];for (let t=0;t<BINS;t++) a[t]+=b[t]*k;}
    }
    const out=groundFigures(h,n,sum);
    nodes.set(key,out);
    return out;
  };
  return (x,z,out={})=>{
    const u=x/NODE,v=z/NODE,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=kindAt(x,z),A=node(i,j,k),B=node(i+1,j,k),C=node(i,j+1,k),D=node(i+1,j+1,k);
    for (const k of KEYS) out[k]=(A[k]*(1-a)+B[k]*a)*(1-b)+(C[k]*(1-a)+D[k]*a)*b;
    return out;
  };
}
const held=new WeakMap();
/** The figures of a tile's own photograph blocks; finished cells live as long as their block does. */
export function groundToneOf(imagery) {
  if (!imagery) return null;
  if (!held.has(imagery)) held.set(imagery,createGroundTone(imagery,{cellsOf:imagery.blockAt?(bx,bz)=>{
    const block=imagery.blockAt(bx,bz);
    return block?block.cells ??=new Map():null;
  }:null}));
  return held.get(imagery);
}
