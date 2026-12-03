// How high the far shore stands in eight directions from any point of the water,
// and how far the wind has run. The surface shader uses the first to put the dark
// line of trees and buildings into the reflection, the second to scale the waves.
import {cellAt,createGrid,fillPolygon} from '../ground/raster.js';
import {overlaps} from '../../data/geography.js';
import {hashPoint} from '../../core/rng.js';

export const RIM_STEP=16;
const REACH=1216,CELL=8,TREES=13,OPEN=6.5,DIRECTIONS=8;

/** Edges the map source cut along its own tile borders: the water goes on beyond them. */
export function cutEdges(ring) {
  const out=[];
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],c=ring[(i+ring.length-1)%ring.length],dx=Math.abs(b[0]-a[0]),dz=Math.abs(b[1]-a[1]);
    if (dx<.02 && dz>24) {const m=(c[0]+ring[(i+2)%ring.length][0])/2;out.push([a[0],Math.min(a[1],b[1]),a[0]+(m<a[0]?REACH:-REACH),Math.max(a[1],b[1])]);}
    else if (dz<.02 && dx>24) {const m=(c[1]+ring[(i+2)%ring.length][1])/2;out.push([Math.min(a[0],b[0]),a[1],Math.max(a[0],b[0]),a[1]+(m<a[1]?REACH:-REACH)]);}
  }
  return out;
}

/** null without water. Otherwise sample(x,z,out[9]) -> eight byte codes and the fetch in metres. */
export function waterRim(tile,sea=false) {
  const {bounds,vectors}=tile,area=bounds.map((v,i)=>i<2?v-REACH:v+REACH);
  const list=vectors.water.filter(f=>overlaps(f.box,area));
  if (!list.length) return null;
  const wet=createGrid(area,CELL,Uint8Array),woods=createGrid(area,CELL,Uint8Array);
  for (const f of list) {
    fillPolygon(wet,[f.outer,...f.holes],1);
    for (const [x0,z0,x1,z1] of cutEdges(f.outer)) fillPolygon(wet,[[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]],1);
  }
  for (const f of vectors.woods) fillPolygon(woods,[f.outer,...f.holes],1);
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
      const px=x+dirs[k][0]*(d+8),pz=z+dirs[k][1]*(d+8),tall=(wooded(px,pz)?TREES:sea?OPEN*.6:OPEN)*(.8+(hashPoint(Math.floor(px/40)*40,Math.floor(pz/40)*40,31)%100)/250);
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
