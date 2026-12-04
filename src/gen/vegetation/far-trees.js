// Distant country: one packet of trees that only ever use the impostor tier.
// Same forms, finishes, sizes and tints as the near trees (pure, worker-safe).
import {STRIDE} from '../../core/packets.js';
import {hashPoint,rng} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {finishOf,tintOf,toneOf} from './finishes.js';
import {chooseSpecies,paletteFor,seasonSeed,sizeOf,SPECIES,TREES} from './species.js';

export const FAR_KIND='veg:far';

/**
 * canopyPoints: [{x,z,y, radius?,height?,conifer? 0..1,finish?,wooded?,species?}] (y = ground)
 * region: tile.region. Returns [InstancePacket] with one packet; variant carries the form index.
 */
export function farTrees(canopyPoints,region,origin=null) {
  const palette=paletteFor(region),data=new Float32Array(canopyPoints.length*STRIDE);
  canopyPoints.forEach((p,i)=>{
    const [fx,fz]=fixedOf(p.x,p.z,origin),random=rng(hashPoint(fx,fz,11)),radius=p.radius ?? 2.4+random()*2.2;
    const species=p.species ?? chooseSpecies(palette,{conifer:p.conifer ?? null,wooded:p.wooded ?? true,radius,random});
    const size=sizeOf(species,radius,p.height ?? null,random),[r,g,b]=tintOf(SPECIES[species],p.finish ?? 'mid',rng(hashPoint(fx,fz,17)));
    data.set([p.x,(p.y ?? 0)-.06,p.z,random()*Math.PI*2,size.scaleXZ,size.scaleY,size.scaleXZ,TREES.indexOf(size.form),r,g,b,seasonSeed(species,random())],i*STRIDE);
  });
  return canopyPoints.length?[{kind:FAR_KIND,count:canopyPoints.length,data}]:[];
}

export {finishOf,toneOf};
