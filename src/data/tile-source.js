// Everything a generator may read about one tile. See docs/ARCHITECTURE.md.
import {MapSource} from './sources.js';
import {ElevationSource} from './elevation.js';
import {ImagerySource,imagerySampler,BLOCK} from './imagery.js';
import {terrariumHeights} from './terrarium.js';
import {loadVectors} from './vectors.js';
import {readingStretch} from '../gen/roads/network.js';
import {computeWorldOrigin,geoBounds,overlaps,toGeo,wrapLongitude} from './geography.js';
import {regionAt} from '../core/region.js';
import {hashPoint} from '../core/rng.js';

export const TILE=256, HALO=64, DEM_STEP=2;
export const tileBounds=(tx,tz)=>[tx*TILE,tz*TILE,(tx+1)*TILE,(tz+1)*TILE];

/** Bilinear lattice sampler. The lattice is globally aligned, so neighbours agree on shared edges. */
export function latticeSampler({bounds:[w,n],side,step,heights}) {
  return (x,z)=>{
    const u=Math.min(side-1.0001,Math.max(0,(x-w)/step)),v=Math.min(side-1.0001,Math.max(0,(z-n)/step));
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*side+i;
    return (heights[o]*(1-a)+heights[o+1]*a)*(1-b)+(heights[o+side]*(1-a)+heights[o+side+1]*a)*b;
  };
}

export class TileSource {
  constructor({onBytes=()=>{}}={}) {
    this.map=new MapSource(onBytes);
    this.elevation=new ElevationSource(onBytes);
    this.imagery=new ImagerySource();
  }

  async load(tx,tz,origin,signal) {
    const bounds=tileBounds(tx,tz),padded=[bounds[0]-HALO,bounds[1]-HALO,bounds[2]+HALO,bounds[3]+HALO];
    const context={signal,count(){}};
    const side=(TILE+2*HALO)/DEM_STEP+1;
    const blocks=new Map(),want=(bx,bz)=>{
      const key=`${bx},${bz}`;
      if (blocks.has(key)) return;
      const job=this.imagery.block(bx,bz,origin,signal).catch(()=>{signal.throwIfAborted();return null;});
      job.catch(()=>{}); // a cancelled tile may never await it
      blocks.set(key,job);
    };
    for (let bz=Math.floor(padded[1]/BLOCK);bz<=Math.floor((padded[3]-.01)/BLOCK);bz++)
      for (let bx=Math.floor(padded[0]/BLOCK);bx<=Math.floor((padded[2]-.01)/BLOCK);bx++) want(bx,bz);
    const [vectors,terrain]=await Promise.all([
      loadVectors(this.map,bounds,padded,origin,geoBounds(padded,origin),context),
      this.elevation.load(padded,origin,context,side),
    ]);
    // Streets are read at their middle, which can lie in the next block.
    for (const road of vectors.roads) if (overlaps(road.box,padded) && road.cls!=='service') for (const [x,z] of readingStretch(road.points)) want(Math.floor(x/BLOCK),Math.floor(z/BLOCK));
    const images=await Promise.all(blocks.values());
    if (terrain.missing===terrain.heights.length) await coarseTerrain(terrain,padded,side,origin,signal);
    const dem={bounds:padded,side,step:DEM_STEP,heights:terrain.heights,source:terrain.elevation,errors:terrain.errors,missing:terrain.missing};
    const [lat,lon]=toGeo((bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2,origin);
    return {key:`${tx},${tz}`,tx,tz,bounds,padded,origin,seed:hashPoint(tx*64,tz*64,7),region:regionAt(lat,lon),
      vectors,dem,rawHeight:latticeSampler(dem),imageryBlock:images.find(b=>b?.key===`${Math.floor(tx*TILE/BLOCK)},${Math.floor(tz*TILE/BLOCK)}`) ?? null,
      imagery:imagerySampler(images)};
  }
}

// The survey can be down or absent. A coarse real hill beats a flat guess.
async function coarseTerrain(terrain,[w,n],side,origin,signal) {
  const coords=new Float64Array(side*side*2);
  for (let r=0;r<side;r++) for (let c=0;c<side;c++) {
    const [lat,lon]=toGeo(w+c*DEM_STEP,n+r*DEM_STEP,origin);
    coords[(r*side+c)*2]=wrapLongitude(lon);coords[(r*side+c)*2+1]=lat;
  }
  try {
    terrain.heights.set(await terrariumHeights(coords,14,signal));
    terrain.elevation='coarse worldwide terrain';
    terrain.missing=0;
  } catch {signal.throwIfAborted();}
}

export {computeWorldOrigin};
