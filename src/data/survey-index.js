// Where the files of the national 1 m elevation surveys lie: assets/ground/surveys-<date>.json, made by tools/elevation/surveys.mjs from the
// list of the files themselves. The service that would say it (tnmaccess.nationalmap.gov) takes a second on a good day and half a minute or
// an error on a bad one, and every first tile stood behind it. A survey published since is not in the list until that is made again: there
// the ground comes from the one before, or from the mosaic (elevation-blocks.js), a few centimetres different.
import proj4 from 'proj4';
import {netFetch,RANK} from './net.js';

const FILE='ground/surveys-261225.json',CELL=10000;
let assets=null,held=null;
/** The app's assets/ directory, as the workers are told it (world/worker.js). */
export const surveyAssets=base=>{assets=base;};

const utm=new Map();
const toZone=(zone,lon,lat)=>{
  if (!utm.has(zone)) utm.set(zone,proj4('EPSG:4326',`+proj=utm +zone=${zone} +datum=NAD83 +units=m +no_defs`));
  return utm.get(zone).forward([lon,lat]);
};

export class SurveyIndex {
  constructor({source,surveys}) {
    this.source=source;
    this.zones=new Map();
    for (const [project,kind,zone,x0,y0,wide,cells] of surveys) {
      const bits=Uint8Array.from(atob(cells),c=>c.charCodeAt(0));
      if (!this.zones.has(zone)) this.zones.set(zone,[]);
      this.zones.get(zone).push({project,kind,x0,y0,wide,bits});
    }
  }
  /** Addresses of the files whose 10 km cells touch a box in degrees. */
  over([w,s,e,n]) {
    const out=[],own=Math.floor((w+180)/6)+1,last=Math.floor((e+180)/6)+1;
    // A survey keeps to one zone a little way into the next.
    for (let zone=own-1;zone<=last+1;zone++) {
      const list=this.zones.get(zone);
      if (!list) continue;
      const at=[];
      for (const lon of [w,(w+e)/2,e]) for (const lat of [s,(s+n)/2,n]) at.push(toZone(zone,lon,lat));
      // A cell is named by its west edge and its north edge.
      const [x0,x1]=[Math.min,Math.max].map(f=>Math.floor(f(...at.map(p=>p[0]))/CELL)),[y0,y1]=[Math.min,Math.max].map(f=>Math.floor(f(...at.map(p=>p[1]))/CELL)+1);
      for (const k of list) for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) {
        const i=(y-k.y0)*k.wide+x-k.x0;
        if (x<k.x0 || x>=k.x0+k.wide || y<k.y0 || !(k.bits[i>>3]>>(i&7)&1)) continue;
        out.push(`${this.source}${k.project}/TIFF/USGS_${k.kind}_x${x}y${y}_${k.project}.tif`);
      }
    }
    return out;
  }
}

/** The list, read once. Throws when it cannot be read: which surveys there are is then unknown. */
export function surveyIndex(signal) {
  signal?.throwIfAborted();
  return held ??= netFetch(new URL(FILE,assets ?? new URL('/assets/',globalThis.location?.href ?? 'http://localhost/')).href,{rank:RANK.ground,limit:20000,keep:true,whole:true}).then(async r=>{
    if (!r.ok) throw new Error(`list of surveys HTTP ${r.status}`);
    return new SurveyIndex(await r.json());
  }).catch(error=>{held=null;throw error;});
}
