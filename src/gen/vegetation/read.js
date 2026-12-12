// Read: evidence -> observations. What the photo, LiDAR and map show growing here.
import {coniferLikelihood,sampleImagery,segmentCanopy,splitCrowns} from './canopy.js';
import {finishOf} from './finishes.js';
import {boxBlur} from './raster.js';
import {Near} from './near.js';
import {fuseCrowns} from './fuse.js';
import {buildSite,ROOF,WATER} from './site.js';
import {groundToneOf} from '../../world/evidence-ground.js';
import {project} from '../../core/line.js';
import {SHRUB} from './shrub-size.js';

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
    }
    canopy.index=new Near(canopy.crowns);
    canopy.wood=woodland(canopy);
  }
  const lidar=tile.lidar?.canopies ?? [],blind=[...(tile.imagery?.blocks?.values() ?? [])].some(b=>b.source && b.source!=='naip');
  if (lidar.length) {
    // A low return in standing corn is weak evidence of a tree. Keep the
    // measured height of a real tree, even if its photo was masked as crop.
    const high=lidar.filter(c=>c.height>=3.2 || !site.cropAt(c.x,c.z));
    crowns.push(...fuseCrowns(tile,canopy,high));
  }
  else for (const c of canopy?.crowns ?? []) {
    // Without infrared a dark patch of a crop looks like a crown.
    if (blind && c.radius<4.5 && site.cropAt(c.x,c.z)) continue;
    crowns.push({x:c.x,z:c.z,radius:c.radius,aspect:c.aspect,yaw:c.yaw,height:null,conifer:c.conifer,finish:c.finish,solitary:c.solitary,source:'photo',
      confidence:Math.min(1,.4+c.radius*.15)});
  }
  if (canopy) readMargins(tile,site,canopy,crowns);
  return {site,canopy,crowns,measured:lidar.length>0};
}

// A low, bright strip along a field, road or bank can split into dozens
// of crowns. Test the whole neighbourhood for shadow and foliage texture.
// Keep mapped woodland, windbreaks and surveyed stems independently.
function readMargins(tile,site,{grid,layers,seg},crowns) {
  const roads=(tile.vectors.roads ?? []).filter(r=>/^(motorway|trunk)$/.test(r.cls) && !r.bridge && !r.tunnel);
  const fields=tile.ruralFarmland?.length || tile.vectors.farmland?.length;
  const water=tile.vectors.water?.length || tile.vectors.streams?.length;
  if (!fields && !water && !roads.length) return;
  let keep=0;
  for (const c of crowns) {
    const {x,z}=c;
    if (c.source==='photo' && !site.woodAt(x,z)) {
      const edge=fields && (site.cropAt(x,z) || site.cropAt(x+10,z) || site.cropAt(x-10,z) || site.cropAt(x,z+10) || site.cropAt(x,z-10));
      const verge=water && site.bankAt(x,z) || roads.some(r=>project(r.points,x,z)?.distance<32);
      if (edge || verge) {
        let rough=0,n=0,shade=0;
        for (let j=-5;j<=5;j++) for (let i=-5;i<=5;i++) {
          const k=grid.index(x+i,z+j);
          if (k<0 || !layers.valid[k] || site.kindAt(x+i,z+j)===WATER) continue;
          rough+=seg.rough[k];n++;
          if (layers.luma[k]<52 || layers.nir[k]<seg.bright*.48) shade++;
        }
        if (n>=45 && shade<n*.02 && rough<n*(edge?.095:.078)) {
          if (edge) continue;
          // A shrub occupies the observed position without a trunk collider.
          c.low=true;c.radius=Math.min(c.radius,SHRUB-.05);
        }
      }
    }
    crowns[keep++]=c;
  }
  crowns.length=keep;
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
  const out={site,canopy:tile.canopyJob?yield tile.canopyJob:yield* readCanopy(tile,site)};
  // For the tools (tile.canopyCheck): where the scout's reading differs from this worker's own.
  if (tile.canopyJob && tile.canopyCheck) tile.canopyCheck(out.canopy,yield* readCanopy(tile,site),site);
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
  for (let j=0,k=0;j<grid.height;j++) for (let i=0;i<grid.width;i++,k++) {
    const x=grid.x(i),z=grid.z(j),kind=site.kindAt(x,z);
    farm[k]=site.cropAt(x,z)?1:0;
    // Crowns hang over roofs and kerbs; the deep interior of roofs and water cannot be canopy.
    block[k]=kind===WATER || (kind===ROOF && deepRoof(site,x,z))?2:0;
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
