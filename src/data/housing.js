// When the homes of a neighbourhood were built and what homes of such years, climate and town are made of. National table of
// census block groups (ACS 2022 5-year B25034/B25035, EIA RECS 2020 and NOAA normals, all public domain): centre, state, median
// year built, spread (years between the quartiles), shares of brick, stucco, one-storey and split-level homes. Built by
// tools/housing/homes-table.py.
// The file is read by the one-degree cell, with byte ranges; the answer at a point is the nearest group's.
import {toGeo,toWorld} from './geography.js';
import {hashPoint} from '../core/rng.js';

const RECORD=10;
let head=null,whole=null;
const cells=new Map();
let assets=null;
/** The app's assets/ directory, as the workers are told it (world.js); else the site root's. */
export const housingAssets=base=>{if (base!==assets) {assets=base;head=null;whole=null;cells.clear();}};
const url=()=>new URL('buildings/homes.bin',assets ?? new URL('/assets/',globalThis.location?.href ?? 'http://localhost/')).href;

async function bytes(from,to) {
  if (whole) return whole.subarray(from,to);
  const r=await fetch(url(),{headers:{range:`bytes=${from}-${to-1}`},signal:AbortSignal.timeout(20000)});
  if (!r.ok) throw new Error(`homes table ${r.status}`);
  const b=new Uint8Array(await r.arrayBuffer());
  // A server that ignores ranges sends the whole table: keep it.
  if (r.status===200 && b.length>to-from) {whole=b;return b.subarray(from,to);}
  return b;
}
// Head and cells serve every tile: read without the signal of the one that asked first, or a tile given up on the way would take the
// homes of all that wait with it.
function readHead() {
  return head ??= (async()=>{
    const b=await bytes(0,12),v=new DataView(b.buffer,b.byteOffset,b.byteLength),rows=v.getUint16(4,true),cols=v.getUint16(6,true);
    const o=await bytes(12,12+4*(rows*cols+1)),ov=new DataView(o.buffer,o.byteOffset,o.byteLength);
    return {rows,cols,south:v.getInt16(8,true),west:v.getInt16(10,true),start:12+4*(rows*cols+1),offset:k=>ov.getUint32(k*4,true)};
  })().catch(error=>{head=null;throw error;});
}
/** Groups of one degree cell: [{key,lat,lon,state,year,spread,brick,stucco,low,split}]. `key` names the group wherever it is read from. */
function cell(h,j,i) {
  const key=j*h.cols+i;
  if (j<0 || i<0 || j>=h.rows || i>=h.cols) return Promise.resolve([]);
  if (!cells.has(key)) cells.set(key,(async()=>{
    const a=h.offset(key),b=h.offset(key+1);
    if (b<=a) return [];
    const d=await bytes(h.start+a*RECORD,h.start+b*RECORD),v=new DataView(d.buffer,d.byteOffset,d.byteLength),out=[];
    for (let r=0;r<b-a;r++) {
      const o=r*RECORD;
      out.push({key:hashPoint(key,v.getUint32(o,true),d[o+4]),lat:h.south+j+v.getUint16(o,true)/65536,lon:h.west+i+v.getUint16(o+2,true)/65536,state:d[o+4],year:1800+d[o+5],spread:d[o+6],
        brick:d[o+7]/255,stucco:d[o+8]/255,low:(d[o+9]>>4)/15,split:(d[o+9]&15)/60});
    }
    return out;
  })().catch(error=>{cells.delete(key);throw error;}));
  return cells.get(key);
}

/** Pure: the nearest of `groups` (world metres) to x,z. */
export function nearestGroup(groups,x,z) {
  let best=null,least=Infinity;
  for (const g of groups) {const d=(g.x-x)**2+(g.z-z)**2;if (d<least) {least=d;best=g;}}
  return best;
}

// Three groups' centres (some 4,500 people) within 3 km: about 400 people a square mile, near the census's own line for an urban area.
const TOWN=3000,CROWD=3;
/** Pure: do the people round x,z live as in a town? Works and shopping streets count with the town they lie in. */
export function inTown(groups,x,z) {
  let n=0;
  for (const g of groups) if ((g.x-x)**2+(g.z-z)**2<TOWN*TOWN && ++n>=CROWD) return true;
  return false;
}

/** -> {year(x,z), spread(x,z), state(x,z), town(x,z), at(x,z)} for a box of the world, or null where the table says nothing. */
export async function housingFor([w,n,e,s],origin,signal) {
  const h=await readHead();
  signal?.throwIfAborted();
  // In the country the centre of a group lies far off: look further until every corner is nearer to a group than the look reached,
  // so that two tiles never name different groups for one house.
  for (const reach of [4000,16000,45000]) {
    const [north,west]=toGeo(w-reach,n-reach,origin),[south,east]=toGeo(e+reach,s+reach,origin);
    const jobs=[];
    for (let j=Math.floor(south)-h.south;j<=Math.floor(north)-h.south;j++) for (let i=Math.floor(west)-h.west;i<=Math.floor(east)-h.west;i++) jobs.push(cell(h,j,i));
    const groups=(await Promise.all(jobs)).flat().filter(g=>g.lat>=south && g.lat<=north && g.lon>=west && g.lon<=east).map(g=>{const [x,z]=toWorld(g.lat,g.lon,origin);return {...g,x,z};});
    const at=(x,z)=>nearestGroup(groups,x,z),near=(x,z)=>{const g=at(x,z);return g!==null && Math.hypot(g.x-x,g.z-z)<=reach;};
    if ([[w,n],[e,n],[e,s],[w,s]].every(c=>near(...c))) return {at,town:(x,z)=>inTown(groups,x,z),year:(x,z)=>at(x,z).year,spread:(x,z)=>at(x,z).spread,state:(x,z)=>at(x,z).state};
  }
  return null;
}
