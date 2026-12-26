// What map sources say about playing grounds beyond their outline, and pitches only the open map knows.
import {extent,overlaps,reaches,toWorld} from './geography.js';
import {nearby} from './nearby.js';

/** Tags the recreation kit reads. `surface` keeps the source's own word. */
export function recreationTags(tags,raw) {
  return {sport:raw.sport ?? tags.sport ?? '',surface:raw.surface ?? tags.surface ?? '',lit:(raw.lit ?? tags.lit)==='yes',hoops:Number(raw.hoops ?? tags.hoops) || 0,
    equipment:raw.playground ?? tags.playground ?? '',ref:String(raw.ref ?? raw['golf:hole'] ?? ''),covered:raw.covered==='yes'};
}

const area=ring=>{
  let sum=0;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) sum+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];
  return Math.abs(sum/2);
};
const boxArea=b=>Math.max(0,b[2]-b[0])*Math.max(0,b[3]-b[1]);
const overlap=(a,b)=>boxArea([Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])]);

/**
 * OpenFreeMap is rebuilt weekly and carries pitches the Overture release does not hold yet, without their sport.
 * Map tiles repeat a feature that crosses their edge, so each is kept once, by position.
 */
export function openPitches(tiles,known,bounds,origin) {
  const out=[];
  for (const tile of tiles) for (const f of nearby(tile.landuse,bounds,origin)) {
    if (f.type!==3 || f.tags.class!=='pitch' || !reaches(f,bounds,origin)) continue;
    for (const p of f.geom) {
      const outer=p.outer.map(([lat,lon])=>toWorld(lat,lon,origin)),box=extent(outer);
      if (outer.length<4 || area(outer)<25 || !overlaps(box,bounds)) continue;
      if ([...known,...out].some(k=>{const o=overlap(k.box,box);return o>.55*Math.min(boxArea(k.box),boxArea(box)) && o>.45*Math.max(boxArea(k.box),boxArea(box)) || k.source==='open' && o>.8*boxArea(box);})) continue;
      out.push({id:`open ${Math.round((box[0]+box[2])/2)},${Math.round((box[1]+box[3])/2)}`,kind:'pitch',outer,holes:p.holes.map(r=>r.map(([lat,lon])=>toWorld(lat,lon,origin))),box,name:'',
        source:'open',sport:'',surface:'',lit:false,hoops:0,equipment:'',ref:'',covered:false});
    }
  }
  return out;
}
