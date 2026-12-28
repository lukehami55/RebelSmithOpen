import {compute} from './evidence-work.js';
// The 1 m survey itself, where a town stands on steps. The ground's lattice is two metres wide, and a garden wall and a mown bank look the
// same in it; at one metre they part. Read only for tiles with such a step beside a street or a house, while the photographs are on the way.
import {canonicalBoxes,geoBounds,toGeo,wrapLongitude} from './geography.js';
import {projectionOf,readsFor} from './elevation.js';
import {abortableDelay} from './requests.js';
import {hurried} from './hurry.js';
import {BEAT,inTime} from './late.js';

export const FINE_REACH=34,STEEP=.27;
const COARSE=16;

/** Is there a step beside a street or a house in the box? Any single node says yes, so two tiles that share a step both read it. */
export function steps({bounds:[w,n],side,step,heights:y},vectors,[bw,bn,be,bs]) {
  const near=new Uint8Array(side*side),mark=(x0,z0,x1,z1)=>{
    for (let j=Math.max(1,Math.ceil((Math.max(z0,bn)-n)/step));j<=Math.min(side-2,Math.floor((Math.min(z1,bs)-n)/step));j++) for (let i=Math.max(1,Math.ceil((Math.max(x0,bw)-w)/step));i<=Math.min(side-2,Math.floor((Math.min(x1,be)-w)/step));i++) near[j*side+i]=1;
  };
  for (const {box,minHeight} of vectors.nearBuildings ?? []) if (box && !(minHeight>2)) mark(box[0]-14,box[1]-14,box[2]+14,box[3]+14);
  for (let j=1;j<side-1;j++) for (let i=1;i<side-1;i++) {
    const k=j*side+i;
    if (near[k] && Math.hypot(y[k+1]-y[k-1],y[k+side]-y[k-side])>STEEP*2*step) return true;
  }
  return false;
}

/** {bounds, side, step:1, heights (NaN where the survey has none)} over a box, or null where no 1 m survey made the ground there. Throws where it does not answer. */
export async function readFine(survey,source,bounds,origin,signal) {
  if (!survey?.filesOf || !/1 m/.test(source)) return null;
  const haste=hurried(signal,bounds,{patience:7000,before:13}),until=haste.signal,context={signal:until,count(){}},side=bounds[2]-bounds[0]+1,geo=geoBounds(bounds,origin);
  readsFor(until,geo);
  try {
    for (let attempt=0;;attempt++) try {
      const urls=await survey.filesOf(source,canonicalBoxes(geo),context);
      if (!urls.length) return null;
      const heights=new Float32Array(side*side).fill(NaN),part=async url=>fill((await survey.image(url,until)).reference,bounds,side,heights,origin,until);
      // The seamless survey's files lie side by side: all at once. Those as flown lie over one another: the newest that holds the ground is enough.
      if (/seamless/.test(source)) await Promise.all(urls.map(part));
      else {
        for (const url of urls.slice(0,3)) survey.image(url,until).catch(()=>{});
        for (const url of urls) if (await part(url) && !heights.includes(NaN)) break;
      }
      return {bounds,side,step:1,heights};
    } catch (error) {
      until.throwIfAborted();
      if (attempt>1) throw error;
      await abortableDelay(450*(attempt+1),until);
    }
  } finally {haste.done();}
}

// How long a tile that has all else waits for the survey, ms: where someone is about to be the ground stands first and gets its walls when it is made again; far off it can wait,
// though not for long (many do on a hill); one that stands already is made again for little else. now(): someone waits for the first tiles, so nobody waits for this.
const NEAR=2500,FAR=15000,AGAIN=60000;
export const fineIn=(job,signal,{near=()=>true,again=false,now=()=>false}={})=>!again && now()?Promise.race([job,silence()]):inTime(job,signal,{name:'1 m survey',enough(beats,came,ms) {
  // (On a busy worker a beat may last seconds; three of them are asked for, so that an answer that lies waiting is heard.)
  const most=again?AGAIN:near()?NEAR:FAR;
  return !came && ((beats+1)*BEAT>=most || beats>1 && ms>=most);
}});

const silence=()=>new Promise((_,no)=>setTimeout(no,0,new Error('1 m survey: no answer')));

async function fill(image,[w,n],side,heights,origin,signal) {
  const [originX,originY]=image.getOrigin(),[dx,dy]=image.getResolution(),keys=image.getGeoKeys(),half=keys?.GTRasterTypeGeoKey===2?0:.5,cols=image.getWidth(),rows=image.getHeight();
  // Over a tile the file's metres are a straight map of ours to a centimetre between places sixteen metres apart.
  const N=Math.ceil((side-1)/COARSE)+1,grid=await compute(signal,()=>{
    const projection=projectionOf(keys),out=new Float64Array(N*N*2);
    for (let j=0;j<N;j++) for (let i=0;i<N;i++) {
      const [lat,lon]=toGeo(w+i*COARSE,n+j*COARSE,origin),p=[wrapLongitude(lon),lat],[x,y]=projection?projection.forward(p):p;
      out[(j*N+i)*2]=(x-originX)/dx-half;out[(j*N+i)*2+1]=(y-originY)/dy-half;
    }
    return out;
  });
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for (let i=0;i<grid.length;i+=2) {x0=Math.min(x0,grid[i]);x1=Math.max(x1,grid[i]);y0=Math.min(y0,grid[i+1]);y1=Math.max(y1,grid[i+1]);}
  const window=[Math.max(0,Math.floor(x0)),Math.max(0,Math.floor(y0)),Math.min(cols,Math.floor(x1)+2),Math.min(rows,Math.floor(y1)+2)];
  if (window[2]-window[0]<2 || window[3]-window[1]<2) return false;
  const raster=await image.readRasters({window,samples:[0],interleave:true,signal}),none=image.getGDALNoData();
  return compute(signal,()=>{
    const W=window[2]-window[0],H=window[3]-window[1];
    for (let j=0,o=0;j<side;j++) {
      const v=Math.min(N-1.000001,j/COARSE),q=Math.floor(v),f=v-q;
      for (let i=0;i<side;i++,o++) {
        if (heights[o]===heights[o]) continue;
        const u=Math.min(N-1.000001,i/COARSE),p=Math.floor(u),e=u-p,k=(q*N+p)*2,at=c=>(grid[k+c]*(1-e)+grid[k+2+c]*e)*(1-f)+(grid[k+N*2+c]*(1-e)+grid[k+N*2+2+c]*e)*f;
        const x=at(0)-window[0],y=at(1)-window[1],a=Math.floor(x),b=Math.floor(y);
        if (a<0 || b<0 || a>=W-1 || b>=H-1) continue;
        const r=b*W+a,h=[raster[r],raster[r+1],raster[r+W],raster[r+W+1]];
        if (h.some(t=>!(t>-500 && t<9000) || t===none)) continue;
        heights[o]=(h[0]*(1-x+a)+h[1]*(x-a))*(1-y+b)+(h[2]*(1-x+a)+h[3]*(x-a))*(y-b);
      }
    }
    return true;
  });
}
