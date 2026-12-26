import {compute} from './evidence-work.js';
// Worldwide coarse elevation (Mapzen/Tilezen Terrain Tiles on AWS, public).
// Used for distant country and where the national survey does not answer.
import {sharedRead} from './requests.js';
import {netFetch,RANK,tileGeo} from './net.js';
import {Keep} from './keep.js';
import {toGeo} from './geography.js';

const ROOT='https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
const cache=new Keep('far heights',{bytes:11e6}),pending=new Map();

async function tile(z,x,y,signal) {
  const key=`${z}/${x}/${y}`;
  if (cache.has(key)) return cache.get(key);
  return sharedRead(pending,key,signal,async shared=>{
    const response=await netFetch(`${ROOT}/${key}.png`,{signal:shared,limit:12000,geo:tileGeo(z,x,y),rank:z>12?RANK.near:RANK.far,keep:true});
    if (!response.ok) throw new Error(`Terrain tile HTTP ${response.status}`);
    const bitmap=await createImageBitmap(await response.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
    const heights=await compute(shared,()=>{
      const canvas=new OffscreenCanvas(256,256),ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(bitmap,0,0);
      bitmap.close();
      const data=ctx.getImageData(0,0,256,256).data,heights=new Float32Array(65536);
      canvas.width=canvas.height=0;
      for (let i=0;i<65536;i++) heights[i]=data[i*4]*256+data[i*4+1]+data[i*4+2]/256-32768;
      return heights;
    });
    cache.set(key,heights);
    return heights;
  });
}

/** Heights at [lon,lat] pairs; bilinear at zoom z. */
export async function terrariumHeights(coords,z,signal) {
  const n=2**z,count=coords.length/2,u=new Float64Array(count),v=new Float64Array(count),keys=new Map();
  for (let i=0;i<count;i++) {
    const lat=coords[i*2+1]*Math.PI/180;
    u[i]=(coords[i*2]+180)/360*n*256-.5;
    v[i]=(1-Math.log(Math.tan(lat)+1/Math.cos(lat))/Math.PI)/2*n*256-.5;
    for (const a of [0,1]) for (const b of [0,1]) {
      const x=Math.floor((Math.floor(u[i])+a)/256),y=Math.floor((Math.floor(v[i])+b)/256);
      keys.set(`${x},${y}`,[x,y]);
    }
  }
  const loaded=new Map(await Promise.all([...keys].map(async ([k,[x,y]])=>[k,await tile(z,((x%n)+n)%n,y,signal)])));
  return compute(signal,()=>{
    const at=(i,j)=>loaded.get(`${Math.floor(i/256)},${Math.floor(j/256)}`)[(((j%256)+256)%256)*256+((i%256)+256)%256];
    const out=new Float32Array(count);
    for (let k=0;k<count;k++) {
      const i=Math.floor(u[k]),j=Math.floor(v[k]),a=u[k]-i,b=v[k]-j;
      out[k]=(at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;
    }
    return out;
  });
}

/** Heights of a piece of the world to a few metres, there within the second: a function of x,z. For what cannot wait for the survey's. */
export async function coarseHeights([w,n,e,s],origin,signal) {
  const step=16,pad=32,cols=Math.ceil((e-w+2*pad)/step)+1,rows=Math.ceil((s-n+2*pad)/step)+1,coords=new Float64Array(cols*rows*2);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const [lat,lon]=toGeo(w-pad+i*step,n-pad+j*step,origin),k=(j*cols+i)*2;
    coords[k]=lon;coords[k+1]=lat;
  }
  const heights=await terrariumHeights(coords,14,signal);
  return (x,z)=>{
    const u=Math.min(cols-1.0001,Math.max(0,(x-w+pad)/step)),v=Math.min(rows-1.0001,Math.max(0,(z-n+pad)/step)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*cols+i;
    return (heights[o]*(1-a)+heights[o+1]*a)*(1-b)+(heights[o+cols]*(1-a)+heights[o+cols+1]*a)*b;
  };
}
