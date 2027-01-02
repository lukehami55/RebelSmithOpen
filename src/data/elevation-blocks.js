import {compute} from './evidence-work.js';
// Heights on one shared lattice. The survey is asked for by the square kilometre, which costs the
// services no more than a corner of one, and each sheet is chosen once for every worker. Aligned
// 512 m blocks are cut from the sheets and blended where they overlap, so two tiles can never hold
// different ground on their shared edge.
import {canonicalBoxes,geoBounds,toGeo,wrapLongitude} from './geography.js';
import {surveyKey} from './frame.js';
import {readElevationExport} from './elevation-export.js';
import {terrariumHeights} from './terrarium.js';
import {abortableDelay,sharedRead} from './requests.js';
import {hurried} from './hurry.js';
import {Keep} from './keep.js';
import {decoded} from './decode-log.js';

export const DEM_BLOCK=512,DEM_PAD=32,DEM_STEP=2;
export const SHEET=1024;
const SIDE=(DEM_BLOCK+2*DEM_PAD)/DEM_STEP+1,WIDE=(SHEET+2*DEM_PAD)/DEM_STEP+1,PER=SHEET/DEM_BLOCK,STORE='rebelsmith-ground-5',KEEP=260,HASTY='rebelsmith-ground-hasty-1';

/**
 * The source of ground read from the mosaic because the files of its 1 m surveys did not answer. It names them: what is read of those files
 * beside the ground (walls, data/survey-fine.js) is then asked for as ever, and a tile that goes without says so.
 */
export const STOOD_IN='3DEP mosaic for the 1 m surveys';

/** Weight of a block at a point: 1 inside, ramping through the overlap so neighbours sum to 1. */
export function blockWeight(d,size=DEM_BLOCK,pad=DEM_PAD) {
  const a=(d+pad)/(2*pad),b=(size+pad-d)/(2*pad);
  return Math.max(0,Math.min(1,a,b));
}

/**
 * The ground that each and every tile drawing something in `box` holds for its own window, as [w,n,e,s], or null where there is none.
 * What is read of a street there costs no sheet and no block, and comes out the same in all of them. tile, halo: a tile and its window;
 * reach: how far past its window a tile still draws things.
 */
export function sharedGround([w,n,e,s],{tile=256,halo=64,reach=40}={}) {
  const span=(a,b)=>{
    // The tiles from first to last; the last one's window starts, and the first one's ends, with a whole block and its overlap.
    const first=Math.floor((a-halo-reach)/tile),last=Math.floor((b+halo+reach)/tile),edge=DEM_PAD+DEM_STEP;
    return [Math.floor((last*tile-halo-DEM_PAD)/DEM_BLOCK)*DEM_BLOCK+edge,(Math.floor(((first+1)*tile+halo+DEM_PAD)/DEM_BLOCK)+1)*DEM_BLOCK-edge];
  };
  const [x0,x1]=span(w,e),[z0,z1]=span(n,s);
  return x0<x1 && z0<z1?[x0,z0,x1,z1]:null;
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
async function store(name=STORE) {
  try {return globalThis.caches?await caches.open(name):null;} catch {return null;}
}

export class ElevationBlocks {
  /** survey: ElevationSource, read where the mosaic service does not answer. */
  constructor(survey,{stored=true}={}) {
    Object.assign(this,{survey,stored});
    this.blocks=new Keep('heights',{bytes:9e6});
    this.sheets=new Keep('height sheets',{count:4});
    if (stored) for (const old of [HASTY,'rebelsmith-ground-4']) globalThis.caches?.delete(old).catch(()=>{});
    this.pending=new Map();
  }

  async block(bx,bz,origin,signal,allow=false) {
    const key=`${bx},${bz}`;
    if (this.blocks.has(key)) return this.blocks.get(key);
    const sx=Math.floor(bx/PER),sz=Math.floor(bz/PER),sheet=await this.sheet(sx,sz,origin,signal,allow);
    if (this.blocks.has(key)) return this.blocks.get(key);
    const block=await compute(signal,()=>cutBlock(sheet,bx-sx*PER,bz-sz*PER,bx,bz));
    this.blocks.set(key,block);
    return block;
  }

  async sheet(sx,sz,origin,signal,allow=false) {
    const key=`${sx},${sz}`;
    if (this.sheets.has(key)) return this.sheets.get(key);
    return sharedRead(this.pending,key+(allow?'!':''),signal,async shared=>{
      const name=surveyKey(origin,sx,sz,SHEET);
      const sheet=await locked(`ground:${name}`,shared,()=>this.resolve(name,sx,sz,origin,shared,allow));
      this.sheets.set(key,sheet);
      return sheet;
    });
  }

  /** Degrees the sheet under a 512 m block is asked for by. */
  geoOf(sx,sz,origin) {return geoBounds([sx*SHEET-DEM_PAD,sz*SHEET-DEM_PAD,(sx+1)*SHEET+DEM_PAD,(sz+1)*SHEET+DEM_PAD],origin);}
  /** Sheets under a window. */
  sheetsUnder([w,n,e,s]) {
    const out=[];
    for (let sz=Math.floor((n-DEM_PAD)/SHEET);sz<=Math.floor((s+DEM_PAD)/SHEET);sz++) for (let sx=Math.floor((w-DEM_PAD)/SHEET);sx<=Math.floor((e+DEM_PAD)/SHEET);sx++) out.push([sx,sz]);
    return out;
  }

  async resolve(name,sx,sz,origin,signal,allow) {
    const cache=this.stored?await store():null,hasty=this.stored?await store(HASTY):null,address=`https://ground.invalid/${name}`;
    const held=await cache?.match(address).catch(()=>null) ?? await hasty?.match(address).catch(()=>null);
    const bounds=[sx*SHEET-DEM_PAD,sz*SHEET-DEM_PAD,(sx+1)*SHEET+DEM_PAD,(sz+1)*SHEET+DEM_PAD];
    if (held) {
      const t=performance.now(),packed=new Float32Array(await held.arrayBuffer());
      decoded('sheet kept',`${sx},${sz}`,performance.now()-t);
      const label=decodeURIComponent(held.headers.get('x-source') ?? '');
      return {bounds,heights:await compute(signal,()=>unpackHeights(packed,WIDE*WIDE)),source:label,missing:0,errors:[],late:label==='worldwide terrain'};
    }
    const t=performance.now(),read=await this.read(bounds,origin,signal,allow),packed=await compute(signal,()=>packHeights(read.heights));
    decoded('sheet read',`${sx},${sz}`,performance.now()-t);
    if (cache && !read.missing) {
      // Ground made in a hurry, or from what stood in for its source, holds for this visit only.
      await (read.late || read.brief?hasty ?? cache:cache).put(address,new Response(packed.slice(),{headers:{'x-source':encodeURIComponent(read.source)}})).catch(()=>{});
      const keys=await cache.keys().catch(()=>[]);
      for (const old of keys.slice(0,Math.max(0,keys.length-KEEP))) await cache.delete(old).catch(()=>{});
    }
    return {bounds,heights:await compute(signal,()=>unpackHeights(packed,WIDE*WIDE)),source:read.source,missing:read.missing,errors:read.errors,late:read.late};
  }

  /**
   * Heights of a sheet, from the first of these that holds it: the seamless 1 m survey, the 1 m surveys as flown, the national mosaic. Which
   * one that is follows from what is published, never from which answered first, so a place is the same on every
   * load. A source that does not answer is unknown and the read fails, to be tried again; only at speed, or where
   * allow says the stated limit has passed, does coarser ground stand in, for this visit.
   */
  async read(bounds,origin,signal,allow=false) {
    const coords=new Float64Array(WIDE*WIDE*2),errors=[],geo=geoBounds(bounds,origin);
    // This projection is separable. Compute each longitude and latitude once
    // per sheet instead of repeating both conversions for all 296,000 samples.
    const longitudes=new Float64Array(WIDE);
    for (let c=0;c<WIDE;c++) longitudes[c]=wrapLongitude(toGeo(bounds[0]+c*DEM_STEP,bounds[1],origin)[1]);
    for (let r=0;r<WIDE;r++) {
      const lat=toGeo(bounds[0],bounds[1]+r*DEM_STEP,origin)[0];
      for (let c=0;c<WIDE;c++) {
        coords[(r*WIDE+c)*2]=longitudes[c];coords[(r*WIDE+c)*2+1]=lat;
      }
    }
    const haste=hurried(signal,bounds,{patience:7000,before:13}),until=haste.signal;
    const again=async (tries,work)=>{
      for (let attempt=0;;attempt++) {
        if (attempt) await abortableDelay(450*attempt*attempt,until);
        try {return await work(attempt);} catch (error) {
          until.throwIfAborted();
          if (errors.length<6) errors.push(String(error.message ?? error));
          if (attempt+1>=tries) throw error;
        }
      }
    };
    let heights=null,source='',brief=false;
    try {
      heights=this.survey?await again(3,()=>this.survey.seamless(coords,canonicalBoxes(geo),{signal:until,count(){}})):null;
      source='seamless 1 m';
      if (!heights && this.survey?.surveyed) {
        // The surveys the mosaic is made of, from files that answer in a second: the mosaic itself is drawn on request, in one to
        // twenty. It stands in where they leave a gap, and for this visit where they cannot be read, asked three times: it is the same
        // ground to a few centimetres.
        heights=await again(3,()=>this.survey.surveyed(coords,canonicalBoxes(geo),{signal:until,count(){}})).catch(()=>{until.throwIfAborted();brief=true;return null;});
        source='1 m surveys';
      }
      if (!heights) {
        heights=await again(3,async attempt=>{
          const out=new Float32Array(WIDE*WIDE).fill(NaN),read=await readElevationExport([geo],coords,out,WIDE,{signal:until,geo,whole:true,count(){}},14000+attempt*6000);
          if (!read.filled) throw new Error(read.errors[0] ?? '3DEP mosaic did not answer');
          return out;
        });
        source=brief?STOOD_IN:'3DEP mosaic';
      }
    } catch (error) {
      signal.throwIfAborted();
      if (!haste.late && !allow) throw error;
      heights=null;
    } finally {haste.done();}
    const late=!heights;
    heights??=new Float32Array(WIDE*WIDE).fill(NaN);
    if (heights.includes(NaN)) {
      // Past the survey's edge, or where it would not answer in time: the worldwide terrain.
      const coarse=await terrariumHeights(coords,14,signal);
      for (let i=0;i<heights.length;i++) if (!Number.isFinite(heights[i])) heights[i]=coarse[i];
      source=late?'worldwide terrain':`${source} + worldwide terrain`;
    }
    return {heights,source,missing:0,errors:late?errors:[],late,brief};
  }

  /** Blocks under a window of the world. */
  async cover([w,n,e,s],origin,signal,allow=false) {
    const jobs=[],span=v=>Math.floor(v/DEM_BLOCK);
    for (let bz=span(n-DEM_PAD);bz<=span(s+DEM_PAD);bz++) for (let bx=span(w-DEM_PAD);bx<=span(e+DEM_PAD);bx++) jobs.push(this.block(bx,bz,origin,signal,allow));
    return Promise.all(jobs);
  }

  /** Blocks under places [x,z], each with what blends into it there: {all, done}, all filled as they arrive, done once none is to come. */
  under(places,origin,signal,allow=false) {
    const keys=new Map(),span=v=>Math.floor(v/DEM_BLOCK);
    for (const [x,z] of places) for (let bz=span(z-DEM_PAD);bz<=span(z+DEM_PAD);bz++) for (let bx=span(x-DEM_PAD);bx<=span(x+DEM_PAD);bx++) keys.set(`${bx},${bz}`,[bx,bz]);
    const all=[],ground={all,lost:false};
    ground.done=Promise.all([...keys.values()].map(([bx,bz])=>this.block(bx,bz,origin,signal,allow).then(b=>{all.push(b);},()=>{ground.lost=true;})));
    return ground;
  }

  /** {heights, source, errors, missing} on the shared lattice over a window. */
  async window(bounds,origin,side,signal,allow=false) {
    const blocks=await this.cover(bounds,origin,signal,allow);
    return {heights:await compute(signal,()=>cutWindow(blocks,bounds,side)),source:[...new Set(blocks.map(b=>b.source))].join(' | '),
      errors:blocks.flatMap(b=>b.errors).slice(0,6),missing:blocks.reduce((n,b)=>n+b.missing,0),late:blocks.some(b=>b.late)};
  }
}

/** One 512 m block of a sheet, on the same lattice. */
export function cutBlock(sheet,i,j,bx,bz) {
  const out=new Float32Array(SIDE*SIDE),step=DEM_BLOCK/DEM_STEP;
  for (let r=0;r<SIDE;r++) out.set(sheet.heights.subarray((j*step+r)*WIDE+i*step,(j*step+r)*WIDE+i*step+SIDE),r*SIDE);
  return {bounds:[bx*DEM_BLOCK-DEM_PAD,bz*DEM_BLOCK-DEM_PAD,(bx+1)*DEM_BLOCK+DEM_PAD,(bz+1)*DEM_BLOCK+DEM_PAD],heights:out,source:sheet.source,missing:sheet.missing,errors:sheet.errors,late:sheet.late};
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
