// Aerial imagery as evidence (it is never drawn). Nearby: USDA NAIP at full
// resolution with near infrared, from the Forest Service or The National Map. Far away, or when NAIP
// does not answer: the cached USGS basemap.
import {geoBounds} from './geography.js';
import {sharedRead,abortableDelay} from './requests.js';
import {hurried} from './hurry.js';
import {netFetch,RANK,tileGeo} from './net.js';
import {agreedMosaic,agreedPhoto,heldPhoto,locked} from './imagery-store.js';
import {Keep} from './keep.js';
import {decoded} from './decode-log.js';

// Three services carry the same NAIP photographs. The Forest Service's copy on the federal GeoPlatform answers first: in
// Dec 2026 timing it gave a picture in a median 1.6-1.8 s against 9-11 s for The National Map's NAIP Plus, never failed,
// and held the same year or newer. The National Map's two stand behind it. One can hang while another answers, so each
// worker remembers which is down and goes straight past it for a while.
const SERVERS=[
  ['GeoPlatformNAIP','https://imagery.geoplatform.gov/iipp/rest/services/NAIP/NAIP_plus/ImageServer/exportImage'],
  ['USGSNAIPImagery','https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage'],
  ['USGSNAIPPlus','https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage'],
].map(([name,url])=>({name,url,strikes:0,until:0}));
const REST=120000,HEDGE=13000;
const usable=now=>SERVERS.filter(s=>s.until<=now);
// Every worker hears of a server that is down.
const news=globalThis.BroadcastChannel && globalThis.WorkerGlobalScope?new BroadcastChannel('rebelsmith-naip'):null;
if (news) news.onmessage=({data})=>{const s=SERVERS[data.server];if (s) {s.until=data.until;s.strikes=1;}};
function struck(server) {
  if (++server.strikes>=2) {
    server.until=Date.now()+REST;server.strikes=1;
    news?.postMessage({server:SERVERS.indexOf(server),until:server.until});
  }
}
const TILES='https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile';
export const BLOCK=512, BLOCK_PAD=16;

// The network worker keeps the services' queues; this only bounds what one worker holds at once.
const LIMIT=24;
let active=0,focus=[0,0];
const waiting=[];
/** Where the player is: the nearest block in the queue goes next. */
export const setImageryFocus=(x,z)=>{focus=[x,z];};
const away=([w,n,e,s])=>Math.hypot(Math.max(w-focus[0],0,focus[0]-e),Math.max(n-focus[1],0,focus[1]-s));
async function turn(signal,bounds,work) {
  if (active>=LIMIT) await new Promise((resolve,reject)=>{
    const entry={resolve,bounds};
    waiting.push(entry);
    signal.addEventListener('abort',()=>{const i=waiting.indexOf(entry);if (i>=0) {waiting.splice(i,1);reject(signal.reason);}},{once:true});
  });
  active++;
  try {return await work();}
  finally {
    active--;
    let best=-1,least=Infinity;
    waiting.forEach((w,i)=>{const d=away(w.bounds);if (d<least) {least=d;best=i;}});
    if (best>=0) waiting.splice(best,1)[0].resolve();
  }
}

// One photograph: the first server, and beside it the next when the first has been silent for long. They carry the
// same pictures, but not to the last grey level, so a refusal is asked of the first again (net-worker.js) before the second is.
async function ask(server,query,signal,limit,sent) {
  const response=await netFetch(`${server.url}?${query}`,{signal,limit,geo:query.get('bbox').split(',').map(Number),rank:RANK.photo,sent});
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error(`NAIP HTTP ${response.status}`);
  const blob=await response.blob();
  if (await dropped(blob)) throw new Error('NAIP band missing');
  server.strikes=0;
  blob.from=server.name;
  return blob;
}
/** The services sometimes leave one band out of part of a picture: there everything turns teal, or all of it alive. */
export function bandMissing(data) {
  let lost=0,n=0;
  for (let i=0;i<data.length;i+=4) {
    n++;
    const low=(data[i]<3)+(data[i+1]<3)+(data[i+2]<3);
    // Infrared is truly nought over water and in deep shade: only where the other two are well lit is it missing.
    if (low===1 && data[i]+data[i+1]+data[i+2]-Math.max(data[i],data[i+1],data[i+2])>100) lost++;
  }
  return lost>n*.004;
}
const dropped=async blob=>bandMissing(await pixels(blob,256));
async function either(list,query,signal,limit) {
  const controller=new AbortController(),until=AbortSignal.any([signal,controller.signal]);
  // The second waits from when the first was really sent: standing in line is not slowness.
  let begun;
  const first=new Promise(r=>{begun=r;});
  const job=async (server,i)=>{
    try {
      if (i) {await first;await abortableDelay(HEDGE*i,until);}
      return await ask(server,query,until,limit,begun);
    } catch (error) {
      begun(); // it may have been refused before it was ever sent
      if (!until.aborted) struck(server);
      throw error;
    }
  };
  try {return await Promise.any(list.map(job));}
  catch (error) {signal.throwIfAborted();throw error.errors?.[0] ?? error;}
  finally {controller.abort();}
}
// At speed a photograph that will not come in time is given up: the mosaic's answer now is worth more.
async function request(bounds,origin,size,bands,signal) {
  const until=hurried(signal,bounds);
  try {return await askAll(bounds,origin,size,bands,until.signal);}
  catch (error) {
    if (until.late) throw Object.assign(new Error('photograph too late'),{late:true});
    throw error;
  }
  finally {until.done();}
}
async function askAll(bounds,origin,size,bands,signal) {
  const bbox=geoBounds(bounds,origin);
  const query=new URLSearchParams({bbox:bbox.join(','),bboxSR:'4326',imageSR:'4326',size:`${size},${size}`,
    format:'jpg',adjustAspectRatio:'false',interpolation:'RSP_BilinearInterpolation',f:'image',compressionQuality:'82'});
  if (bands) query.set('bandIds',bands);
  let last=new Error('No NAIP service is answering');
  for (let attempt=0;attempt<3;attempt++) {
    if (!usable(Date.now()).length) break;
    try {
      return await turn(signal,bounds,()=>{
        // The wait for a turn may have outlived a server.
        const list=usable(Date.now());
        if (!list.length) throw new Error('NAIP service went down');
        return either(list,query,signal,19000+attempt*5000);
      });
    } catch (error) {
      signal.throwIfAborted();
      last=error;
      await abortableDelay(250*(attempt+1)*(.6+Math.random()*.8),signal);
    }
  }
  throw last;
}

async function pixels(blob,size) {
  const bitmap=await createImageBitmap(blob);
  const canvas=new OffscreenCanvas(size,size),ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';
  // At its own size it is copied, not resampled: the same bytes for a third less time (measured in a worker).
  if (bitmap.width===size && bitmap.height===size) ctx.drawImage(bitmap,0,0);else ctx.drawImage(bitmap,0,0,size,size);
  bitmap.close();
  return lift(canvas,ctx,size);
}
/** A canvas's pixels; its own copy is given back at once, not whenever somebody collects it. */
function lift(canvas,ctx,size) {
  const {data}=ctx.getImageData(0,0,size,size);
  canvas.width=canvas.height=0;
  return data;
}

const tileCache=new Keep('mosaic pictures',{count:32,of:b=>b.width*b.height*4}),tilePending=new Map();
async function mapTile(z,x,y,signal) {
  const key=`${z}/${y}/${x}`;
  if (tileCache.has(key)) return tileCache.get(key);
  return sharedRead(tilePending,key,signal,async shared=>{
    const response=await netFetch(`${TILES}/${key}`,{signal:shared,limit:12000,geo:tileGeo(z,x,y),rank:z<15?RANK.far:RANK.near,keep:true});
    if (!response.ok) throw new Error(`Basemap HTTP ${response.status}`);
    const bitmap=await createImageBitmap(await response.blob());
    tileCache.set(key,bitmap);
    return bitmap;
  });
}

/** Basemap mosaic of any window: RGBA bytes, north up. */
export async function basemap(bounds,origin,size,zoom,signal) {
  const [west,south,east,north]=geoBounds(bounds,origin),n=2**zoom;
  const tx=lon=>(lon+180)/360*n,ty=lat=>{const r=lat*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n;};
  const x0=tx(west),x1=tx(east),y0=ty(north),y1=ty(south);
  const canvas=new OffscreenCanvas(size,size),ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';
  const jobs=[];
  for (let y=Math.floor(y0);y<=Math.floor(y1);y++) for (let x=Math.floor(x0);x<=Math.floor(x1);x++)
    jobs.push(mapTile(zoom,((x%n)+n)%n,y,signal).catch(()=>{signal.throwIfAborted();return mapTile(zoom,((x%n)+n)%n,y,signal);}).then(bitmap=>({bitmap,x,y})));
  // All of it or none: a window with a hole would be read as ground.
  const parts=await Promise.all(jobs);
  // In one order, whichever arrived first: two workers must hold the same pixels.
  for (const {bitmap,x,y} of parts) {
    const sx=size/(x1-x0),sy=size/(y1-y0);
    ctx.drawImage(bitmap,(x-x0)*sx,(y-y0)*sy,sx+.6,sy+.6);
  }
  return lift(canvas,ctx,size);
}

// The tile workers are busy computing, and in a busy worker every step of reading a photograph waits for the work in hand
// (measured: two to six seconds a block). So one worker that only fetches (the scout) reads and decodes each block once and
// hands its pixels to whichever tile worker asks, in one message. The same code reads it there: the pixels are the same.
let reader=null,asked=0;
const answers=new Map();
/** Tile worker: blocks are asked of the reader at the end of this line. */
export function attachPhotos(port) {
  reader=port;
  port.onmessage=({data})=>{
    const a=answers.get(data.id);
    if (!a) return;
    answers.delete(data.id);
    if (data.error) a.reject(Object.assign(new Error(data.error),{late:data.late}));else a.resolve(data.block);
  };
}
/** Reader: answers a tile worker's line from its own source (source() gives the current one). */
export function servePhotos(port,source) {
  const jobs=new Map();
  port.onmessage=async ({data})=>{
    if (data.cancel) {jobs.get(data.cancel)?.abort();jobs.delete(data.cancel);return;}
    const controller=new AbortController(),imagery=source().imagery;
    jobs.set(data.id,controller);
    imagery.blocks.most=Math.max(imagery.blocks.most,84e6);
    try {port.postMessage({id:data.id,block:await imagery.block(data.bx,data.bz,data.origin,controller.signal)});}
    catch (error) {if (!controller.signal.aborted) port.postMessage({id:data.id,error:String(error.message ?? error),late:Boolean(error.late)});}
    finally {jobs.delete(data.id);}
  };
}
const fromReader=(bx,bz,origin,signal)=>new Promise((resolve,reject)=>{
  const id=++asked;
  answers.set(id,{resolve,reject});
  signal.addEventListener('abort',()=>{if (answers.delete(id)) {reader.postMessage({cancel:id});reject(signal.reason);}},{once:true});
  reader.postMessage({id,bx,bz,origin});
});

export class ImagerySource {
  constructor() {
    this.blocks=new Keep('photographs',{bytes:42e6});
    this.far=new Keep('mosaic blocks',{bytes:7e6});
    this.pending=new Map();
  }

  /**
   * One aligned 512 m block: {bounds,size,rgb (RGBA bytes),cir (RGBA bytes: nir,red,green)}, or null where this visit has neither
   * photograph nor mosaic. What a block shows is
   * settled once for all workers (imagery-store.js): two tiles never read two photographs of one place.
   */
  async block(bx,bz,origin,signal,{size=1024}={}) {
    const key=`${bx},${bz}`;
    if (this.blocks.has(key)) return this.blocks.get(key);
    if (reader && size===1024) return sharedRead(this.pending,key,signal,async shared=>{
      const t0=performance.now(),result=await fromReader(bx,bz,origin,shared);
      if (!result) return null;
      result.took={...result.took,asked:Math.round(performance.now()-t0)};
      this.blocks.set(key,result);
      return result;
    });
    return sharedRead(this.pending,key,signal,async shared=>{
      const bounds=[bx*BLOCK-BLOCK_PAD,bz*BLOCK-BLOCK_PAD,(bx+1)*BLOCK+BLOCK_PAD,(bz+1)*BLOCK+BLOCK_PAD],t0=performance.now();
      const name=`${origin.centerLat.toFixed(6)},${origin.centerLon.toFixed(6)},${key}`;
      // Fetched ahead (a scout or a neighbour): read at once. Otherwise asked for under the lock, so that one asks.
      // Photographs are evidence a tile can do without: once their own tries are spent (both services, net-worker retries),
      // the block is settled on the mosaic for the visit (imagery-store.js), the same for every tile, and nothing waits.
      let [rgb,cir]=await Promise.all([heldPhoto(`${name},rgb,${size}`),heldPhoto(`${name},cir,512`)]);
      if (!rgb || !cir) [rgb,cir]=await locked(`naip:${name}`,shared,()=>Promise.all([
        agreedPhoto(`${name},rgb,${size}`,()=>request(bounds,origin,size,'',shared),shared,()=>true),
        agreedPhoto(`${name},cir,512`,()=>request(bounds,origin,512,'3,0,1',shared),shared,()=>true)]));
      shared.throwIfAborted();
      const t1=performance.now();
      let [colour,infrared]=await Promise.all([rgb?pixels(rgb,size):null,cir?pixels(cir,size):null]);
      decoded('photo',key,performance.now()-t1);
      if (colour) {
        let low=255,high=0;
        for (let i=0;i<colour.length;i+=388) {low=Math.min(low,colour[i]);high=Math.max(high,colour[i]);}
        if (high-low<20) colour=null;
      }
      const source=colour?infrared?'naip':'naip without infrared':'basemap';
      if (!colour) {
        // Without either, the block is nothing for the whole visit (null): the tile is made on the defaults.
        colour=await agreedMosaic(`${name},mosaic,${size}`,()=>basemap(bounds,origin,size,16,shared),shared);
        if (!colour) return null;
        infrared=null;
      }
      infrared??=pseudoInfrared(colour);
      const result={key,bounds,size,rgb:colour,cir:infrared,source,from:[rgb?.from,cir?.from].join('+'),degraded:!rgb || !cir,took:{got:Math.round(t1-t0),decoded:Math.round(performance.now()-t1)}};
      this.blocks.set(key,result);
      return result;
    });
  }

  /** Degrees a block's photographs are asked for by. */
  geoOf(bx,bz,origin) {return geoBounds([bx*BLOCK-BLOCK_PAD,bz*BLOCK-BLOCK_PAD,(bx+1)*BLOCK+BLOCK_PAD,(bz+1)*BLOCK+BLOCK_PAD],origin);}

  /** Fetches a block's photographs into the shared store, and reads nothing: they will be there when a tile asks. */
  async prepare(bx,bz,origin,signal,size=1024) {
    const bounds=[bx*BLOCK-BLOCK_PAD,bz*BLOCK-BLOCK_PAD,(bx+1)*BLOCK+BLOCK_PAD,(bz+1)*BLOCK+BLOCK_PAD],name=`${origin.centerLat.toFixed(6)},${origin.centerLon.toFixed(6)},${bx},${bz}`;
    await locked(`naip:${name}`,signal,()=>Promise.all([
      agreedPhoto(`${name},rgb,${size}`,()=>request(bounds,origin,size,'',signal),signal,e=>e.late),
      agreedPhoto(`${name},cir,512`,()=>request(bounds,origin,512,'3,0,1',signal),signal,e=>e.late)]));
  }

  /** One aligned 1024 m block of the cached national mosaic at 4 m a pixel: {key,bounds,size,rgb}, or null where this visit goes without it. */
  async coarse(bx,bz,origin,signal) {
    const key=`${bx},${bz}`;
    if (this.far.has(key)) return this.far.get(key);
    return sharedRead(this.pending,`coarse ${key}`,signal,async shared=>{
      const bounds=[bx*COARSE,bz*COARSE,(bx+1)*COARSE,(bz+1)*COARSE],size=COARSE/COARSE_STEP;
      const rgb=await agreedMosaic(`${origin.centerLat.toFixed(6)},${origin.centerLon.toFixed(6)},coarse,${key}`,()=>basemap(bounds,origin,size,15,shared),shared);
      if (!rgb) return null;
      const result={key,bounds,size,rgb};
      this.far.set(key,result);
      return result;
    });
  }
}
export const COARSE=1024,COARSE_STEP=4;

// Without infrared, greenness stands in for it: coarser, but the same meaning.
export function pseudoInfrared(rgb) {
  const out=new Uint8ClampedArray(rgb.length);
  for (let i=0;i<rgb.length;i+=4) {
    const r=rgb[i],g=rgb[i+1],b=rgb[i+2],green=(2*g-r-b)/(r+g+b+1);
    const ndvi=Math.max(-.2,Math.min(.5,green*2.1+.02));
    out[i]=Math.min(255,r*(1+ndvi)/(1-ndvi));out[i+1]=r;out[i+2]=g;out[i+3]=255;
  }
  return out;
}

/** Bilinear sampler over the loaded blocks. color(x,z) -> [r,g,b] 0..255 sRGB or null; ndvi(x,z) -> -1..1 or null. */
export function imagerySampler(blocks) {
  const usable=blocks.filter(Boolean);
  if (!usable.length) return null;
  const byKey=new Map(usable.map(b=>[b.key,b]));
  // Reads come in runs: the block of the last one nearly always holds the next.
  let bx=NaN,bz=NaN,block=null,west=0,north=0,ku=0,kv=0,size=0;
  const find=(x,z)=>{
    const cx=Math.floor(x/BLOCK),cz=Math.floor(z/BLOCK);
    if (cx===bx && cz===bz) return;
    bx=cx;bz=cz;
    block=byKey.get(`${cx},${cz}`) ?? null;
    if (!block) return;
    const [w,n,e,s]=block.bounds;
    size=block.size;west=w;north=n;ku=size/(e-w);kv=size/(s-n);
  };
  const at=(band,x,z,out)=>{
    find(x,z);
    const data=block && block[band];
    if (!data) return null;
    const u=(x-west)*ku-.5,v=(z-north)*kv-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=(j*size+i)*4,q=o+size*4,c=1-a,d=1-b;
    out[0]=(data[o]*c+data[o+4]*a)*d+(data[q]*c+data[q+4]*a)*b;
    out[1]=(data[o+1]*c+data[o+5]*a)*d+(data[q+1]*c+data[q+5]*a)*b;
    out[2]=(data[o+2]*c+data[o+6]*a)*d+(data[q+2]*c+data[q+6]*a)*b;
    return out;
  };
  const scratch=[0,0,0];
  return {
    blocks:byKey,
    color:(x,z,out=[0,0,0])=>at('rgb',x,z,out),
    // The CIR composite stores near infrared in red and visible red in green.
    ndvi:(x,z)=>{const c=at('cir',x,z,scratch);return c && (c[0]-c[1])/(c[0]+c[1]+1);},
    nir:(x,z)=>at('cir',x,z,scratch)?.[0] ?? null,
    blockAt:(bx,bz)=>byKey.get(`${bx},${bz}`) ?? null,
  };
}
