// Bench worker: one tile of map, elevation and imagery, then LiDAR for it and, if asked, its east neighbour.
import {TileSource} from '../src/data/tile-source.js';
import {LidarSource} from '../src/data/lidar/index.js';

/** The shift in metres that best lays the crown discs over greenness in the picture: [dx, dz, correlation, unshifted]. */
function bestShift(canopies,{bounds:[w,n,e,s],imagery}) {
  const size=256,mask=new Uint8Array(size*size),green=new Float32Array(size*size);
  for (const c of canopies) for (let j=Math.floor(c.z-n-c.radius);j<=c.z-n+c.radius;j++) for (let i=Math.floor(c.x-w-c.radius);i<=c.x-w+c.radius;i++) {
    if (i>=0 && j>=0 && i<size && j<size && (i+.5+w-c.x)**2+(j+.5+n-c.z)**2<c.radius**2) mask[j*size+i]=1;
  }
  for (let j=0;j<size;j++) for (let i=0;i<size;i++) green[j*size+i]=imagery.ndvi(w+i+.5,n+j+.5) ?? NaN;
  const score=(a,b)=>{
    let count=0,x=0,y=0,xx=0,yy=0,xy=0;
    for (let j=10;j<size-10;j++) for (let i=10;i<size-10;i++) {
      const p=mask[j*size+i],q=green[(j+b)*size+i+a];
      if (!Number.isFinite(q)) continue;
      count++;x+=p;y+=q;xx+=p*p;yy+=q*q;xy+=p*q;
    }
    return (count*xy-x*y)/Math.sqrt((count*xx-x*x)*(count*yy-y*y));
  };
  let best=[0,0,-1];
  for (let b=-6;b<=6;b++) for (let a=-6;a<=6;a++) {
    const r=score(a,b);
    if (r>best[2]) best=[a,b,r];
  }
  return [...best,score(0,0)].map(v=>+v.toFixed(3));
}

self.onmessage=async ({data:{origin,assetBase,neighbour,tx,tz}})=>{
  const source=new TileSource(),signal=new AbortController().signal;
  const lidar=new LidarSource({assetBase});
  const read=async (x,z)=>{
    let tile,error;
    try {tile=await source.load(x,z,origin,signal);} catch (problem) {error=String(problem.stack ?? problem);}
    if (!tile) return {error};
    const began=performance.now();
    let result=null;
    try {
      result=await lidar.load(tile.bounds,origin,{signal,buildings:tile.vectors.nearBuildings,groundHeight:tile.rawHeight,debug:true});
    } catch (problem) {error=String(problem.stack ?? problem);}
    const ms=performance.now()-began,block=tile.imageryBlock;
    // Where one canopy's crown sits on the NAIP picture: mean greenness inside crowns against the rest of the tile.
    let inside=0,insideCount=0,outside=0,outsideCount=0;
    if (result && tile.imagery) for (let z=tile.bounds[1]+1;z<tile.bounds[3];z+=2) for (let x=tile.bounds[0]+1;x<tile.bounds[2];x+=2) {
      const v=tile.imagery.ndvi(x,z);
      if (v==null) continue;
      if (result.canopies.some(c=>(c.x-x)**2+(c.z-z)**2<(c.radius*.8)**2)) {inside+=v;insideCount++;} else {outside+=v;outsideCount++;}
    }
    const shift=result && tile.imagery?bestShift(result.canopies,tile):null;
    return {error,result,ms,shift,bounds:tile.bounds,image:block && {bounds:block.bounds,blob:block.blob},
      buildings:tile.vectors.nearBuildings.map(({id,outer,box})=>({id,outer,box})),
      ndvi:insideCount?[inside/insideCount,outsideCount?outside/outsideCount:null]:null};
  };
  const main=await read(tx ?? 0,tz ?? 0);
  self.postMessage({main,neighbour:neighbour?await read((tx ?? 0)+1,tz ?? 0):null});
};
