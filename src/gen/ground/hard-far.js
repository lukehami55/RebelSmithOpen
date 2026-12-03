// Paved ground of distant country nobody mapped, read from the coarse mosaic as the near tiles read theirs, so that an
// apron or a yard is there before its tile is. Returns triangles in pavement tones for the distant strips.
import {createGrid,distanceTo,fillPolygon} from './raster.js';
import {contour} from './contour.js';
import * as clip from './clip.js';
import {meshRegion} from './mesh.js';
import {readHard} from './hard-read.js';
import {paveScore,makeScores} from './hard-model.js';
import {mappedPavement} from './airfield.js';

const STEP=4,PAD=48,SURE=.66,LEAST=1100,TONE=[null,[.31,.305,.29],[.22,.205,.18]];

/** tile: {imagery (mosaic), groundTone, vectors, region, evidence}; taken(x,z): streets, lots, water. shade(x,z) -> asphalt rgb. */
export function farHard(tile,bounds,{taken,shade}) {
  const area=bounds.map((v,i)=>i<2?v-PAD:v+PAD),grid=createGrid(area,STEP,Uint8Array),pave=createGrid(area,STEP,Uint8Array),{cols,rows,bounds:[w,n]}=grid,size=cols*rows;
  for (const b of tile.vectors.nearBuildings) {fillPolygon(grid,[b.outer],1);fillPolygon(pave,[b.outer],1);}
  for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {const t=taken(w+(c+.5)*STEP,n+(r+.5)*STEP);if (t) {grid.data[r*cols+c]=1;if (t===2) pave.data[r*cols+c]=1;}}
  const known=mappedPavement({...tile,padded:area}),mapped=clip.union(known.asphalt,known.concrete,known.gravel);
  if (mapped.length) fillPolygon(pave,mapped.map(clip.fromRing),1);
  if (!pave.data.includes(1)) return null;
  const read=readHard(tile,grid,distanceTo(pave,v=>v===1).data,{near:1,wide:2}),mask=new Uint8Array(size),make=new Uint8Array(size),f=new Float32Array(32);
  const never=createGrid(area,STEP,Uint8Array);
  for (const list of [tile.vectors.sand,tile.vectors.wetland,tile.vectors.golf,tile.vectors.pitches]) for (const p of list ?? []) if (p.outer) fillPolygon(never,[p.outer,...(p.holes ?? [])],1);
  for (let i=0;i<size;i++) {
    if (grid.data[i] || never.data[i] || !read.known(i) || read.veg(i)>.62) continue;
    read.at(i,f);
    if (paveScore(f)<SURE) continue;
    mask[i]=1;
    const m=makeScores(f);
    make[i]=1+m.indexOf(Math.max(...m));
  }
  // Broad pieces only: what a lawn's edge or a roof's shadow leaves is let go.
  const inside=distanceTo({...grid,data:Uint8Array.from(mask,(v,i)=>v || pave.data[i]?1:0)},v=>v===0).data,core=Uint8Array.from(inside,v=>v>6?1:0),near=distanceTo({...grid,data:core},v=>v===1).data;
  const kept=Uint8Array.from(mask,(v,i)=>v && near[i]<8?1:0);
  let region=clip.dropSmall(clip.union(contour(kept,cols,rows,w,n,STEP)),LEAST);
  region=clip.intersect(clip.union(region,mapped),clip.rectRegion(bounds));
  if (!region.length) return null;
  const mesh=meshRegion(region,bounds,16),rgb=[];
  for (let k=0;k<mesh.p.length;k+=2) {
    const i=Math.max(0,Math.min(rows-1,Math.floor((mesh.p[k+1]-n)/STEP)))*cols+Math.max(0,Math.min(cols-1,Math.floor((mesh.p[k]-w)/STEP))),m=make[i];
    rgb.push(m===2?TONE[1]:m>2?TONE[2]:shade(mesh.p[k],mesh.p[k+1]));
  }
  return {points:mesh.p,index:mesh.i,rgb};
}
