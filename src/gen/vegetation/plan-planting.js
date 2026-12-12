// Plan: shrubs the photo shows, woodland floor, plants round trunks, desert floor and
// ground cover. Beds at buildings and in lots are in plan-beds.js.
import {hashPoint,rng,weighted} from '../../core/rng.js';
import {planBuilding,planIslands} from './plan-beds.js';
import {planMedianBeds} from './plan-medians.js';
import {SHRUB} from './shrub-size.js';
import {lattice} from './plan-trees.js';
import {fixedOf} from '../../core/fixed.js';
import {anchorOf} from '../../core/anchor.js';

export const COVER={none:0,lawn:1,rough:2,woodland:3,arid:4,crop:5,dry:6};

/** -> [{piece,x,z,yaw,sx,sy,sz,shade}]; bed outlines are added to `beds`. */
export function planPlanting(tile,observations,trees=[],beds=[]) {
  const pieces=[],{site,canopy}=observations;
  const put=(piece,x,z,o={})=>pieces.push({piece,x,z,yaw:0,sx:1,sy:1,sz:1,shade:1,...o});
  const covers=new Set((tile.buildingPlan?.covers ?? []).map(c=>c.id));
  for (const b of tile.vectors.buildings ?? []) if (!covers.has(b.id) && !(b.minHeight>1)) planBuilding(tile,site,canopy,b,put,beds);
  planIslands(tile,site,observations,put,beds);
  planMedianBeds(tile,observations,put,beds);
  trunkFeet(tile,observations,trees,put);
  observedShrubs(tile,observations,put);
  understory(tile,observations,put);
  if (tile.region.arid) desertFloor(tile,observations,put);
  return pieces;
}

/** Crowns too small to be trees are shrubs, exactly where the photo shows them. */
function observedShrubs(tile,{site,crowns},put) {
  const [w,n,e,s]=tile.bounds,{arid}=tile.region;
  for (const c of crowns) {
    if (c.source!=='photo' || c.radius>=SHRUB || c.x<w || c.x>=e || c.z<n || c.z>=s) continue;
    const random=rng(hashPoint(...fixedOf(c.x,c.z,tile.origin),71)),at=site.settle(c.x,c.z,1.2,.6,.5);
    if (!at) continue;
    const piece=c.low?'shrub':arid?(random()<.6?'creosote':'shrub'):random()<.2?'boxwood':'shrub',k=Math.min(1.5,c.radius)*(piece==='boxwood'?1.4:1)*(.9+.2*random());
    const aspect=c.low?c.aspect ?? 1:1;
    put(piece,at[0],at[1],{yaw:c.low?c.yaw ?? 0:random()*6.28,sx:k*aspect,sy:k*((c.low?.32:.85)+.3*random()),sz:k/aspect});
  }
}

/** Tufts and small plants round the feet of trees nobody mows under. */
function trunkFeet(tile,{site,canopy},trees,put) {
  if (tile.region.arid) return;
  for (const t of trees) {
    const random=rng(hashPoint(...fixedOf(t.x,t.z,tile.origin),73)),wild=t.wooded || !t.managed;
    const n=wild?1+Math.floor(random()*3.4):t.managed && random()<.16?1:0,foot=.3+t.height*.016;
    for (let k=0;k<n;k++) {
      const a=random()*6.28,r=foot+.15+random()*.55,x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r;
      if (!site.free(x,z,.5,.8)) continue;
      const deep=canopy && canopy.grid.index(x,z)>=0 && canopy.depth[canopy.grid.index(x,z)]>5;
      const piece=!wild?'flowers':deep?(random()<.7?'fern':'bunchgrass'):weighted(random,[['bunchgrass',6],['fern',2],['flowers',.5]]),s=.34+.34*random();
      put(piece,x,z,{yaw:random()*6.28,sx:s*1.1,sy:s*(.8+.5*random()),sz:s*1.1,shade:piece==='bunchgrass'?.5:.95});
    }
  }
}

function understory(tile,{site,canopy},put) {
  if (tile.region.arid || !canopy) return;
  lattice(tile.bounds,2.7,81,(x,z,random)=>{
    const k=canopy.grid.index(x,z);
    if (k<0 || !canopy.wood[k]) return;
    const edge=canopy.depth[k]<3.2;
    if (random()>(edge?.36:.13) || !site.free(x,z,.8,1.4)) return;
    const piece=edge?weighted(random,[['shrub',5],['sapling',2],['bunchgrass',1.4],['fern',1]]):weighted(random,[['fern',5],['sapling',2],['shrub',1.6]]);
    const size=.7+.6*random();
    put(piece,x,z,{yaw:random()*6.28,sx:size,sy:size*(.8+.4*random()),sz:size,shade:edge?1:.86});
  },anchorOf(tile.origin));
}

function desertFloor(tile,{site,canopy},put) {
  const zoned=(tile.vectors.zones ?? []).length>0;
  lattice(tile.bounds,3.6,91,(x,z,random)=>{
    let p=zoned?.035:.16;
    if (canopy) {
      const k=canopy.grid.index(x,z);
      // Greener ground in the photo carries more brush; graded lots carry none.
      if (k>=0) p*=Math.max(.15,Math.min(2.4,(canopy.seg.vegMean[k]+.03)*18));
    }
    if (random()>p || site.kindAt(x,z)!==0 || !site.free(x,z,1,1.5)) return;
    const piece=weighted(random,[['creosote',34],['bunchgrass',16],['rock',14],['agave',5],['barrel',5],['yucca',4],...(zoned?[]:[['saguaro',3]])]),k=.6+.7*random();
    put(piece,x,z,{yaw:random()*6.28,sx:k,sy:k*(.8+.4*random()),sz:k});
  },anchorOf(tile.origin));
}

/** 1 m ground-cover classes over the tile bounds for the grass system: see COVER. */
export function planCover(tile,{site,canopy}) {
  const [w,n,e,s]=tile.bounds,side=e-w,data=new Uint8Array(side*(s-n)),{arid}=tile.region;
  const managed=(tile.vectors.zones?.length ?? 0)>0 || (tile.vectors.buildings?.length ?? 0)>5;
  for (let j=0,k=0;j<s-n;j++) for (let i=0;i<side;i++,k++) {
    const x=w+i+.5,z=n+j+.5;
    if (!site.free(x,z,.15,.15)) continue;
    if (site.cropAt(x,z)) {data[k]=COVER.crop;continue;}
    if (!canopy) {data[k]=arid?COVER.arid:managed || site.roofAt(x,z)<16?COVER.lawn:COVER.rough;continue;}
    const q=canopy.grid.index(x,z);
    if (q<0) continue;
    const veg=canopy.seg.vegMean[q],rough=canopy.seg.rough[q];
    if (canopy.wood[q]) data[k]=COVER.woodland;
    else if (arid) data[k]=veg>canopy.seg.floor?COVER.lawn:COVER.arid;
    // Unmown: uneven vegetation away from houses, or the margin of a wood.
    else data[k]=nearWood(canopy,q) || (!canopy.seg.mask[q] && rough>.052 && veg>canopy.seg.floor && site.roofAt(x,z)>14) || (!managed && rough>.034)?COVER.rough:COVER.lawn;
  }
  return {bounds:[w,n,e,s],step:1,side,data};
}

function nearWood({grid,wood},q) {
  const i=q%grid.width,j=(q-i)/grid.width;
  for (const [a,b] of [[4,0],[-4,0],[0,4],[0,-4]]) {
    const x=i+a,y=j+b;
    if (x>=0 && y>=0 && x<grid.width && y<grid.height && wood[y*grid.width+x]) return true;
  }
  return false;
}
