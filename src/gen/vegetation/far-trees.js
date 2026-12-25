// Distant country: one packet of trees that only ever use the impostor tier.
// Same forms, finishes, sizes and tints as the near trees (pure, worker-safe).
import {STRIDE} from '../../core/packets.js';
import {hashPoint,rng} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {finishOf,tintOf,toneOf} from './finishes.js';
import {alpineSpecies,treeHabitat,allowedTree,chooseSpecies,inStand,paletteFor,seasonSeed,sizeOf,SPECIES,TREES} from './species.js';

export const FAR_KIND='veg:far';

/**
 * canopyPoints: [{x,z,y, radius?,height?,conifer? 0..1,stand? 0..1,finish?,wooded?,species?}] (y = ground; stand: share of evergreens in its wood)
 * region: tile.region. Returns [InstancePacket] with one packet; variant carries the form index.
 */
export function farTrees(canopyPoints,region,origin=null) {
  const tile={region,origin},data=new Float32Array(canopyPoints.length*STRIDE);
  let count=0;
  for (const p of canopyPoints) {
    const habitat=treeHabitat(tile,p.x,p.z,p.y,p.source ?? (p.height>0?'lidar':null));
    if (!habitat) continue;
    const palette=paletteFor(habitat);
    const [fx,fz]=fixedOf(p.x,p.z,origin),random=rng(hashPoint(fx,fz,11)),radius=p.radius ?? 2.4+random()*2.2;
    const surveyed=p.source==='mapped' || p.source==='lidar' || p.height>0;
    let species=(surveyed?alpineSpecies(habitat,p.height,random):null) ?? (allowedTree(p.species,habitat)?p.species:null) ?? chooseSpecies(palette,{height:p.height ?? null,conifer:p.conifer ?? null,stand:p.stand ?? (p.conifer==null && p.wooded!==false?Math.min(.99,(palette.natural ?? palette.conifers)/(1-(palette.leafy ?? 0))):null),wooded:p.wooded ?? true,radius,random});
    if (p.wooded ?? true) species=inStand(species,p.height ?? null,false,hashPoint(fx,fz,225)/4294967296);
    const size=sizeOf(species,radius,p.height ?? null,random),[r,g,b]=tintOf(SPECIES[species],p.finish ?? 'mid',rng(hashPoint(fx,fz,17)));
    data.set([p.x,(p.y ?? 0)-.06,p.z,random()*Math.PI*2,size.scaleXZ,size.scaleY,size.scaleXZ,TREES.indexOf(size.form),r,g,b,seasonSeed(species,random())],count++*STRIDE);
  }
  return count?[{kind:FAR_KIND,count,data:data.subarray(0,count*STRIDE)}]:[];
}

export {finishOf,toneOf};
