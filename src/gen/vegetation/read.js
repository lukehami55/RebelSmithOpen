// Read: evidence -> observations. What the photo, LiDAR and map show growing here.
import {coniferLikelihood,sampleImagery,segmentCanopy,splitCrowns} from './canopy.js';
import {finishOf} from './finishes.js';
import {boxBlur} from './raster.js';
import {Near} from './near.js';
import {fuseCrowns} from './fuse.js';
import {judgeKinds} from './kind.js';
import {keptOf} from './kept.js';
import {paletteFor} from './species.js';
import {buildSite,ROOF,WATER} from './site.js';
import {groundToneOf} from '../../world/evidence-ground.js';
import {readMargins} from './margins.js';
import {brushCover} from './wood-edge.js';

export const HALO=20;

/**
 * -> {site, canopy|null, crowns:[{x,z,radius,height,conifer,finish,solitary,source,confidence}], measured}
 * Crowns are observations only: positions and classes, never colours.
 */
export function readVegetation(tile) {
  const {site,canopy}=evidenceOf(tile),crowns=[];
  if (tile.playOutlines?.length) site.addPlay(tile.playOutlines);
  if (canopy) {
    // Compare with lit vegetation and open turf at this position. Ranking against a tile's
    // own trees made the same grove change species and finish along a tile boundary.
    const figures=groundToneOf(tile.imagery),local={},stats={},tone={rg:[.87,.055],bg:[.76,.085],luma:[0,0]};
    for (const c of canopy.crowns) {
      figures(c.x,c.z,local);
      stats.nir=.89*local.bright;stats.nirSpread=.12*local.bright;
      stats.luma=.68*local.lawn;stats.lumaSpread=.13*local.lawn;
      tone.luma[0]=stats.luma;tone.luma[1]=stats.lumaSpread;
      tone.rg[0]=.87-local.cast;
      c.conifer=coniferLikelihood(c,stats);
      c.finish=finishOf(c,tone);
      // The crown beside what is ordinary round it, for telling its kind (kind.js).
      c.look=[c.nir/local.bright,c.luma/local.lawn,c.rgb[0]/(c.rgb[1]+1)-local.cast,c.rgb[2]/(c.rgb[1]+1),c.vigor/local.full];
    }
    canopy.index=new Near(canopy.crowns);
    canopy.wood=woodland(canopy);
  }
  const sprung=[],lidar=tile.lidar?.canopies ?? [],blind=[...(tile.imagery?.blocks?.values() ?? [])].some(b=>b.source && b.source!=='naip');
  if (lidar.length) {
    // A low return in standing corn is weak evidence of a tree. Keep the
    // measured height of a real tree, even if its photo was masked as crop.
    const high=lidar.filter(c=>c.height>=3.2 || !site.cropAt(c.x,c.z));
    crowns.push(...fuseCrowns(tile,canopy,high,sprung));
  }
  else for (const c of canopy?.crowns ?? []) {
    // Without infrared a dark patch of a crop looks like a crown.
    if (blind && c.radius<4.5 && site.cropAt(c.x,c.z)) continue;
    crowns.push({x:c.x,z:c.z,radius:c.radius,aspect:c.aspect,yaw:c.yaw,height:null,conifer:c.conifer,look:c.look,finish:c.finish,solitary:c.solitary,source:'photo',
      confidence:Math.min(1,.4+c.radius*.15)});
  }
  readMargins(tile,site,canopy,crowns);
  const usual=tile.region?paletteFor(tile.region):null,kept=keptOf(tile,{site,canopy});
  // (As plan-trees.js draws them: away from houses, on ground nobody mows.)
  judgeKinds(crowns,canopy?.crowns,usual?.conifers ?? null,c=>!usual || site.roofAt(c.x,c.z)<15 || kept.at(c.x,c.z)?null:tile.evergreen?.(c.x,c.z) ?? usual.natural ?? usual.conifers);
  if (canopy && !tile.region?.arid) canopy.cover=brushCover(canopy,crowns);
  return {site,canopy,crowns,sprung,measured:lidar.length>0};
}

/** The site raster and the canopy read from the photo, once per tile: the ground cover reads them first. */
function evidenceOf(tile) {
  if (!EVIDENCE.has(tile)) for (const step=evidenceSteps(tile);!step.next().done;);
  return EVIDENCE.get(tile);
}
const EVIDENCE=new WeakMap();
export const canopyOf=tile=>evidenceOf(tile).canopy;
/** The same in pieces, for a caller that yields between them (the ground stage, just before it reads the cover). */
export function* evidenceSteps(tile) {
  if (EVIDENCE.has(tile)) return;
  const site=buildSite(tile);
  yield;
  // Read in the scout while the ground was being made (world/remote-canopy.js): the step yields the answer's promise, the worker
  // awaits it and hands the canopy back. The same reading of the same photographs and the same site.
  // If the scout already evicted a block, this worker still has the exact
  // pixels. Read them here instead of asking the scout to decode them again.
  const remote=tile.canopyJob?yield tile.canopyJob:undefined;
  const out={site,canopy:remote===undefined?yield* readCanopy(tile,site):remote};
  // For the tools (tile.canopyCheck): where the scout's reading differs from this worker's own.
  if (remote!==undefined && tile.canopyCheck) tile.canopyCheck(out.canopy,yield* readCanopy(tile,site),site);
  EVIDENCE.set(tile,out);
}
/** The crown reading alone, from a sampler of the tile's photographs, its bounds and a site ({kindAt, cropAt}). */
export function canopyFrom(imagery,bounds,site) {
  const steps=readCanopy({imagery,bounds},site);
  for (;;) {const {done,value}=steps.next();if (done) return value;}
}

function* readCanopy(tile,site) {
  if (!tile.imagery) return null;
  const [w,n,e,s]=tile.bounds,layers=sampleImagery(tile.imagery,[w-HALO,n-HALO,e+HALO,s+HALO]);
  const {grid}=layers,farm=new Uint8Array(grid.size),block=new Uint8Array(grid.size);
  // The normal site is a slightly wider crop of this same half-metre grid.
  // Read its rows directly only when every centre coincides and is covered.
  const g=site.grid,dx=g && (grid.w-g.w)/grid.step,dz=g && (grid.n-g.n)/grid.step;
  const aligned=site.kind && site.crop && g?.step===grid.step && Number.isInteger(dx) && Number.isInteger(dz)
    && dx>=0 && dz>=0 && dx+grid.width<=g.width && dz+grid.height<=g.height;
  for (let j=0,k=0;j<grid.height;j++) {
    const z=grid.z(j),row=aligned?(j+dz)*g.width+dx:0;
    for (let i=0;i<grid.width;i++,k++) {
      const kind=aligned?site.kind[row+i]:site.kindAt(grid.x(i),z);
      farm[k]=(aligned?site.crop[row+i]===1:site.cropAt(grid.x(i),z))?1:0;
      // Crowns hang over roofs and kerbs; only the deep interior of roofs is excluded.
      if (kind===WATER || (kind===ROOF && deepRoof(site,grid.x(i),z))) block[k]=2;
    }
  }
  yield;
  const seg=segmentCanopy(layers,{farm,block,figures:groundToneOf(tile.imagery)});
  if (seg.count<grid.size*.5) return null;
  yield;
  const {crowns,depth}=splitCrowns(layers,seg.mask,{bright:seg.bright});
  return {grid,seg,crowns,depth,layers};
}

// Roof all round to three metres. The ring is worked out once: this is asked of every roof cell.
const RING=[1,2,3].flatMap(r=>Array.from({length:6},(_,a)=>[Math.cos(a*Math.PI/3)*r,Math.sin(a*Math.PI/3)*r]));
function deepRoof(site,x,z) {
  for (let i=0;i<RING.length;i++) if (site.kindAt(x+RING[i][0],z+RING[i][1])!==ROOF) return false;
  return true;
}

/** Closed over a wide window, not a lone yard tree. */
function woodland({grid,seg}) {
  const wide=boxBlur(boxBlur(seg.mask,grid.width,grid.height,14),grid.width,grid.height,10),out=new Uint8Array(grid.size);
  for (let k=0;k<out.length;k++) out[k]=seg.mask[k] && wide[k]>.6?1:0;
  return out;
}

export function vegetated({grid,seg},x,z,r) {
  for (let dz=-r;dz<=r;dz+=.5) for (let dx=-r;dx<=r;dx+=.5) {
    const k=grid.index(x+dx,z+dz);
    if (k>=0 && seg.mask[k]) return true;
  }
  return false;
}
