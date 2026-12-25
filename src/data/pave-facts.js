// What a street is made of and since when, as the federal road inventory says (FHWA HPMS 2024, public domain): files of their own beside
// the road facts, in the same container, packed by tools/roads/pave.py. A line there is not tied to a way of the map: a street takes
// what the line beside it says, asked once at the middle of the stretch it is read from, so that every tile hears the same.
import {toGeo} from './geography.js';

export const PAVE_VERSION='pavement-2024-261225';
export const STONE={loose:1,asphalt:2,concrete:3,overlaid:4};
// Functional systems the inventory gives each class of mapped street.
const SYSTEM={motorway:[1,2],trunk:[1,3],primary:[2,4],secondary:[3,5],tertiary:[4,6],unclassified:[5,7],residential:[6,7],living_street:[7,7]};
const UNIT=1e-5;

// Cells of 250 steps, some 250 m north to south, in a square of 128: a bucket is 88 wide.
const CELL=250,ACROSS=128;

/** Bucket JSON -> {west, north, rows, lines, cells}: lines as [row, x0,y0, x1,y1, ...] in steps of 1e-5 degree east and south. */
export function decodePave(body,west,north) {
  const cells=new Map(),lines=body.l.map((l,k)=>{
    const out=Int32Array.from(l);
    for (let i=3;i<out.length;i+=2) {
      out[i]+=out[i-2];out[i+1]+=out[i-1];
      const [a,b]=out[i-2]<out[i]?[out[i-2],out[i]]:[out[i],out[i-2]],[c,d]=out[i-1]<out[i+1]?[out[i-1],out[i+1]]:[out[i+1],out[i-1]];
      for (let v=Math.floor(c/CELL);v<=Math.floor(d/CELL);v++) for (let u=Math.floor(a/CELL);u<=Math.floor(b/CELL);u++) {
        const key=v*ACROSS+u,list=cells.get(key);
        if (list) list.push(k,i);else cells.set(key,[k,i]);
      }
    }
    return out;
  });
  return {west:Math.round(west/UNIT),north:Math.round(north/UNIT),rows:body.r,lines,cells};
}

/**
 * The inventory's word on a street of class `cls` that passes lat,lon along the world direction (dx east, dz south):
 * {stone (STONE, 0 unsaid), year (0 unsaid; 2003 for all before 2008), worn (1 rough or cracked)} or null.
 * A line lies up to a dozen metres off; one for both halves of a divided road, up to its median and more.
 */
export function paveAt(bucket,{cls,oneway=false,link=false},lat,lon,dx,dz) {
  if (!bucket?.lines?.length) return null;
  const kx=UNIT*111320*Math.cos(lat*Math.PI/180),kz=UNIT*111132,x=lon/UNIT-bucket.west,z=bucket.north-lat/UNIT,[low,high]=SYSTEM[cls] ?? [1,7];
  const far=oneway && !link?30:13;
  let best=null,least=Infinity;
  for (let v=Math.floor((z-far/kz)/CELL);v<=Math.floor((z+far/kz)/CELL);v++) for (let u=Math.floor((x-far/kx)/CELL);u<=Math.floor((x+far/kx)/CELL);u++) {
    const list=bucket.cells.get(v*ACROSS+u);
    for (let q=0;q<(list?.length ?? 0);q+=2) {
      const l=bucket.lines[list[q]],i=list[q+1],row=bucket.rows[l[0]],own=row[0]>=low && row[0]<=high,reach=own?far:6;
      const ax=(l[i-2]-x)*kx,az=(l[i-1]-z)*kz,ux=(l[i]-l[i-2])*kx,uz=(l[i+1]-l[i-1])*kz,n=Math.hypot(ux,uz);
      // A side street's line says nothing of the through road.
      if (!n || Math.abs(ux*dx+uz*dz)<.9*n) continue;
      const t=Math.max(0,Math.min(1,-(ax*ux+az*uz)/(n*n))),d=Math.hypot(ax+ux*t,az+uz*t),score=d+(own?0:6)+(row[1]?0:5);
      // Of two lines as near, the one that comes first in the file: every tile reads the same file.
      if (d<=reach && (score<least-1e-6 || score<least+1e-6 && l[0]<best.at)) {least=score;best={at:l[0],row};}
    }
  }
  return best && {stone:best.row[1],year:best.row[2]?2003+3*best.row[2]-(best.row[2]>1?0:3):0,worn:best.row[3]};
}

/** paveAt for a piece of road at p {x,z,dx,dz} in world metres. */
export const paveOf=(bucket,road,p,origin)=>paveAt(bucket,road,...toGeo(p.x,p.z,origin),p.dx,p.dz);
