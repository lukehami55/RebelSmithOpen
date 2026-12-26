// Paved ground of distant country nobody mapped, read from the coarse mosaic as the near tiles read theirs, so that an
// apron or a yard is there before its tile is. Returns triangles in pavement tones for the distant strips.
import {createGrid,distanceTo,fillPolygon} from './raster.js';
import {contour} from './contour.js';
import * as clip from './clip.js';
import {meshRegion} from './mesh.js';
import {boxSum,readHard} from './hard-read.js';
import {MAKES,paveScore,makeScores} from './hard-model.js';
import {mappedPavement} from './airfield.js';
import {hillsides} from './hillside.js';

// REACH: cells round about whose ground decides the make of one, as far as the near tiles look (hard.js).
const REACH=5,STEP=4,PAD=48,SURE=.66,LEAST=1100,TONE=[null,[.31,.305,.29],[.22,.205,.18]];

/** tile: {imagery (mosaic), rawHeight, groundTone, vectors, region, evidence}; taken(x,z): streets, lots, water. shade(x,z) -> asphalt rgb. */
export function farHard(tile,bounds,{taken,shade}) {
  const area=bounds.map((v,i)=>i<2?v-PAD:v+PAD),grid=createGrid(area,STEP,Uint8Array),pave=createGrid(area,STEP,Uint8Array),{cols,rows,bounds:[w,n]}=grid,size=cols*rows;
  for (const b of tile.vectors.nearBuildings) {fillPolygon(grid,[b.outer],1);fillPolygon(pave,[b.outer],1);}
  for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {const t=taken(w+(c+.5)*STEP,n+(r+.5)*STEP);if (t) {grid.data[r*cols+c]=1;if (t===2) pave.data[r*cols+c]=1;}}
  const known=mappedPavement({...tile,padded:area}),mapped=clip.union(known.asphalt,known.concrete,known.gravel);
  if (mapped.length) fillPolygon(pave,mapped.map(clip.fromRing),1);
  if (!pave.data.includes(1)) return null;
  const read=readHard(tile,grid,distanceTo(pave,v=>v===1).data,{near:1,wide:2}),mask=new Uint8Array(size),makes=MAKES.map(()=>new Float32Array(size)),f=new Float32Array(32);
  const never=createGrid(area,STEP,Uint8Array);
  for (const list of [tile.vectors.sand,tile.vectors.wetland,tile.vectors.golf,tile.vectors.pitches]) for (const p of list ?? []) if (p.outer) fillPolygon(never,[p.outer,...(p.holes ?? [])],1);
  const hill=hillsides(tile.rawHeight,area);
  if (hill) for (let i=0;i<size;i++) if (hill(w+(i%cols+.5)*STEP,n+((i/cols|0)+.5)*STEP)) never.data[i]=1;
  for (let i=0;i<size;i++) {
    if (grid.data[i] || never.data[i] || !read.known(i) || read.veg(i)>.62) continue;
    read.at(i,f);
    if (paveScore(f)<SURE) continue;
    mask[i]=1;
    const m=makeScores(f);
    for (let k=0;k<m.length;k++) makes[k][i]=m[k];
  }
  // Broad pieces only: what a lawn's edge or a roof's shadow leaves is let go.
  const inside=distanceTo({...grid,data:Uint8Array.from(mask,(v,i)=>v || pave.data[i]?1:0)},v=>v===0).data,core=Uint8Array.from(inside,v=>v>6?1:0),near=distanceTo({...grid,data:core},v=>v===1).data;
  const kept=Uint8Array.from(mask,(v,i)=>v && near[i]<8?1:0);
  let region=clip.dropSmall(clip.union(contour(kept,cols,rows,w,n,STEP)),LEAST);
  region=clip.intersect(clip.union(region,mapped),clip.rectRegion(bounds));
  if (!region.length) return null;
  const mesh=meshRegion(region,bounds,16),rgb=[],finish=finishOf(kept,makes,{cols,rows,at:i=>shade(w+(i%cols+.5)*STEP,n+((i/cols|0)+.5)*STEP)});
  for (let k=0;k<mesh.p.length;k+=2) rgb.push(finish(Math.floor((mesh.p[k]-w)/STEP),Math.floor((mesh.p[k+1]-n)/STEP)) ?? shade(mesh.p[k],mesh.p[k+1]));
  return {points:mesh.p,index:mesh.i,rgb};
}

/**
 * What a yard is finished in, (column, row) -> rgb or null away from any: one make for the ground round about, and one step of the asphalt
 * scale for the whole of a piece. The picture says what a yard is made of; its own light and dark, a roof's glare or a truck, is not drawn.
 */
export function finishOf(kept,makes,{cols,rows,at}) {
  const size=cols*rows,total=makes.map(m=>boxSum(m.map((v,i)=>kept[i]?v:0),cols,rows,REACH)),piece=new Int32Array(size),tones=[null],line=[];
  for (let i=0;i<size;i++) {
    if (!kept[i] || piece[i]) continue;
    const id=tones.length,seen=[];
    for (piece[i]=id,line.push(i);line.length;) {
      const o=line.pop(),c=o%cols;
      seen.push(o);
      for (const q of [c>0?o-1:-1,c<cols-1?o+1:-1,o-cols,o+cols]) if (q>=0 && q<size && kept[q] && !piece[q]) {piece[q]=id;line.push(q);}
    }
    // The middle of a few dozen looks spread over the piece.
    const every=Math.max(1,Math.floor(seen.length/48)),looks=[];
    for (let k=0;k<seen.length;k+=every) looks.push(at(seen[k]));
    tones.push(looks.sort((a,b)=>a[0]-b[0])[looks.length>>1]);
  }
  return (c,r)=>{
    // An outline's corner lies in the cell beside the yard as often as in it.
    let o=-1,least=Infinity;
    for (let j=Math.max(0,r-2);j<=Math.min(rows-1,r+2);j++) for (let i=Math.max(0,c-2);i<=Math.min(cols-1,c+2);i++) {
      const d=(i-c)**2+(j-r)**2;
      if (d<least && kept[j*cols+i]) {least=d;o=j*cols+i;}
    }
    if (o<0) return null;
    let best=0;
    for (let k=1;k<total.length;k++) if (total[k][o]>total[best][o]) best=k;
    return best?TONE[best>1?2:1]:tones[piece[o]];
  };
}
