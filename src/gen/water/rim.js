// How high the far shore stands in eight directions from any point of the water,
// and how far the wind has run. The surface shader uses the first to put the dark
// line of trees and buildings into the reflection, the second to scale the waves.
import {cellAt,createGrid,fillPolygon} from '../ground/raster.js';
import {overlaps} from '../../data/geography.js';
import {hashPoint} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {evidenceOf} from '../../world/feature-evidence.js';

export const RIM_STEP=16;
export const RIM_REACH=768;
const REACH=RIM_REACH,CELL=8,TREES=13,OPEN=6.5,DIRECTIONS=8;

/** null without water. Otherwise sample(x,z,out[9]) -> eight byte codes and the fetch in metres. */
export function waterRim(tile,sea=false) {
  const {bounds,vectors}=tile,area=bounds.map((v,i)=>i<2?v-REACH:v+REACH);
  if (!vectors.water.length) return null;
  // Everything over the whole reach, not what the tile itself holds: the far shore is the same from both sides of an edge.
  const around=evidenceOf(tile).around,list=(around?.water ?? vectors.water).filter(f=>overlaps(f.box,area)),trees=around?.woods ?? vectors.woods;
  const wet=createGrid(area,CELL,Uint8Array),woods=createGrid(area,CELL,Uint8Array);
  for (const f of list) fillPolygon(wet,[f.outer,...f.holes],1);
  for (const f of trees) if (overlaps(f.box,area)) fillPolygon(woods,[f.outer,...f.holes],1);
  const water=cellAt(wet),wooded=cellAt(woods),size=Math.round((bounds[2]-bounds[0])/RIM_STEP)+1,data=new Float32Array(size*size*(DIRECTIONS+1));
  const dirs=Array.from({length:DIRECTIONS},(_,k)=>[Math.cos(k/DIRECTIONS*Math.PI*2),Math.sin(k/DIRECTIONS*Math.PI*2)]);
  for (let r=0;r<size;r++) for (let c=0;c<size;c++) {
    const x=bounds[0]+c*RIM_STEP,z=bounds[1]+r*RIM_STEP,o=(r*size+c)*(DIRECTIONS+1);
    let fetch=0;
    for (let k=0;k<DIRECTIONS;k++) {
      let d=5;
      while (d<REACH && water(x+dirs[k][0]*d,z+dirs[k][1]*d)) d+=Math.max(CELL*.75,d*.05);
      fetch+=Math.min(d,700);
      if (d>=REACH) continue;
      const px=x+dirs[k][0]*(d+8),pz=z+dirs[k][1]*(d+8),tall=(wooded(px,pz)?TREES:sea?OPEN*.6:OPEN)*(.8+(hashPoint(...fixedOf(px,pz,tile.origin).map(v=>Math.floor(v/40)*40),31)%100)/250);
      data[o+k]=Math.sqrt(Math.min(1,tall/(d+6)));
    }
    data[o+DIRECTIONS]=fetch/DIRECTIONS;
  }
  return (x,z,out)=>{
    const u=Math.max(0,Math.min(size-1.0001,(x-bounds[0])/RIM_STEP)),v=Math.max(0,Math.min(size-1.0001,(z-bounds[1])/RIM_STEP)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    const o=(j*size+i)*(DIRECTIONS+1),p=o+DIRECTIONS+1,q=o+size*(DIRECTIONS+1),s=q+DIRECTIONS+1;
    for (let k=0;k<=DIRECTIONS;k++) out[k]=(data[o+k]*(1-a)+data[p+k]*a)*(1-b)+(data[q+k]*(1-a)+data[s+k]*a)*b;
    return out;
  };
}
