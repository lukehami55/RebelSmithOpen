// Aerial imagery as evidence (it is never drawn). Nearby: USDA NAIP at full
// resolution with near infrared, from The National Map. Far away, or when NAIP
// does not answer: the cached USGS basemap.
import {geoBounds} from './geography.js';
import {sharedRead,abortableDelay} from './requests.js';

// Two services carry the same photographs. One can hang while the other answers, so each worker
// remembers which is down and goes straight past it for a while.
const SERVERS=['USGSNAIPImagery','USGSNAIPPlus'].map(name=>({url:`https://imagery.nationalmap.gov/arcgis/rest/services/${name}/ImageServer/exportImage`,strikes:0,until:0}));
const REST=120000;
const usable=now=>SERVERS.filter(s=>s.until<=now);
function struck(server) {
  if (++server.strikes>=2) {server.until=Date.now()+REST;server.strikes=1;}
}
const TILES='https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile';
export const BLOCK=512, BLOCK_PAD=16;

// The export service slows sharply under parallel load, so requests wait their turn.
const LIMIT=5;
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

async function request(bounds,origin,size,bands,signal) {
  const bbox=geoBounds(bounds,origin);
  const query=new URLSearchParams({bbox:bbox.join(','),bboxSR:'4326',imageSR:'4326',size:`${size},${size}`,
    format:'jpg',adjustAspectRatio:'false',interpolation:'RSP_BilinearInterpolation',f:'image',compressionQuality:'82'});
  if (bands) query.set('bandIds',bands);
  let last=new Error('No NAIP service is answering');
  for (let attempt=0;attempt<3;attempt++) {
    const server=usable(Date.now())[0];
    if (!server) break;
    try {
      return await turn(signal,bounds,async()=>{
        // The wait for a turn may have outlived the server.
        if (server.until>Date.now()) throw new Error('NAIP service went down');
        const limit=AbortSignal.timeout(11000+attempt*5000);
        try {
          const response=await fetch(`${server.url}?${query}`,{signal:AbortSignal.any([signal,limit])});
          if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error(`NAIP HTTP ${response.status}`);
          const blob=await response.blob();
          server.strikes=0;
          return blob;
        } catch (error) {
          if (!signal.aborted) struck(server);
          throw error;
        }
      });
    } catch (error) {
      signal.throwIfAborted();
      last=error;
      await abortableDelay(250*(attempt+1),signal);
    }
  }
  throw last;
}

async function pixels(blob,size) {
  const bitmap=await createImageBitmap(blob);
  const canvas=new OffscreenCanvas(size,size),ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(bitmap,0,0,size,size);
  bitmap.close();
  return ctx.getImageData(0,0,size,size).data;
}

const tileCache=new Map(),tilePending=new Map();
async function mapTile(z,x,y,signal) {
  const key=`${z}/${y}/${x}`;
  if (tileCache.has(key)) return tileCache.get(key);
  return sharedRead(tilePending,key,signal,async shared=>{
    const response=await fetch(`${TILES}/${key}`,{signal:AbortSignal.any([shared,AbortSignal.timeout(12000)])});
    if (!response.ok) throw new Error(`Basemap HTTP ${response.status}`);
    const bitmap=await createImageBitmap(await response.blob());
    if (tileCache.size>=120) tileCache.delete(tileCache.keys().next().value);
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
  for (let y=Math.floor(y0);y<=Math.floor(y1);y++) for (let x=Math.floor(x0);x<=Math.floor(x1);x++) jobs.push(mapTile(zoom,((x%n)+n)%n,y,signal).then(bitmap=>{
    const sx=size/(x1-x0),sy=size/(y1-y0);
    ctx.drawImage(bitmap,(x-x0)*sx,(y-y0)*sy,sx+.6,sy+.6);
    return true;
  },()=>{signal.throwIfAborted();return false;}));
  if (!(await Promise.all(jobs)).some(Boolean)) throw new Error('No basemap imagery');
  return ctx.getImageData(0,0,size,size).data;
}

export class ImagerySource {
  constructor() {this.blocks=new Map();this.pending=new Map();}

  /** One aligned 512 m block: {bounds,size,rgb (RGBA bytes),cir (RGBA bytes: nir,red,green)} */
  async block(bx,bz,origin,signal,size=1024) {
    const key=`${bx},${bz}`;
    if (this.blocks.has(key)) return this.blocks.get(key);
    return sharedRead(this.pending,key,signal,async shared=>{
      const bounds=[bx*BLOCK-BLOCK_PAD,bz*BLOCK-BLOCK_PAD,(bx+1)*BLOCK+BLOCK_PAD,(bz+1)*BLOCK+BLOCK_PAD];
      const [rgb,cir]=await Promise.allSettled([request(bounds,origin,size,'',shared),request(bounds,origin,512,'3,0,1',shared)]);
      shared.throwIfAborted();
      let colour=rgb.status==='fulfilled'?await pixels(rgb.value,size):null,infrared=cir.status==='fulfilled'?await pixels(cir.value,size):null;
      if (colour) {
        let low=255,high=0;
        for (let i=0;i<colour.length;i+=388) {low=Math.min(low,colour[i]);high=Math.max(high,colour[i]);}
        if (high-low<20) colour=null;
      }
      if (!colour) {
        colour=await basemap(bounds,origin,size,16,shared);
        infrared=null;
      }
      infrared??=pseudoInfrared(colour);
      const result={key,bounds,size,rgb:colour,cir:infrared};
      if (this.blocks.size>=30) this.blocks.delete(this.blocks.keys().next().value);
      this.blocks.set(key,result);
      return result;
    });
  }
}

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
    color:(x,z,out=[0,0,0])=>at('rgb',x,z,out),
    // The CIR composite stores near infrared in red and visible red in green.
    ndvi:(x,z)=>{const c=at('cir',x,z,scratch);return c && (c[0]-c[1])/(c[0]+c[1]+1);},
    nir:(x,z)=>at('cir',x,z,scratch)?.[0] ?? null,
  };
}
