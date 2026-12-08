// What the pixels of one imagery block call pavement and what they call green. Infrared is
// stretched differently from survey to survey, and some blocks have none, so fixed vegetation
// indices mean nothing. Figures come from the whole 512 m block and nothing else: every tile
// that reads a place reads it with the same figures.
import {pixelReader} from './pixels.js';
import {kth,selectable} from './kth.js';

const BLOCK=512,STRIDE=4,cache=new WeakMap(),known=new WeakMap();
/** Figures of a block, worked out once for all the tiles that stand on it. */
function figuresOf(imagery,bx,bz) {
  const block=imagery.blocks?.get(`${bx},${bz}`);
  if (!block) return blockStats(imagery,bx,bz);
  if (!known.has(block)) known.set(block,blockStats(imagery,bx,bz));
  return known.get(block);
}

function blockStats(imagery,bx,bz) {
  const p=pixelReader(imagery),most=(BLOCK/STRIDE)**2,figure=()=>new Float64Array(most),grey=figure(),light=figure(),all=figure(),lum=figure(),px=new Float64Array(most*6);
  let n=0,m=0;
  for (let z=bz*BLOCK+STRIDE/2;z<(bz+1)*BLOCK;z+=STRIDE) for (let x=bx*BLOCK+STRIDE/2;x<(bx+1)*BLOCK;x+=STRIDE) {
    if (!p.at(x,z) || p.v!==p.v) continue;
    const {r,g,b,v}=p,max=Math.max(r,g,b),min=Math.min(r,g,b),l=(r+g+b)/3,chroma=(max-min)/Math.max(30,max),o=n*6;
    all[n]=v;lum[n]=l;
    px[o]=v;px[o+1]=l;px[o+2]=r;px[o+3]=g;px[o+4]=b;px[o+5]=chroma;
    n++;
    if (chroma<.12 && l>60 && l<215) {grey[m]=v;light[m]=l;m++;}
  }
  const f=figures(grey.subarray(0,m),light.subarray(0,m),all.subarray(0,n),lum.subarray(0,n));
  return {...f,cast:castOf(px,n,f)};
}
/** What this picture makes of grey: its tint over asphalt-dark, lifeless ground, within bounds. */
function castOf(px,n,{paved,green,light}) {
  let count=0;
  for (let k=0;k<n;k++) {
    const o=k*6,v=px[o],l=px[o+1];
    if (v<paved+(green-paved)*.22 && l>light*.48 && l<light*.85 && px[o+5]<.24) {px.copyWithin(count*6,o,o+6);count++;}
  }
  if (count<60) return [1,1,1];
  // Only a warm tint is taken out: a cold one is mostly shade.
  const q=new Float64Array(count),[r,g,b]=[2,3,4].map(k=>{for (let i=0;i<count;i++) q[i]=px[i*6+k]/px[i*6+1];return 1/Math.max(.93,Math.min(1.08,selectable(q)?kth(q,q.length>>1):q.sort()[q.length>>1]));});
  return r<1 && b>1?[r,g,b]:[1,1,1];
}
const at=(list,f)=>list[Math.min(list.length-1,Math.floor(list.length*f))];
/** Pure: index and brightness samples -> {paved,green,light}. */
export function figures(grey,light,all,lum) {
  if (all.length<60) return {paved:0,green:.35,light:140,known:false};
  // Typed lists (blockStats) are only asked a few quantiles: selection finds the same values without sorting.
  if (![grey,light,all,lum].some(Array.isArray) && [grey,light,all,lum].every(selectable)) {
    const pick=(list,f)=>kth(list,Math.min(list.length-1,Math.floor(list.length*f)));
    const paved=grey.length>60?pick(grey,.3):pick(all,.05);
    const spread=pick(all,.95)-pick(all,.05),green=Math.max(paved+Math.max(.06,spread*.35),pick(all,.88));
    return {paved,green,light:light.length>60?pick(light,.5):pick(lum,.6),known:true};
  }
  for (const list of [grey,light,all,lum]) if (Array.isArray(list)) list.sort((a,b)=>a-b);else list.sort();
  // Crowns hang over pavement and roofs shine, so read the low side of what is grey.
  const paved=grey.length>60?at(grey,.3):at(all,.05);
  const spread=at(all,.95)-at(all,.05),green=Math.max(paved+Math.max(.06,spread*.35),at(all,.88));
  return {paved,green,light:light.length>60?at(light,.5):at(lum,.6),known:true};
}

/** {veg(x,z): 0 pavement .. 1 lush, or null; light(x,z): brightness over this block's usual grey; stats(x,z)} */
export function readEvidence(tile) {
  if (!tile.imagery) return null;
  if (cache.has(tile.imagery)) return cache.get(tile.imagery);
  const {imagery}=tile,blocks=new Map(),c=[0,0,0];
  // Reads come in runs: the block of the last one nearly always holds the next.
  let lastX=NaN,lastZ=NaN,last=null;
  const stats=(x,z)=>{
    const bx=Math.floor(x/BLOCK),bz=Math.floor(z/BLOCK);
    if (bx===lastX && bz===lastZ) return last;
    const k=bx*4096+bz;
    if (!blocks.has(k)) blocks.set(k,figuresOf(imagery,bx,bz));
    lastX=bx;lastZ=bz;
    return last=blocks.get(k);
  };
  const out={stats,pixels:pixelReader(imagery),
    veg(x,z) {
      const v=imagery.ndvi(x,z);
      if (v==null) return null;
      const s=stats(x,z);
      return (v-s.paved)/(s.green-s.paved);
    },
    /** {chroma,warm,l}, with the picture's own tint taken out where that makes a point greyer. */
    tone(x,z) {
      if (!imagery.color(x,z,c)) return null;
      return toneOf(c[0],c[1],c[2],stats(x,z).cast,{chroma:0,warm:0,l:0});
    },
    light(x,z) {return imagery.color(x,z,c)?(c[0]+c[1]+c[2])/3/stats(x,z).light:null;},
    /** 0..1: how much a point looks like asphalt or concrete. Shade reads as unknown (.4). */
    paved(x,z) {
      const p=out.pixels,s=stats(x,z);
      return p.at(x,z) && p.v===p.v?pavedOf(p,s):.4;
    }};
  cache.set(imagery,out);
  return out;
}
const tone={chroma:0,warm:0,l:0};
/** The tone of one colour: see tone above. */
export function toneOf(r,g,b,cast,out=tone) {
  const max=Math.max(r,g,b),top0=Math.max(30,max);
  let chroma=(max-Math.min(r,g,b))/top0,warm=(r-b)/top0;
  if (cast[0]<1) {
    const R=r*cast[0],G=g*cast[1],B=b*cast[2],top=Math.max(R,G,B);
    chroma=Math.min(chroma,(top-Math.min(R,G,B))/Math.max(30,top));warm=Math.min(warm,(R-B)/Math.max(30,top));
  }
  out.chroma=chroma;out.warm=warm;out.l=(r+g+b)/3;
  return out;
}
/** paved of one pixel {r,g,b,v} under a block's figures. */
export function pavedOf(p,s) {
  const v=(p.v-s.paved)/(s.green-s.paved),{chroma,warm,l}=toneOf(p.r,p.g,p.b,s.cast),{light}=s;
  if (l<light*.42) return v<.3?.5:.25;
  // Fresh concrete is bright and warm, and answers a little like dry grass.
  const pale=Math.max(0,Math.min(1,(l/light-1.05)/.3))*(chroma<.16?1:0);
  const a=1-Math.max(0,Math.min(1,(v-.1-pale*.3)/.2)),b=1-Math.max(0,Math.min(1,(chroma-.13)/.13)),d=1-Math.max(0,Math.min(1,(warm-.12)/.1));
  return a*Math.min(b,d);
}
