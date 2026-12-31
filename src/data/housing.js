// When the homes of a neighbourhood were built and what homes of such years, climate and town are made of. National table of
// census block groups (ACS 2022 5-year B25034/B25035, EIA RECS 2020 and NOAA normals, all public domain): centre, state, median
// year built, spread (years between the quartiles), shares of brick, stucco, one-storey and split-level homes. Built by
// tools/housing/homes-table.py.
// In the same file, for halls of universities: a point in each and when it was built (tools/housing/halls/).
// The file is read by the one-degree cell, with byte ranges; the answer at a point is the nearest group's.
import {toGeo,toWorld} from './geography.js';
import {hashPoint} from '../core/rng.js';
import {netFetch,RANK} from './net.js';
import {currentVisit} from './imagery-store.js';
import {inTime} from './late.js';
import {inside} from '../gen/buildings/poly.js';

const RECORD=10,HALL=5;
let head=null,whole=null;
const cells=new Map(),halls=new Map();
let assets=null;
/** The app's assets/ directory, as the workers are told it (world.js); else the site root's. */
export const housingAssets=base=>{parted=-Infinity;if (base!==assets) {assets=base;head=null;whole=null;since=null;cells.clear();halls.clear();}};
// Named by its contents (housing.test.js holds it to them), so that what a visit has read of it can be kept for the next.
export const EDITION='4688a645';
const url=()=>new URL(`buildings/homes.bin?${EDITION}`,assets ?? new URL('/assets/',globalThis.location?.href ?? 'http://localhost/')).href;

// Every house takes its kind, walls and front from this table, so a street made without it is another street. It is asked for until it
// comes, a little more rarely each time; how long a tile waits for it is the tile's matter (homesIn).
const RESTS=[600,1500,3000,6000,12000,30000],LIMIT=15000;
let since=null; // when it was asked for something that nothing has answered yet
async function bytes(from,to) {
  for (let n=0,own=assets;;n++) {
    if (whole) return whole.subarray(from,to);
    since ??= performance.now();
    try {
      // Through the network worker: it is never at work on a tile, asks once for all the others and keeps the answer.
      const r=await netFetch(url(),{headers:{range:`bytes=${from}-${to-1}`},rank:RANK.streets,limit:LIMIT*2**Math.min(n,2),keep:true,whole:true});
      if (!r.ok) throw new Error(`homes table ${r.status}`);
      const b=new Uint8Array(await r.arrayBuffer());
      if (b.length<to-from) throw new Error('homes table cut short');
      since=null;
      // A server that ignores ranges sends the whole table: keep it.
      if (r.status===200 && b.length>to-from) {whole=b;return b.subarray(from,to);}
      return b;
    } catch (error) {
      if (own!==assets) throw error;
      await rest(RESTS[Math.min(n,RESTS.length-1)]);
      if (own!==assets) throw error;
    }
  }
}
const rest=ms=>new Promise(done=>{setTimeout(done,ms);});
// Head and cells serve every tile: read without the signal of the one that asked first, or a tile given up on the way would take the
// homes of all that wait with it.
function readHead() {
  return head ??= (async()=>{
    const b=await bytes(0,12),v=new DataView(b.buffer,b.byteOffset,b.byteLength),rows=v.getUint16(4,true),cols=v.getUint16(6,true);
    const n=rows*cols+1,start=12+8*n,o=await bytes(12,start),ov=new DataView(o.buffer,o.byteOffset,o.byteLength),offset=k=>ov.getUint32(k*4,true);
    return {rows,cols,south:v.getInt16(8,true),west:v.getInt16(10,true),start,offset,halls:start+offset(n-1)*RECORD,hall:k=>offset(n+k)};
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

/** The halls of one degree cell: [{lat,lon,age,sure}]. */
function hallsOf(h,j,i) {
  const key=j*h.cols+i;
  if (j<0 || i<0 || j>=h.rows || i>=h.cols) return Promise.resolve([]);
  if (!halls.has(key)) halls.set(key,(async()=>{
    const a=h.hall(key),b=h.hall(key+1),out=[];
    if (b<=a) return out;
    const d=await bytes(h.halls+a*HALL,h.halls+b*HALL),v=new DataView(d.buffer,d.byteOffset,d.byteLength);
    for (let o=0;o<d.length;o+=HALL) out.push({lat:h.south+j+v.getUint16(o,true)/65536,lon:h.west+i+v.getUint16(o+2,true)/65536,age:['old','mid','new'][d[o+4]>>6],sure:(d[o+4]&63)/63});
    return out;
  })().catch(error=>{halls.delete(key);throw error;}));
  return halls.get(key);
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

/** -> {year(x,z), spread(x,z), state(x,z), town(x,z), at(x,z), hall(ring): {age, sure} of the hall with that outline, or null} for a box of the world, or null where the table says nothing. It comes when the table does. */
export async function housingFor([w,n,e,s],origin,signal) {
  const h=await readHead();
  signal?.throwIfAborted();
  // A hall that reaches into the box may have its point well outside it.
  const [north,west]=toGeo(w-300,n-300,origin),[south,east]=toGeo(e+300,s+300,origin),near=[];
  for (let j=Math.floor(south)-h.south;j<=Math.floor(north)-h.south;j++) for (let i=Math.floor(west)-h.west;i<=Math.floor(east)-h.west;i++) near.push(hallsOf(h,j,i));
  const known=Promise.all(near);
  known.catch(()=>{});
  const dated=async()=>(await known).flat().filter(q=>q.lat>=south && q.lat<=north && q.lon>=west && q.lon<=east).map(q=>{const [x,z]=toWorld(q.lat,q.lon,origin);return {x,z,age:q.age,sure:q.sure};});
  // In the country the centre of a group lies far off: look further until every corner is nearer to a group than the look reached,
  // so that two tiles never name different groups for one house.
  for (const reach of [4000,16000,45000]) {
    const [north,west]=toGeo(w-reach,n-reach,origin),[south,east]=toGeo(e+reach,s+reach,origin);
    const jobs=[];
    for (let j=Math.floor(south)-h.south;j<=Math.floor(north)-h.south;j++) for (let i=Math.floor(west)-h.west;i<=Math.floor(east)-h.west;i++) jobs.push(cell(h,j,i));
    const groups=(await Promise.all(jobs)).flat().filter(g=>g.lat>=south && g.lat<=north && g.lon>=west && g.lon<=east).map(g=>{const [x,z]=toWorld(g.lat,g.lon,origin);return {...g,x,z};});
    const at=(x,z)=>nearestGroup(groups,x,z),near=(x,z)=>{const g=at(x,z);return g!==null && Math.hypot(g.x-x,g.z-z)<=reach;};
    if (![[w,n],[e,n],[e,s],[w,s]].every(c=>near(...c))) continue;
    const halls=await dated(),hall=ring=>{const q=halls.find(q=>inside(q.x,q.z,ring));return q?{age:q.age,sure:q.sure}:null;};
    return {at,hall,town:(x,z)=>inTown(groups,x,z),year:(x,z)=>at(x,z).year,spread:(x,z)=>at(x,z).spread,state:(x,z)=>at(x,z).state};
  }
  return null;
}

// How long the table may be silent before ground is made without it, ms: where someone is about to be, and far off, where the tile can wait
// (not for ever: a country that ends at four hundred metres is worse than one of other houses).
const NEAR=20000,FAR=90000;
// Once a tile near the player has been made without, those beside it are too for so long, in every worker: one street, one answer. All of
// them say so (tile.degraded) and are made again out of sight.
const ALIKE=20000;
let parted=-Infinity;
const line=globalThis.BroadcastChannel?new BroadcastChannel('rebelsmith-homes'):null;
line?.unref?.();
line?.addEventListener('message',({data})=>{if (data===currentVisit()) parted=performance.now();});
/**
 * The homes a tile is made with: what `job` (housingFor) brings, or an error once they are worth no more waiting. To be asked when all
 * else the tile needs is there. near(): must the ground stand soon? again: the tile stands already, made without
 * (or it is far country, and no street goes by it).
 */
export async function homesIn(job,signal,{near=()=>true,again=false}={}) {
  const alone=()=>!again && performance.now()-parted<ALIKE && near();
  let over=0;
  return inTime(job,signal,{name:'homes table',enough(beats,came) {
    if (alone()) return true;
    if (came) return false;
    // Three beats running.
    over=since!==null && performance.now()-since>(again || near()?NEAR:FAR)?over+1:0;
    if (over<3) return false;
    if (!again && near()) {parted=performance.now();line?.postMessage(currentVisit());}
    return true;
  }});
}
