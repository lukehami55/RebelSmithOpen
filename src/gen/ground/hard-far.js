// Paved ground of distant country nobody mapped, read from the coarse mosaic as the near tiles read theirs, so that an
// apron or a yard is there before its tile is. Returns triangles in pavement tones for the distant strips.
import {createGrid,distanceTo,fillPolygon} from './raster.js';
import {contour} from './contour.js';
import * as clip from './clip.js';
import {meshRegion} from './mesh.js';
import {boxSum,readHard} from './hard-read.js';
import {MAKES,paveScore,makeScores} from './hard-model.js';
import {mappedPavement} from './airfield.js';
import {crownsBeside,dropShaded} from './hard-shade.js';
import {hillsides} from './hillside.js';
import {believable,beyondVerge} from './hard-shape.js';

// REACH: cells round about whose ground decides the make of one, as far as the near tiles look (hard.js), whose other limits stand here too, in metres.
/** The tiles' yard concrete, stains and cement on the whole (render/ground-materials.js apron). */
export const YARD_CONCRETE=[.278,.26,.222];
const REACH=11,PAD=48,SURE=.62,SOME=.42,NARROW=2.1,GAP=9,SLIVER=5.2,LEAST=500,TONE=[null,YARD_CONCRETE,[.22,.205,.18],[.2,.15,.1]],LAWN=/^(grass|meadow|village_green|garden|grassland)$/;

/** tile: {imagery (photograph or mosaic), rawHeight, groundTone, vectors, region, evidence}; taken(x,z): 1 what is no yard, 2 streets and lots, 3 streets. shade(x,z) -> asphalt rgb. crowns: the patch's trees. Judged and
 *  cleaned by the rules of the near tiles, so that a yard keeps its outline when its tile comes; only their finest scraps are left out. */
export function farHard(tile,bounds,{taken,shade,crowns=null,fine=true}) {
  // The coarse mosaic says nothing finer than four metres.
  const STEP=fine?2:4,AREA=8,area=bounds.map((v,i)=>i<2?v-PAD:v+PAD),grid=createGrid(area,STEP,Uint8Array),pave=createGrid(area,STEP,Uint8Array),street=createGrid(area,STEP,Uint8Array),{cols,rows,bounds:[w,n]}=grid,size=cols*rows;
  for (const b of tile.vectors.nearBuildings) {fillPolygon(grid,[b.outer],1);fillPolygon(pave,[b.outer],1);}
  // The patch's own marks are 4 m wide: asked once for two cells by two.
  for (let r=0,q=fine?2:1;r<rows;r+=q) for (let c=0;c<cols;c+=q) {const o=r*cols+c,t=taken(w+(c+q/2)*STEP,n+(r+q/2)*STEP);if (t) for (const k of fine?[o,o+1,o+cols,o+cols+1]:[o]) {grid.data[k]=1;if (t>1) pave.data[k]=1;if (t===3) street.data[k]=1;}}
  const known=mappedPavement({...tile,padded:area}),mapped=clip.union(known.asphalt,known.concrete,known.gravel),sureAt=new Uint8Array(size);
  if (mapped.length) {
    fillPolygon(pave,mapped.map(clip.fromRing),1);
    MAKES.forEach((name,k)=>{if (!known[name]?.length) return;const g=createGrid(area,STEP,Uint8Array);fillPolygon(g,known[name].map(clip.fromRing),1);for (let o=0;o<size;o++) if (g.data[o]) sureAt[o]=k+1;});
  }
  if (!pave.data.includes(1)) return null;
  const far=(data,v)=>distanceTo({...grid,data},v).data;
  const toPave=far(pave.data,1),read=readHard(tile,grid,toPave,{near:1,wide:fine?4:2}),makes=MAKES.map(()=>new Float32Array(size)),f=new Float32Array(32),score=new Float32Array(size),seen=new Float32Array(size),green=new Uint8Array(size),v=tile.vectors;
  const never=createGrid(area,STEP,Uint8Array);
  for (const list of [v.sand,v.wetland,v.golf,v.pitches,v.playgrounds,(v.land ?? []).filter(p=>LAWN.test(p.kind))]) for (const p of list ?? []) if (p.outer) fillPolygon(never,[p.outer,...(p.holes ?? [])],1);
  const hill=hillsides(tile.rawHeight,area);
  for (let i=0;i<size;i++) {
    if (sureAt[i] && !grid.data[i]) {score[i]=seen[i]=1;makes[sureAt[i]-1][i]=4;continue;}
    if (grid.data[i] || never.data[i] || !read.known(i)) continue;
    if (hill?.(w+(i%cols+.5)*STEP,n+((i/cols|0)+.5)*STEP)) {never.data[i]=1;continue;}
    if (read.veg(i)>.62) {seen[i]=green[i]=1;continue;}
    read.at(i,f);
    score[i]=paveScore(f);seen[i]=1;
    if (f[0]>.4) green[i]=1;
    if (score[i]>SOME) {const m=makeScores(f);for (let k=0;k<m.length;k++) makes[k][i]=m[k];}
  }
  const work=new Uint8Array(size);
  const kept=new Uint8Array(size);
  if (!fine) {
    // For somebody who waits, only what is broad and beyond doubt.
    for (let i=0;i<size;i++) work[i]=score[i]>=.66 || pave.data[i]?1:0;
    const inside=far(work,0);
    for (let i=0;i<size;i++) work[i]=inside[i]>6?1:0;
    const near=far(work,1);
    for (let i=0;i<size;i++) if (score[i]>=.66 && near[i]<8) kept[i]=1;
  } else {
    const s1=boxSum(score,cols,rows,1),n1=boxSum(seen,cols,rows,1),s3=boxSum(score,cols,rows,4),n3=boxSum(seen,cols,rows,4),p=new Float32Array(size);
    for (let o=0;o<size;o++) p[o]=n1[o]>2?s1[o]/n1[o]:n3[o]>6?s3[o]/n3[o]:0;
    const open=new Uint8Array(size),sure=new Uint8Array(size),mask=new Uint8Array(size);
    let any=false;
    for (let o=0;o<size;o++) if (!grid.data[o] && !never.data[o]) {open[o]=1;if (p[o]>SURE) {sure[o]=1;any=true;}}
    if (!any) return null;
    // Grown through the doubtful, the narrow let go, gaps shut in by it and by lots closed (hard.js).
    const near=far(sure,1);
    for (let o=0;o<size;o++) {if (open[o] && (sure[o] || p[o]>SOME && near[o]<7)) mask[o]=1;work[o]=mask[o] | pave.data[o];}
    const inside=far(work,0);
    for (let o=0;o<size;o++) work[o]=inside[o]>NARROW?1:0;
    const spread=far(work,1);
    for (let o=0;o<size;o++) {if (mask[o] && spread[o]<NARROW+2) kept[o]=1;work[o]=kept[o] || pave.data[o] && !street.data[o]?1:0;}
    const beyond=far(work,1);
    for (let o=0;o<size;o++) work[o]=beyond[o]<GAP?1:0;
    const back=far(work,0);
    for (let o=0;o<size;o++) if (!kept[o] && open[o] && !green[o] && back[o]>=GAP && (p[o]>.08 || !seen[o])) kept[o]=1;
    const toKept=far(kept,1);
    for (let o=0;o<size;o++) if (!kept[o] && open[o] && !green[o] && toKept[o]+toPave[o]<SLIVER) kept[o]=1;
    if (street.data.includes(1)) beyondVerge(kept,o=>sureAt[o]>0,far(street.data,1),m=>far(m,1),m=>boxSum(Float32Array.from(m),cols,rows,AREA));
    believable(kept,o=>sureAt[o]>0,toPave,p,cols,rows);
    if (crowns) dropShaded(kept,grid,{read,cell:o=>o,open:o=>open[o],sure:o=>sureAt[o]>0,crown:crownsBeside(grid,null,crowns)});
  }
  let region=clip.dropSmall(clip.union(contour(kept,cols,rows,w,n,STEP)),fine?LEAST:1100);
  region=clip.intersect(clip.union(region,mapped),clip.rectRegion(bounds));
  if (!region.length) return null;
  const mesh=meshRegion(region,bounds,16),rgb=[],finish=finishOf(kept,makes,{cols,rows,reach:fine?REACH:5,lots:o=>pave.data[o] && !sureAt[o],at:i=>shade(w+(i%cols+.5)*STEP,n+((i/cols|0)+.5)*STEP)});
  for (let k=0;k<mesh.p.length;k+=2) rgb.push(finish(Math.floor((mesh.p[k]-w)/STEP),Math.floor((mesh.p[k+1]-n)/STEP)) ?? shade(mesh.p[k],mesh.p[k+1]));
  return {points:mesh.p,index:mesh.i,rgb};
}

/**
 * What a yard is finished in, (column, row) -> rgb or null away from any: one make for the ground round about, and one step of the asphalt
 * scale for the whole of a piece. Beside a lot it is of the lot's make (lots, as hard.js). The picture says what a yard is made of; its own light and dark, a roof's glare or a truck, is not drawn.
 */
export function finishOf(kept,makes,{cols,rows,at,lots=null,reach=REACH}) {
  const size=cols*rows,total=makes.map((m,k)=>{const part=new Float32Array(size);for (let i=0;i<size;i++) if (kept[i]) part[i]=m[i];else if (!k && lots?.(i)) part[i]=.3;return boxSum(part,cols,rows,reach);}),piece=new Int32Array(size),tones=[null],line=[];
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
    return best?TONE[best]:tones[piece[o]];
  };
}
