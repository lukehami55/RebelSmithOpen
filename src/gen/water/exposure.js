// How open a coast lies to the sea. Breakers belong on shores that ocean swell can reach, not in harbours, sounds and
// behind islands. Read from coarse worldwide relief on a 512 m lattice of the world, so every tile holds the same figures.
import {toGeo,wrapLongitude} from '../../data/geography.js';
import {terrariumHeights} from '../../data/terrarium.js';
import {SALT,kindOf} from './kinds.js';

const NODE=512,ZOOM=9,DIRECTIONS=16,STEPS=[300,700,1200,1900,2800,4000,5600,7800,10800,15000,20000,28000],SHORE=3,DEEP=-7;
const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/** Pure: heights along one direction at STEPS -> does open sea lie that way? */
export function opens(heights) {
  for (let k=0;k<heights.length;k++) if (heights[k]>-.4 && k>=SHORE) return false;
  return heights.at(-1)<DEEP && heights.at(-2)<DEEP;
}
/** Pure: how many of 16 directions lie open -> 0 sheltered .. 1 exposed. */
export const surfOf=count=>ramp(1.5,4.5,count);

/** surf(x,z) 0..1 over a tile, or null where it has no salt water. */
export async function loadExposure(vectors,bounds,origin,signal) {
  if (!vectors.water.some(f=>SALT.has(kindOf(f)))) return null;
  const i0=Math.floor((bounds[0]-64)/NODE),j0=Math.floor((bounds[1]-64)/NODE),cols=Math.floor((bounds[2]+64)/NODE)+2-i0,rows=Math.floor((bounds[3]+64)/NODE)+2-j0,m=STEPS.length;
  const coords=new Float64Array(cols*rows*DIRECTIONS*m*2);
  let at=0;
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) for (let d=0;d<DIRECTIONS;d++) for (const s of STEPS) {
    const a=d/DIRECTIONS*Math.PI*2,[lat,lon]=toGeo((i0+i)*NODE+Math.cos(a)*s,(j0+j)*NODE+Math.sin(a)*s,origin);
    coords[at++]=wrapLongitude(lon);coords[at++]=lat;
  }
  const heights=await terrariumHeights(coords,ZOOM,signal);
  const data=new Float32Array(cols*rows);
  for (let k=0;k<data.length;k++) {
    let count=0;
    for (let d=0;d<DIRECTIONS;d++) if (opens(Array.from(heights.subarray((k*DIRECTIONS+d)*m,(k*DIRECTIONS+d+1)*m)))) count++;
    data[k]=surfOf(count);
  }
  return (x,z)=>{
    const u=Math.max(0,Math.min(cols-1.0001,x/NODE-i0)),v=Math.max(0,Math.min(rows-1.0001,z/NODE-j0)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*cols+i;
    return (data[o]*(1-a)+data[o+1]*a)*(1-b)+(data[o+cols]*(1-a)+data[o+cols+1]*a)*b;
  };
}
