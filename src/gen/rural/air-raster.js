import {BLOCK} from '../../data/imagery.js';
import {sampleLight} from './layout.js';

// Surveying a stand can cross into the next native photo block. Precompute the
// source columns and rows once so the coarse scan and all the template reads
// address the same one-metre raster without repeated sampler interpolation.
const rasters=new WeakMap();
export function airRaster(tile) {
  const old=rasters.get(tile);
  if(old?.photo===tile.imagery && old.bounds===tile.bounds)return old.sample;
  const [w,n,e,s]=tile.bounds,x0=Math.floor(w)-80,z0=Math.floor(n)-80;
  const cols=2**Math.ceil(Math.log2(Math.ceil(e)-x0+80)),rows=Math.ceil(s)-z0+80;
  const light=sampleLight(tile.imagery),pixels=new Uint8Array(cols*rows),bands=[];
  const byKey=new Map((tile.imageBlocks??[tile.imageryBlock]).filter(b=>b?.rgb).map(b=>[b.key,b]));
  for(let j=0;j<rows;j++){
    const z=j+z0,bz=Math.floor(z/BLOCK),segments=[];
    for(let i=0;i<cols;){
      const x=x0+i,bx=Math.floor(x/BLOCK),end=Math.min(cols,(bx+1)*BLOCK-x0),b=byKey.get(bx+','+bz);
      if(b){
        const scale=b.size/(b.bounds[2]-b.bounds[0]),base=Math.floor((z-b.bounds[1])*scale)*b.size;
        segments.push({left:i,right:end,bytes:b.rgb,base,scale,origin:b.bounds[0]});
      }else segments.push({left:i,right:end});
      i=end;
    }
    bands.push(segments);
  }
  const value=(q,i,j)=>{
    if(!q.bytes)return light(x0+i,z0+j)||1;
    const k=4*(q.base+Math.floor((x0+i-q.origin)*q.scale)),b=q.bytes;
    return Math.max(1,(69*b[k]+148*b[k+1]+39*b[k+2])>>8);
  };
  const sample=(x,z)=>{
    const i=x-x0,j=z-z0;if(i<0||j<0||i>=cols||j>=rows)return light(x,z);
    const k=j*cols+i;
    if(pixels[k])return pixels[k];
    for(const q of bands[j])if(i<q.right)return pixels[k]=value(q,i,j);
  };
  Object.assign(sample,{cols,x0,z0,pixels});
  sample.fill=box=>{
    const left=Math.max(0,Math.floor(box[0])-x0),right=Math.min(cols,Math.ceil(box[2])-x0+1);
    const top=Math.max(0,Math.floor(box[1])-z0),bottom=Math.min(rows,Math.ceil(box[3])-z0+1);
    for(let j=top;j<bottom;j++)for(const q of bands[j]){
      const stop=Math.min(right,q.right),row=j*cols;
      for(let i=Math.max(left,q.left);i<stop;i++)if(!pixels[row+i])pixels[row+i]=value(q,i,j);
    }
  };
  const shift=Math.log2(cols),blockCols=cols/16,filled=new Uint8Array(blockCols*Math.ceil(rows/16));
  sample.atIndex=k=>pixels[k] || sample(x0+(k&(cols-1)),z0+(k>>shift));
  sample.cover=(x,z,r)=>{
    const l=Math.max(0,(x-r-x0)>>4),h=Math.min(blockCols-1,(x+r-x0)>>4);
    const top=Math.max(0,(z-r-z0)>>4),bottom=Math.min(Math.ceil(rows/16)-1,(z+r-z0)>>4);
    for(let j=top;j<=bottom;j++)for(let i=l;i<=h;i++){
      const k=j*blockCols+i;if(filled[k])continue;filled[k]=1;
      const a=x0+i*16,b=z0+j*16;sample.fill([a,b,a+15,b+15]);
    }
  };
  rasters.set(tile,{photo:tile.imagery,bounds:tile.bounds,sample});return sample;
}

