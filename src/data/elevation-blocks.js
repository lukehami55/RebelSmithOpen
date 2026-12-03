// Heights on one shared lattice. The survey is read in aligned 512 m blocks, each chosen once
// for every worker, and neighbouring blocks are blended where they overlap. A tile's window is
// cut from those blocks, so two tiles can never hold different ground on their shared edge.
import {geoBounds,toGeo,wrapLongitude} from './geography.js';
import {readElevationExport} from './elevation-export.js';
import {terrariumHeights} from './terrarium.js';
import {abortableDelay,sharedRead} from './requests.js';

export const DEM_BLOCK=512,DEM_PAD=32,DEM_STEP=2;
const SIDE=(DEM_BLOCK+2*DEM_PAD)/DEM_STEP+1,STORE='rebelsmith-ground-1',SLOTS=6,KEEP=900;

/** Weight of a block at a point: 1 inside, ramping through the overlap so neighbours sum to 1. */
export function blockWeight(d,size=DEM_BLOCK,pad=DEM_PAD) {
  const a=(d+pad)/(2*pad),b=(size+pad-d)/(2*pad);
  return Math.max(0,Math.min(1,a,b));
}

/** Heights travel as steps of a few millimetres, so a block read back equals the block written. */
export function packHeights(heights) {
  let lo=Infinity,hi=-Infinity;
  for (let i=0;i<heights.length;i++) {const h=heights[i];if (h<lo) lo=h;if (h>hi) hi=h;}
  const scale=Math.max(.002,(hi-lo)/65000),out=new Float32Array(2+Math.ceil(heights.length/2)),body=new Uint16Array(out.buffer,8,heights.length);
  out[0]=lo;out[1]=scale;
  const base=out[0],step=out[1];
  for (let i=0;i<heights.length;i++) body[i]=Math.round((heights[i]-base)/step);
  return out;
}
export function unpackHeights(packed,length) {
  const body=new Uint16Array(packed.buffer,packed.byteOffset+8,length),out=new Float32Array(length);
  const base=packed[0],step=packed[1];
  for (let i=0;i<length;i++) out[i]=base+body[i]*step;
  return out;
}

const locked=(name,signal,work)=>globalThis.navigator?.locks?navigator.locks.request(name,{signal},work):work();
async function store() {
  try {return globalThis.caches?await caches.open(STORE):null;} catch {return null;}
}

export class ElevationBlocks {
  /** survey: ElevationSource, read where the mosaic service does not answer. */
  constructor(survey,{stored=true}={}) {
    Object.assign(this,{survey,stored});
    this.blocks=new Map();
    this.pending=new Map();
  }

  async block(bx,bz,origin,signal) {
    const key=`${bx},${bz}`;
    if (this.blocks.has(key)) return this.blocks.get(key);
    return sharedRead(this.pending,key,signal,async shared=>{
      const name=`${origin.centerLat.toFixed(6)},${origin.centerLon.toFixed(6)},${key}`;
      const block=await locked(`ground:${name}`,shared,()=>this.resolve(name,bx,bz,origin,shared));
      if (this.blocks.size>=60) this.blocks.delete(this.blocks.keys().next().value);
      this.blocks.set(key,block);
      return block;
    });
  }

  async resolve(name,bx,bz,origin,signal) {
    const cache=this.stored?await store():null,address=`https://ground.invalid/${name}`,held=await cache?.match(address).catch(()=>null);
    const bounds=[bx*DEM_BLOCK-DEM_PAD,bz*DEM_BLOCK-DEM_PAD,(bx+1)*DEM_BLOCK+DEM_PAD,(bz+1)*DEM_BLOCK+DEM_PAD];
    if (held) {
      const packed=new Float32Array(await held.arrayBuffer());
      return {bounds,heights:unpackHeights(packed,SIDE*SIDE),source:held.headers.get('x-source') ?? '',missing:0,errors:[]};
    }
    const read=await this.read(bounds,origin,signal),packed=packHeights(read.heights);
    if (cache && !read.missing) {
      await cache.put(address,new Response(packed.slice(),{headers:{'x-source':read.source}})).catch(()=>{});
      const keys=await cache.keys().catch(()=>[]);
      for (const old of keys.slice(0,Math.max(0,keys.length-KEEP))) await cache.delete(old).catch(()=>{});
    }
    return {bounds,heights:unpackHeights(packed,SIDE*SIDE),source:read.source,missing:read.missing,errors:read.errors};
  }

  /** The national mosaic, tried patiently; the survey's own files if it is slow; worldwide terrain last. */
  async read(bounds,origin,signal) {
    const coords=new Float64Array(SIDE*SIDE*2),errors=[];
    for (let r=0;r<SIDE;r++) for (let c=0;c<SIDE;c++) {
      const [lat,lon]=toGeo(bounds[0]+c*DEM_STEP,bounds[1]+r*DEM_STEP,origin);
      coords[(r*SIDE+c)*2]=wrapLongitude(lon);coords[(r*SIDE+c)*2+1]=lat;
    }
    const controller=new AbortController(),until=AbortSignal.any([signal,controller.signal]);
    const whole=heights=>!heights.includes(NaN);
    const mosaic=async()=>{
      for (let attempt=0;attempt<4;attempt++) {
        if (attempt) await abortableDelay(350*attempt*attempt,until);
        const heights=new Float32Array(SIDE*SIDE).fill(NaN),[w,s,e,n]=geoBounds(bounds,origin);
        try {
          const slot=Math.abs(Math.round(bounds[0]*7+bounds[1]*13)/32)%SLOTS;
          const out=await locked(`ground-slot:${Math.floor(slot)}`,until,()=>readElevationExport([[w,s,e,n]],coords,heights,SIDE,{signal:until,count(){}},9000+attempt*5000));
          errors.push(...out.errors);
          if (out.filled) return {heights,source:'3DEP mosaic'};
        } catch (error) {
          until.throwIfAborted();
          errors.push(`mosaic: ${error.message}`);
        }
      }
      throw new Error('3DEP mosaic did not answer');
    };
    const files=async()=>{
      await abortableDelay(this.survey?9000:1e9,until);
      const out=await this.survey.load(bounds,origin,{signal:until,count(){}},SIDE);
      errors.push(...out.errors);
      if (out.missing) throw new Error('survey files incomplete');
      return {heights:out.heights,source:out.elevation};
    };
    let best=null;
    try {best=await Promise.any([mosaic(),files()]);}
    catch {signal.throwIfAborted();}
    finally {controller.abort();}
    const heights=best?.heights ?? new Float32Array(SIDE*SIDE).fill(NaN);
    let source=best?.source ?? '',missing=0;
    if (!whole(heights)) {
      try {
        const coarse=await terrariumHeights(coords,14,signal);
        for (let i=0;i<heights.length;i++) if (!Number.isFinite(heights[i])) heights[i]=coarse[i];
        source=source?`${source} + worldwide terrain`:'worldwide terrain';
      } catch {
        signal.throwIfAborted();
        for (let i=0;i<heights.length;i++) if (!Number.isFinite(heights[i])) {heights[i]=0;missing++;}
      }
    }
    return {heights,source,missing,errors};
  }

  /** Blocks under a window of the world. */
  async cover([w,n,e,s],origin,signal) {
    const jobs=[],span=v=>Math.floor(v/DEM_BLOCK);
    for (let bz=span(n-DEM_PAD);bz<=span(s+DEM_PAD);bz++) for (let bx=span(w-DEM_PAD);bx<=span(e+DEM_PAD);bx++) jobs.push(this.block(bx,bz,origin,signal));
    return Promise.all(jobs);
  }

  /** {heights, source, errors, missing} on the shared lattice over a window. */
  async window(bounds,origin,side,signal) {
    const blocks=await this.cover(bounds,origin,signal);
    return {heights:cutWindow(blocks,bounds,side),source:[...new Set(blocks.map(b=>b.source))].join(' | '),
      errors:blocks.flatMap(b=>b.errors).slice(0,6),missing:blocks.reduce((n,b)=>n+b.missing,0)};
  }
}

/** Blends overlapping blocks onto the lattice nodes of a window. */
export function cutWindow(blocks,[w,n],side) {
  const out=new Float32Array(side*side),total=new Float32Array(side*side);
  for (const {bounds:[bw,bn],heights} of blocks) {
    const i0=Math.round((w-bw)/DEM_STEP),j0=Math.round((n-bn)/DEM_STEP);
    for (let j=0;j<side;j++) {
      const q=j+j0;
      if (q<0 || q>=SIDE) continue;
      const wz=blockWeight(q*DEM_STEP-DEM_PAD);
      if (wz<=0) continue;
      for (let i=0;i<side;i++) {
        const p=i+i0;
        if (p<0 || p>=SIDE) continue;
        const k=wz*blockWeight(p*DEM_STEP-DEM_PAD);
        if (k<=0) continue;
        out[j*side+i]+=heights[q*SIDE+p]*k;total[j*side+i]+=k;
      }
    }
  }
  for (let k=0;k<out.length;k++) if (total[k]) out[k]/=total[k];
  return out;
}

/** Bilinear heights anywhere the blocks reach; null elsewhere. */
export function blockSampler(blocks) {
  const byKey=new Map(blocks.map(b=>[`${Math.round((b.bounds[0]+DEM_PAD)/DEM_BLOCK)},${Math.round((b.bounds[1]+DEM_PAD)/DEM_BLOCK)}`,b]));
  const node=(i,j)=>{
    const x=i*DEM_STEP,z=j*DEM_STEP;
    let sum=0,total=0;
    for (let bz=Math.floor((z-DEM_PAD)/DEM_BLOCK);bz<=Math.floor((z+DEM_PAD)/DEM_BLOCK);bz++) for (let bx=Math.floor((x-DEM_PAD)/DEM_BLOCK);bx<=Math.floor((x+DEM_PAD)/DEM_BLOCK);bx++) {
      const b=byKey.get(`${bx},${bz}`);
      if (!b) continue;
      const k=blockWeight(x-bx*DEM_BLOCK)*blockWeight(z-bz*DEM_BLOCK),p=(x-b.bounds[0])/DEM_STEP,q=(z-b.bounds[1])/DEM_STEP;
      if (k<=0 || p<0 || q<0 || p>=SIDE || q>=SIDE) continue;
      sum+=b.heights[q*SIDE+p]*k;total+=k;
    }
    return total>.999?sum/total:NaN;
  };
  return (x,z)=>{
    const u=x/DEM_STEP,v=z/DEM_STEP,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    const y=(node(i,j)*(1-a)+node(i+1,j)*a)*(1-b)+(node(i,j+1)*(1-a)+node(i+1,j+1)*a)*b;
    return Number.isFinite(y)?y:null;
  };
}
