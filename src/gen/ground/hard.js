// Paved and yarded ground that no map outlines: aprons, port and loading yards, forecourts, alleys, plazas, school drives,
// hardstand, gravel lots. Read from the pictures (hard-read.js), judged by a small fitted model (hard-model.js), cleaned into
// broad shapes and given one make by the ground some 20 m round, all of it from inside a tile's halo, so that tiles agree.
import {createGrid,distanceTo,fillPolygon,fillRegion} from './raster.js';
import {contour,regionOfMask} from './contour.js';
import {overlaps} from '../../data/geography.js';
import * as clip from './clip.js';
import {boxSum,readHard} from './hard-read.js';
import {believable,beyondVerge} from './hard-shape.js';
import {hillsides} from './hillside.js';
import {MAKES,makeScores,paveScore} from './hard-model.js';
import {mappedPavement} from './airfield.js';
import {enclosedPads} from './pads.js';
import {metres} from './pixels.js';
import {crownsBeside,dropShaded,laserTurf} from './hard-shade.js';

const SURE=.62,SOME=.42,NARROW=2.1,LEAST=70,AREA=8,MAKE_REACH=11,GAP=9,HOLE=48,SLIVER=5.2,LATTICE=2;
/** How far round a place where cars turn at the end or corner of a sealed street what is paved is that street's. */
export const TURN=18;
export const HARD=['asphalt','concrete','gravel','dirt'];
const LAWN=/^(grass|meadow|village_green|garden|grassland)$/;

/**
 * lots: those of `paved` that are lots. streets: those that are streets. taken: regions the map or another kit accounts for; paved: those of them that are pavement; keep: regions left alone besides
 * (decks overhead, woods); turns: places where a sealed street turns or ends ({x,z,make}). Returns {asphalt,concrete,gravel,dirt} regions and {score} for tests and tools, or null.
 */
export function readHardGround(tile,{taken,paved,built=[],lots=[],streets=[],turns=[]}) {
  if (!tile.imagery) return null;
  const grid=createGrid(tile.padded,1,Uint8Array),pave=createGrid(tile.padded,1,Uint8Array),fill=(list,g)=>{for (const region of list) if (region?.length) fillRegion(g,region,1);};
  // What the map does outline (aprons, runways, squares) is sure, and the rest is read round it.
  const known=mappedPavement(tile);
  for (const k in known) fill([known[k]],pave);
  fill(taken,grid);fill(paved,pave);fill(built,pave);
  const sureAt=createGrid(tile.padded,LATTICE,Uint8Array);
  MAKES.forEach((name,k)=>{if (known[name]?.length) fillRegion(sureAt,known[name],k+1);});
  const reach=distanceTo(pave,1).data,read=readHard(tile,grid,reach,tile.keepEvidence?{}:{every:LATTICE}),{cols,rows,bounds:[w,n]}=grid;
  if (tile.keepEvidence) tile.hardEvidence={read,grid,reach};
  // Never paved, whatever its colour.
  const never=createGrid(tile.padded,LATTICE,Uint8Array),{vectors:v}=tile;
  // Mapped lawns too: the shade of the crowns over a square's or a park's grass reads dark, not paved.
  for (const list of [v.sand,v.wetland,v.golf,v.pitches,v.playgrounds,(v.land ?? []).filter(p=>LAWN.test(p.kind))]) for (const p of list ?? []) if (p.outer && overlaps(p.box,tile.padded)) fillPolygon(never,[p.outer,...(p.holes ?? [])],1);
  // Nor is a hillside, however grey its rock.
  const hill=hillsides(tile.rawHeight,tile.padded);
  // Judged every other metre.
  const C=cols/LATTICE|0,R=rows/LATTICE|0,size=C*R,score=new Float32Array(size),seen=new Float32Array(size),green=new Uint8Array(size),f=new Float32Array(32),makes=MAKES.map(()=>new Float32Array(size));
  for (let r=0;r<R;r++) for (let c=0;c<C;c++) {
    const i=r*LATTICE*cols+c*LATTICE,o=r*C+c;
    if (sureAt.data[o] && !grid.data[i]) {score[o]=seen[o]=1;makes[sureAt.data[o]-1][o]=4;continue;}
    if (hill && hill(w+c*LATTICE,n+r*LATTICE)) never.data[o]=1;
    if (grid.data[i] || never.data[o] || !read.known(i)) continue;
    // Most open ground is plainly green.
    if (read.veg(i)>.62) {seen[o]=green[o]=1;continue;}
    read.at(i,f);
    score[o]=paveScore(f);seen[o]=1;
    if (f[0]>.4) green[o]=1;
    if (score[o]>SOME) {const m=makeScores(f);for (let k=0;k<m.length;k++) makes[k][o]=m[k];}
  }
  // Shade and cars take what lies round them.
  const s1=boxSum(score,C,R,1),n1=boxSum(seen,C,R,1),s3=boxSum(score,C,R,4),n3=boxSum(seen,C,R,4),p=new Float32Array(size);
  for (let o=0;o<size;o++) p[o]=n1[o]>2?s1[o]/n1[o]:n3[o]>6?s3[o]/n3[o]:0;
  const step={bounds:tile.padded,step:LATTICE,cols:C,rows:R},open=new Uint8Array(size);
  for (let r=0;r<R;r++) for (let c=0;c<C;c++) open[r*C+c]=grid.data[r*LATTICE*cols+c*LATTICE] || never.data[r*C+c]?0:1;
  const where=test=>{const out=new Uint8Array(size);for (let o=0;o<size;o++) if (test(o)) out[o]=1;return out;},far=(data,v)=>distanceTo({...step,data},v).data;
  // The same cells of the metre grid.
  const paveAt=new Uint8Array(size);
  for (let r=0;r<R;r++) for (let c=0;c<C;c++) paveAt[r*C+c]=pave.data[r*LATTICE*cols+c*LATTICE];
  const sure=where(o=>open[o] && p[o]>SURE);
  // Grown a little way through the doubtful, then what is narrow or small is let go. What the map has paved counts as support.
  const near=far(sure,1),mask=where(o=>open[o] && (sure[o] || p[o]>SOME && near[o]<7));
  const solid=where(o=>mask[o] || paveAt[o]);
  const inside=far(solid,0),core=where(o=>inside[o]>NARROW),spread=far(core,1);
  const broad=where(o=>mask[o] && spread[o]<NARROW+2);
  const share=boxSum(Float32Array.from(broad),C,R,AREA),kept=where(o=>broad[o] && share[o]*LATTICE*LATTICE>LEAST);
  // What stands on a yard (boxes, trailers, aircraft) does not cut it: gaps shut in by yards and lots are pavement too, unless green.
  const parked=createGrid(tile.padded,LATTICE,Uint8Array);
  fill(lots,parked);
  const whole=where(o=>kept[o] || parked.data[o]),out_=far(whole,1),grown=where(o=>out_[o]<GAP),back=far(grown,0);
  for (let o=0;o<size;o++) if (!kept[o] && open[o] && !green[o] && back[o]>=GAP && (p[o]>.08 || !seen[o])) kept[o]=1;
  // Slivers left between it and what is paved beside it.
  const toKept=far(kept,1),toPave=far(paveAt,1);
  for (let o=0;o<size;o++) if (!kept[o] && open[o] && !green[o] && toKept[o]+toPave[o]<SLIVER) kept[o]=1;
  if (streets.some(q=>q?.length)) {
    const street=createGrid(tile.padded,LATTICE,Uint8Array);
    fill(streets,street);
    beyondVerge(kept,o=>sureAt.data[o]>0,far(street.data,1),mask=>far(mask,1),mask=>boxSum(Float32Array.from(mask),C,R,AREA));
  }
  believable(kept,o=>sureAt.data[o]>0,toPave,p,C,R);
  const cell=o=>(o/C|0)*LATTICE*cols+o%C*LATTICE;
  dropShaded(kept,step,{read,cell,open:o=>open[o],sure:o=>sureAt.data[o]>0,crown:crownsBeside(step,tile.lidar?.vehicles),
    turf:laserTurf(tile.lidar?.glow,step,o=>paveAt[o],o=>open[o] && read.known(cell(o)) && read.veg(cell(o))>.62)});
  // One make for the ground some way round: the most likely of the sums.
  // Scraps of a lot are of the lot's make.
  const asphalt=new Float32Array(size);
  for (let o=0;o<size;o++) if (paveAt[o] && !sureAt.data[o]) asphalt[o]=.3;
  const total=makes.map(m=>{for (let o=0;o<size;o++) if (!kept[o]) m[o]=0;return boxSum(m,C,R,MAKE_REACH);}),make=new Uint8Array(size),beside=boxSum(asphalt,C,R,MAKE_REACH);
  for (let o=0;o<size;o++) total[0][o]+=beside[o];
  for (let o=0;o<size;o++) if (kept[o]) {let best=0;for (let k=1;k<total.length;k++) if (total[k][o]>total[best][o]) best=k;make[o]=best+1;}
  const out={score:{...step,data:p},make:{...step,data:make}};
  // Planted islands stay.
  const leafy=ring=>{let g=0;for (const [x,z] of ring) {const c=Math.floor((x-w)/LATTICE),r=Math.floor((z-n)/LATTICE);if (c>=0 && r>=0 && c<C && r<R && green[r*C+c]) g++;}return g>ring.length*.4;};
  const everything=clip.clean(clip.union(...taken.filter(q=>q?.length)),.02);
  MAKES.forEach((name,k)=>{
    const part=where(o=>make[o]===k+1);
    if (!part.includes(1)) {out[name]=known[name] ?? [];return;}
    out[name]=clip.union(regionOfMask(contour(part,C,R,w,n,LATTICE)),known[name] ?? []);
  });
  // Makes meet along one line, and reach what is paved beside them.
  let used=[];
  for (const name of MAKES) {
    if (!out[name].length) continue;
    // Mapped outlines stand against what was read.
    const others=MAKES.filter(k=>k!==name).flatMap(k=>known[k] ?? []),joined=clip.subtract(clip.clean(clip.offset(out[name],.9),.04),everything,used,others);
    // A little patch of stone or earth is a worn lawn.
    out[name]=clip.dropSmall(clip.clean(joined,.05),/gravel|dirt/.test(name) && !tile.region.arid?120:18);
    used=clip.union(used,out[name]);
  }
  // Worn asphalt in the sun reads as gravel; nobody strews stone on the turning circle of a sealed street. What joins the street there is its own.
  if (turns.length && (out.gravel.length || out.dirt.length)) {
    const beside=clip.offset(clip.union(...streets.filter(q=>q?.length)),1.5);
    for (const own of MAKES) for (const name of ['gravel','dirt']) {
      const at=turns.filter(t=>t.make===own);
      if (!at.length || !out[name].length) continue;
      const theirs=clip.toPolygons(clip.intersect(out[name],clip.union(...at.map(t=>clip.circle(t.x,t.z,TURN,36))))).map(p=>[p.outer,...p.holes]).filter(r=>clip.intersect(r,beside).length).flat();
      if (theirs.length) {out[name]=clip.subtract(out[name],theirs);out[own]=clip.union(out[own],clip.offset(theirs,.02));}
    }
  }
  // Scraps shut in between it and lots are filled, each by the make it touches. All in one go: these outlines are long.
  const holes=clip.toPolygons(clip.union(used,...lots.filter(q=>q?.length))).flatMap(p=>p.holes).filter(h=>Math.abs(clip.areaOf([h]))<HOLE && !leafy(clip.fromRing(h))),by=new Map();
  const makeBy=h=>{const count=new Array(MAKES.length+1).fill(0);for (const [x,z] of clip.fromRing(h)) for (const [a,b] of [[2,0],[-2,0],[0,2],[0,-2]]) {const c=Math.floor((x+a-w)/LATTICE),r=Math.floor((z+b-n)/LATTICE);if (c>=0 && r>=0 && c<C && r<R) count[make[r*C+c]]++;}let best=1;for (let k=2;k<count.length;k++) if (count[k]>count[best]) best=k;return MAKES[best-1];};
  for (const h of holes) {const name=makeBy(h);if (!by.has(name)) by.set(name,[]);by.get(name).push(h.slice().reverse());}
  for (const [name,rings] of by) {
    const more=clip.subtract(clip.union(rings),everything);
    if (more.length) {out[name]=clip.union(out[name],clip.offset(more,.02));used=clip.union(used,more);}
  }
  if (tile.region.arid) {
    // A small standalone pad need not connect to a drive. It cannot
    // extend the flood, invite parking, or replace a mapped surface.
    const pads=enclosedPads(grid,metres(tile.imagery,grid.bounds),never);
    if (pads.length) {
      const extra=clip.dropSmall(clip.subtract(clip.union(...pads.map(clip.rectRegion)),used,everything),32);
      out.concrete=clip.union(out.concrete,extra);
      used=clip.union(used,extra);
    }
  }
  out.all=used;
  return used.length?out:null;
}
