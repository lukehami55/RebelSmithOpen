// What grows in a field: the USDA Cropland Data Layer (16 m classes) and its crop sequence boundaries (whole fields).
// Both are extras: the first worker to ask settles the answer for every tile, the horizon too, and a service that has not answered
// within a few seconds (PATIENCE) is settled as unknown for the moment. Unknown means ground without rows, never another crop; the tile
// says so (lost) and is made again out of sight (world/mend.js), and that waits longer (SLOW).
import {fillPolygon,makeGrid} from '../gen/vegetation/raster.js';
import * as clip from '../gen/ground/clip.js';
import {fieldOutline} from '../gen/rural/field-outline.js';
import {coarseBlocks} from '../world/feature-evidence.js';
import {UNKNOWN,agreedPhoto,locked} from './imagery-store.js';
import {compute} from './evidence-work.js';
import {sharedRead} from './requests.js';
import {decodeMvtTile,latLonToTileXY} from './upstream-geo.js';
import {SHRUBLAND,cdlCrop,evergreenShare,woodsShare} from './crop-tags.js';
import {extent,geoBounds,overlaps,toWorld} from './geography.js';
import {Keep} from './keep.js';
import {netFetch,RANK,tileGeo} from './net.js';

const CDL='https://pdi.scinet.usda.gov/image/rest/services/CDL_WM/ImageServer/exportImage';
const SEQUENCES='https://data.source.coop/fiboa/us-usda-cropland/us_usda_cropland.pmtiles',LAYER='us_usda_cropland',Z=10;
// The fields lie in an archive that is read in three or four steps one after the other, a third of a second to two seconds each (December 2026):
// with 3 s for all of them every third farm tile was made without its fields, and looked another way the next time. The laser survey of a tile takes
// longer than this limit anyway.
const BLOCK=2048,STEP=16,PATIENCE=2500,ARCHIVE=3,SLOW=6,TICK=100,REST=60000,LONGEST=4096,REACH=140;
/** Labels over a whole field: {crop, share of the field that is crop, known}. codes: one block's class at (x,z), or -1. */
export function majority(shape,code) {
  const [w,n,e,s]=shape.box,grid=makeGrid([Math.floor(w/STEP)*STEP,Math.floor(n/STEP)*STEP,Math.ceil(e/STEP)*STEP,Math.ceil(s/STEP)*STEP],STEP);
  if (!grid.size || grid.size>65536) return null;
  const mask=new Uint8Array(grid.size),votes=new Map(),orchards=new Map();
  let total=0,planted=0,pasture=0;
  fillPolygon(grid,mask,[shape.outer,...(shape.holes ?? [])],1);
  for (let k=0;k<mask.length;k++) if (mask[k]) {
    const c=code(grid.x(k%grid.width),grid.z(Math.floor(k/grid.width)));
    if (c<0) return null;
    total++;
    const crop=cdlCrop(c);
    if (crop==='pasture') {pasture++;continue;}
    if (crop==='orchard') orchards.set(c,(orchards.get(c) ?? 0)+1);
    if (crop) {planted++;votes.set(crop,(votes.get(crop) ?? 0)+1);}
  }
  if (!total) return null;
  // CDL 176 also covers native prairie. Only use it as a finish for an
  // existing field lacking a positive crop identification.
  if (!planted && pasture) return {crop:'pasture',share:pasture/total};
  const crop=[...votes].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null;
  const result={crop,share:planted/total};
  if (crop==='orchard' || crop==='vineyard') result.woodyShare=votes.get(crop)/total;
  if (crop==='orchard') result.orchardCode=[...orchards].sort((a,b)=>b[1]-a[1] || a[0]-b[0])[0][0];
  return result;
}

/**
 * A clock for how long another one keeps us waiting. Time in which this very thread was at work and could not have heard an answer hardly counts:
 * on a busy machine a deadline by the wall alone ran out over answers that had long come, and the place was made without its fields.
 */
export function waitFor(ms,ring) {
  let left=ms,last=performance.now(),timer=null;
  const tick=()=>{
    const now=performance.now();
    left-=Math.min(now-last,2*TICK);last=now;
    if (left<=0) ring();else timer=setTimeout(tick,Math.min(TICK,left));
  };
  timer=setTimeout(tick,Math.min(TICK,left));
  return ()=>clearTimeout(timer);
}
/** A deadline that counts from when a request was really sent: standing in line is not the service's fault. After one that failed the service is not waited for again for a while. */
const failed=new Map();
async function patient(service,limit,signal,work,again=false) {
  if (!again && performance.now()-(failed.get(service) ?? -REST)<REST) throw new Error(`${service} is resting`);
  const controller=new AbortController(),until=AbortSignal.any([signal,controller.signal]);
  let stop=null;
  const late=()=>controller.abort(new DOMException('No answer in time','TimeoutError')),sent=()=>{stop??=waitFor(limit,late);},end=waitFor(limit+400,late);
  // The archive reader does not always pass the signal on.
  const cut=new Promise((_,reject)=>until.addEventListener('abort',()=>reject(until.reason),{once:true}));
  try {return await Promise.race([work(until,sent),cut]);} catch (error) {
    if (!signal.aborted) failed.set(service,performance.now());
    throw error;
  } finally {stop?.();end();}
}
const index=v=>Math.floor(v/BLOCK+.5);
const nameOf=(origin,...rest)=>[origin.centerLat.toFixed(6),origin.centerLon.toFixed(6),...rest].join(',');

export class CropSource {
  constructor(map,imagery,features) {
    Object.assign(this,{map,imagery,features,pending:new Map(),archive:null});
    this.labels=new Keep('crop labels',{bytes:1e6});
    this.sequences=new Keep('crop sequences',{bytes:3e6,of:t=>t?.bytes ?? 16});
  }
  /** Class bytes of one 2048 m block, null where there are none, or UNKNOWN while the service does not answer. */
  labelBlock(i,j,origin,signal,again=false) {
    const key=nameOf(origin,i,j);
    if (this.labels.has(key)) return this.labels.get(key);
    return sharedRead(this.pending,key,signal,shared=>locked(`cdl:${key}`,shared,async()=>{
      const w=i*BLOCK-BLOCK/2,n=j*BLOCK-BLOCK/2,geo=geoBounds([w,n,w+BLOCK,n+BLOCK],origin),size=BLOCK/STEP;
      const query=new URLSearchParams({bbox:geo.join(','),bboxSR:'4326',imageSR:'4326',size:`${size},${size}`,adjustAspectRatio:'false',format:'tiff',pixelType:'U8',interpolation:'RSP_NearestNeighbor',f:'image'});
      // Kept between visits, so the name changes with the rule of readSurvey: labels stored under an older one are never read again.
      const blob=await agreedPhoto(`cdl-cells-2,${key}`,()=>patient('cdl',PATIENCE*(again?SLOW:1),shared,async(until,sent)=>{
        const load=async suffix=>{
          const r=await netFetch(`${CDL}?${query}${suffix}`,{signal:until,geo,rank:RANK.points,limit:PATIENCE*(again?SLOW:1),keep:true,elsewhere:true,sent});
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return readLabels(await r.arrayBuffer(),size);
        };
        const labels=await readSurvey(load);
        return labels?new Blob([labels]):null;
      },again),shared,()=>true);
      if (blob===UNKNOWN) return UNKNOWN;
      const data=blob?new Uint8Array(await blob.arrayBuffer()):null;
      this.labels.set(key,data);
      return data;
    }));
  }
  /** The sequence fields of one map tile, or UNKNOWN while the service does not answer. */
  sequenceTile(x,y,signal,again=false) {
    const key=`${Z},${x},${y}`;
    if (this.sequences.has(key)) return this.sequences.get(key);
    return sharedRead(this.pending,key,signal,shared=>locked(`csb:${key}`,shared,async()=>{
      const blob=await agreedPhoto(`csb,${key}`,()=>patient('csb',PATIENCE*(again?SLOW:ARCHIVE),shared,async(until,sent)=>{
        const t=await this.map.range(SEQUENCES,Z,x,y,{signal:until,rank:RANK.points,sent});
        return new Blob(t?[t.data]:[]);
      },again),shared,()=>true);
      if (blob===UNKNOWN) return UNKNOWN;
      const bytes=blob?await blob.arrayBuffer():null;
      const tile=bytes && {bytes:bytes.byteLength,features:bytes.byteLength?await compute(shared,()=>decodeMvtTile(bytes,Z,x,y,new Set([LAYER]))[LAYER] ?? []):[]};
      this.sequences.set(key,tile);
      return tile;
    }));
  }
  /** Is there farmed ground near, or a wood? Asked of the map tiles read anyway; land cover covers a field wherever it is met. */
  async cover(bounds,origin,signal) {
    const near=bounds.map((v,k)=>k<2?v-REACH:v+REACH),geo=geoBounds(near,origin);
    const {tiles}=await this.map.theme('base',geo,{signal,count(){},rank:RANK.points});
    const meets=f=>f.geo[0]<geo[3] && f.geo[2]>geo[1] && f.geo[1]<geo[2] && f.geo[3]>geo[0];
    return {farmed:tiles.some(t=>(t.land_cover ?? []).some(f=>f.tags.subtype==='crop' && meets(f)) ||
      (t.land_use ?? []).some(f=>(f.tags.subtype==='agriculture' || /^(orchard|vineyard)$/.test(f.tags.class)) && meets(f))),
    wooded:tiles.some(t=>(t.land_cover ?? []).some(f=>(f.tags.subtype==='forest' || f.tags.subtype==='shrub') && meets(f)))};
  }
  /**
   * {cdl, boundaries, coarse, lost}: labels, whole sequence fields over bounds, and the mosaic blocks the fields are read from.
   * cdl.of(field) -> {crop,share} or null where any of it is unknown. evergreen(x,z) -> the share of evergreens in the wood there, or
   * null; asked where woods or brush stand, farmed or not. scrub(x,z): is it shrubland? land(x,z): the class itself, -1 unknown. tile: {bounds,origin,vectors}.
   */
  async evidence(tile,signal,again=false) {
    const {bounds,origin,vectors:v}=tile,{farmed,wooded}=await this.cover(bounds,origin,signal);
    const none={cdl:null,land:null,evergreen:null,scrub:null,boundaries:[],whole:new Map(),coarse:new Map()};
    if (!farmed && !wooded && !v.woods?.length) return none;
    const near=bounds.map((q,k)=>q+(k<2?-64:64)),blocks=new Map(),jobs=new Map();
    let lost=false;
    const want=box=>{
      for (let j=index(box[1]);j<=index(box[3]-.01);j++) for (let i=index(box[0]);i<=index(box[2]-.01);i++) {
        const key=`${i},${j}`;
        if (jobs.has(key)) continue;
        const job=Promise.resolve(this.labelBlock(i,j,origin,signal,again)).then(data=>{if (data) blocks.set(key,data);else if (data===UNKNOWN) lost=true;});
        // Field discovery can abort before the join below. Keep the original job so a live tile still sees failures.
        job.catch(()=>{});
        jobs.set(key,job);
      }
    };
    want(near);
    const code=(x,z)=>{
      const i=index(x),j=index(z),data=blocks.get(`${i},${j}`);
      return data?data[Math.floor((z-(j-.5)*BLOCK)/STEP)*(BLOCK/STEP)+Math.floor((x-(i-.5)*BLOCK)/STEP)]:-1;
    };
    const shares=new Map(),evergreen=(x,z)=>evergreenShare(code(x,z),()=>{
      const key=`${index(x)},${index(z)}`;
      if (!shares.has(key)) shares.set(key,woodsShare(blocks.get(key)));
      return shares.get(key);
    });
    const scrub=(x,z)=>code(x,z)===SHRUBLAND;
    if (!farmed) {await Promise.all(jobs.values());return {...none,land:code,evergreen,scrub,lost};}
    const mapped=[...(v.farmland ?? []),...(v.sites ?? []).filter(s=>/^(farm|vineyard|orchard)$/.test(s.kind) && s.outer)].filter(p=>overlaps(p.box,near,20));
    const [{fields:boundaries,lost:unread},whole]=await Promise.all([this.boundaries(near,origin,signal,again),this.wholeFields(mapped,near,origin,signal)]);
    // Every block under a whole field, so that its majority is the same wherever it is asked.
    const fields=[...boundaries,...mapped,...whole.values()].filter(p=>overlaps(p.box,bounds) && p.box[2]-p.box[0]<=LONGEST && p.box[3]-p.box[1]<=LONGEST);
    for (const p of fields) want(p.box);
    const mosaic=new Map();
    for (const p of fields) for (const b of coarseBlocks(p.box)) mosaic.set(b.join(','),b);
    const [coarse]=await Promise.all([Promise.all([...mosaic.values()].map(([i,j])=>this.imagery.coarse(i,j,origin,signal).catch(()=>{signal.throwIfAborted();lost=true;return null;}))),...jobs.values()]);
    const cdl={code,of:p=>p.outer && p.box[2]-p.box[0]<=LONGEST && p.box[3]-p.box[1]<=LONGEST?majority(p,code):null};
    return {cdl,land:code,evergreen,scrub,boundaries,whole,lost:lost || unread,coarse:new Map(coarse.filter(Boolean).map(b=>[b.key,b]))};
  }
  /** Mapped fields that map tiles cut, whole: Map(id -> {outer,holes,box}). A broad zone stays as it is: its fields are read one by one. */
  async wholeFields(mapped,near,origin,signal) {
    const ids=new Set(mapped.filter(p=>p.id!=null && p.box[2]-p.box[0]<=1024 && p.box[3]-p.box[1]<=1024).map(p=>String(p.id))),out=new Map();
    if (!ids.size) return out;
    for (const [id,s] of await this.features.wholeShapes(ids,near,origin,{signal,count(){},rank:RANK.points})) {
      const [largest]=clip.toPolygons(clip.union(...s.parts.map(p=>clip.polygonRegion([p])))).sort((a,b)=>clip.areaOf([b.outer])-clip.areaOf([a.outer]));
      if (largest) {const outer=clip.fromRing(largest.outer);out.set(id,{outer,holes:largest.holes.map(clip.fromRing),box:extent(outer)});}
    }
    return out;
  }
  async boundaries(near,origin,signal,again=false) {
    const [w,s,e,n]=geoBounds(near,origin),[i0,j0]=latLonToTileXY(n,w,Z),[i1,j1]=latLonToTileXY(s,e,Z),jobs=[];
    for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) jobs.push(this.sequenceTile(i,j,signal,again));
    const out=[],seen=new Set(),tiles=await Promise.all(jobs);
    for (const tile of tiles) for (const f of tile?.features ?? []) {
      if (f.geo[0]>n || f.geo[2]<s || f.geo[1]>e || f.geo[3]<w) continue;
      const crop=cdlCrop(Number(f.tags['crop:code'])),id=String(f.tags.id);
      if (!crop || seen.has(id)) continue;
      seen.add(id);
      for (const p of f.geom) {
        const ring=r=>r.map(([lat,lon])=>toWorld(lat,lon,origin)),outer=ring(p.outer);
        const shape=fieldOutline({id:`csb-${id}`,kind:'farm',cls:crop,code:Number(f.tags['crop:code']),csb:true,outer,holes:p.holes.map(ring),box:extent(outer)},12);
        if (shape) {out.push({...shape,surveyRing:outer});break;}
      }
    }
    return {fields:out.sort((a,b)=>a.id<b.id?-1:1),lost:tiles.includes(UNKNOWN)};
  }
}
/**
 * The survey years asked, in order. Always by name: unasked, the service picks its newest year, and what that holds can change under
 * a finished release (in December 2026 the years after 2023 turned into a test pattern: 400 m squares of corn and class 254, everywhere).
 */
const YEARS=[2023,2022];
/** An empty block is no survey, nor is that pattern: where 254 (barley, then soybeans) really grows, 4 km2 holds roads, woods or grass too. */
const PATTERN=new Set([0,1,254]);
export const isSurvey=labels=>labels.some(Boolean) && !(labels.includes(254) && labels.every(c=>PATTERN.has(c)));
/** The labels of the first year that has any here, or null: unknown, so ground without rows. load(suffix) reads one year, inside one deadline. */
export async function readSurvey(load) {
  for (const year of YEARS) {
    const labels=await load('&time='+Date.UTC(year,0,1));
    if (isSurvey(labels)) return labels;
  }
  return null;
}

async function readLabels(body,size) {
  const {fromArrayBuffer}=await import('geotiff'),img=await (await fromArrayBuffer(body)).getImage();
  if (img.getSamplesPerPixel()!==1 || img.getWidth()!==size || img.getHeight()!==size) throw new Error('not a label picture');
  return img.readRasters({interleave:true,samples:[0]});
}
