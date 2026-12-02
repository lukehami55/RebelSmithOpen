// Read: evidence -> observations. What the photo, LiDAR and map show growing here.
import {coniferLikelihood,crownStats,sampleImagery,segmentCanopy,splitCrowns} from './canopy.js';
import {finishOf,toneOf} from './finishes.js';
import {boxBlur} from './raster.js';
import {buildSite,ROOF,WATER} from './site.js';

export const HALO=20;

/**
 * -> {site, canopy|null, crowns:[{x,z,radius,height,conifer,finish,solitary,source,confidence}], measured}
 * Crowns are observations only: positions and classes, never colours.
 */
export function readVegetation(tile) {
  const site=buildSite(tile),canopy=readCanopy(tile,site),crowns=[];
  if (canopy) {
    const stats=crownStats(canopy.crowns),tone=toneOf(canopy.crowns);
    for (const c of canopy.crowns) {
      c.conifer=coniferLikelihood(c,stats);
      c.finish=finishOf(c,tone);
    }
    canopy.index=new Near(canopy.crowns);
    canopy.wood=woodland(canopy);
  }
  const lidar=(tile.lidar?.canopies ?? []).filter(c=>c.height>=1.8);
  for (const c of lidar) {
    const near=canopy?.index.nearest(c.x,c.z,6);
    crowns.push({x:c.x,z:c.z,radius:Math.max(.8,c.radius),height:c.height,conifer:near?.conifer ?? null,finish:near?.finish ?? 'mid',
      solitary:near?.solitary ?? 1,source:'lidar',confidence:1});
  }
  if (!lidar.length) for (const c of canopy?.crowns ?? []) {
    crowns.push({x:c.x,z:c.z,radius:c.radius,height:null,conifer:c.conifer,finish:c.finish,solitary:c.solitary,source:'photo',
      confidence:Math.min(1,.4+c.radius*.15)});
  }
  return {site,canopy,crowns,measured:lidar.length>0};
}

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
  return {grid,seg,crowns,depth};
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

/** 8 m buckets for neighbour queries. */
export class Near {
  constructor(items=[]) {
    this.cells=new Map();
    for (const i of items) this.add(i);
  }
  key(x,z) {return Math.floor(x/8)*100003+Math.floor(z/8);}
  add(t) {
    const k=this.key(t.x,t.z),list=this.cells.get(k);
    if (list) list.push(t);else this.cells.set(k,[t]);
  }
  some(x,z,test) {
    for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++) {
      for (const t of this.cells.get(this.key(x+a*8,z+b*8)) ?? []) if (test(t,Math.hypot(t.x-x,t.z-z))) return true;
    }
    return false;
  }
  nearest(x,z,reach) {
    let best=null,distance=reach;
    this.some(x,z,(t,d)=>{if (d<distance) {distance=d;best=t;}return false;});
    return best;
  }
}
