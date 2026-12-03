// Read: evidence -> observations. What the photo, LiDAR and map show growing here.
import {coniferLikelihood,crownStats,sampleImagery,segmentCanopy,splitCrowns} from './canopy.js';
import {finishOf,toneOf} from './finishes.js';
import {boxBlur} from './raster.js';
import {Near} from './near.js';
import {fuseCrowns} from './fuse.js';
import {buildSite,ROOF,WATER} from './site.js';

export const HALO=20;

/**
 * -> {site, canopy|null, crowns:[{x,z,radius,height,conifer,finish,solitary,source,confidence}], measured}
 * Crowns are observations only: positions and classes, never colours.
 */
export function readVegetation(tile) {
  const {site,canopy}=evidenceOf(tile),crowns=[];
  if (tile.playOutlines?.length) site.addPlay(tile.playOutlines);
  if (canopy) {
    const stats=crownStats(canopy.crowns),tone=toneOf(canopy.crowns);
    for (const c of canopy.crowns) {
      c.conifer=coniferLikelihood(c,stats);
      c.finish=finishOf(c,tone);
    }
    canopy.index=new Near(canopy.crowns);
    canopy.wood=woodland(canopy);
  }
  const lidar=tile.lidar?.canopies ?? [];
  if (lidar.length) crowns.push(...fuseCrowns(tile,canopy,lidar));
  else for (const c of canopy?.crowns ?? []) {
    crowns.push({x:c.x,z:c.z,radius:c.radius,height:null,conifer:c.conifer,finish:c.finish,solitary:c.solitary,source:'photo',
      confidence:Math.min(1,.4+c.radius*.15)});
  }
  return {site,canopy,crowns,measured:lidar.length>0};
}

/** The site raster and the canopy read from the photo, once per tile: the ground cover reads them first. */
function evidenceOf(tile) {
  if (EVIDENCE.has(tile)) return EVIDENCE.get(tile);
  const site=buildSite(tile),out={site,canopy:readCanopy(tile,site)};
  EVIDENCE.set(tile,out);
  return out;
}
const EVIDENCE=new WeakMap();
export const canopyOf=tile=>evidenceOf(tile).canopy;

function readCanopy(tile,site) {
  if (!tile.imagery) return null;
  const [w,n,e,s]=tile.bounds,layers=sampleImagery(tile.imagery,[w-HALO,n-HALO,e+HALO,s+HALO]);
  const {grid}=layers,farm=new Uint8Array(grid.size),block=new Uint8Array(grid.size);
  for (let j=0,k=0;j<grid.height;j++) for (let i=0;i<grid.width;i++,k++) {
    const x=grid.x(i),z=grid.z(j),kind=site.kindAt(x,z);
    farm[k]=site.cropAt(x,z)?1:0;
    // Crowns hang over roofs and kerbs; the deep interior of roofs and water cannot be canopy.
    block[k]=kind===WATER || (kind===ROOF && roofDepth(site,x,z)>3)?2:0;
  }
  const seg=segmentCanopy(layers,{farm,block});
  if (seg.count<grid.size*.5) return null;
  const {crowns,depth}=splitCrowns(layers,seg.mask,{bright:seg.bright});
  return {grid,seg,crowns,depth,layers};
}

function roofDepth(site,x,z) {
  for (const r of [1,2,3,4]) for (let a=0;a<6;a++) {
    if (site.kindAt(x+Math.cos(a*Math.PI/3)*r,z+Math.sin(a*Math.PI/3)*r)!==ROOF) return r;
  }
  return 5;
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
