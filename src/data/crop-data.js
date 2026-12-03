// Numeric USDA Cropland Data Layer classes. No colourized pixels are interpreted as labels.
import {PMTiles} from 'pmtiles';
import {decodeMvtTile,latLonToTileXY} from './upstream-geo.js';
import {geoBounds,extent,toWorld,overlaps} from './geography.js';

const CDL='https://pdi.scinet.usda.gov/image/rest/services/CDL_WM/ImageServer/exportImage';
const groups={
  corn:[1,12,13],soybean:[5],cotton:[2],sorghum:[4],grain:[21,22,23,24,25,27,28,29,30,39,205],
  hay:[36,37],bare:[61],vegetable:[42,43,46,47,48,49,50,51,52,53,54,57,206,207,208,209,213,214,216,219,221,222,227,229,243,244,245,246],
  orchard:[66,67,68,71,72,74,75,76,77,204,210,211,212,215,217,218,220,223],vineyard:[69],
};
const classes=new Map(Object.entries(groups).flatMap(([name,codes])=>codes.map(c=>[c,name])));
export const cdlCrop=code=>classes.get(code) ?? null;
export function cropTag(tags={},raw={}) {
  const crop=String(raw.crop ?? tags.crop ?? raw.produce ?? tags.produce ?? '').toLowerCase();
  for (const [kind,pattern] of Object.entries({corn:/maize|corn|zea mays/,soybean:/soy/,grain:/wheat|barley|cereal|grain|oats|rye/,cotton:/cotton/,sorghum:/sorghum|milo/,hay:/hay|alfalfa/,vegetable:/vegetable|lettuce|cabbage|carrot|onion|potato|tomato/,vineyard:/grape/,orchard:/almond|walnut|apple|peach|citrus|olive|pecan/,plasticulture:/plasticulture/})) if (pattern.test(crop)) return kind;
  return [raw.landuse,tags.class,tags.subtype].some(value=>/^(farm|farmland|cropland|agriculture)$/.test(value ?? ''))?'farmland':null;
}

/** Starts with the map. The deadline covers the optional service and its small TIFF decode. */
function agricultural(tile) {
  const {vectors:v,bounds}=tile;
  const mapped=v.sites?.some(p=>['farm','orchard','vineyard'].includes(p.kind));
  if (mapped || v.farmland?.length) return true;
  if (!v.nearBuildings || v.nearBuildings.length>5 || v.golf?.length || v.zones?.length) return false;
  if (v.sites?.some(p=>['airport','air','cemetery'].includes(p.kind))) return false;
  return !v.woods?.some(p=>p.box[0]<=bounds[0] && p.box[2]>=bounds[2] && p.box[1]<=bounds[1] && p.box[3]>=bounds[3]);
}
export async function readCdl(tile,signal) {
  if (!agricultural(tile)) return null;
  const {bounds,origin}=tile;
  const box=bounds.map((v,i)=>v+(i<2?-64:64)),cols=Math.ceil((box[2]-box[0])/12),rows=Math.ceil((box[3]-box[1])/12);
  const query=new URLSearchParams({bbox:geoBounds(box,origin).join(','),bboxSR:'4326',imageSR:'4326',size:cols+','+rows,adjustAspectRatio:'false',format:'tiff',pixelType:'U8',interpolation:'RSP_NearestNeighbor',f:'image'});
  const deadline=AbortSignal.any([signal,AbortSignal.timeout(1900)]);
  try {
    const [response,{fromArrayBuffer}]=await Promise.all([fetch(CDL+'?'+query,{signal:deadline}),import('geotiff')]);
    if (!response.ok) return null;
    const img=await (await fromArrayBuffer(await response.arrayBuffer())).getImage();
    if (img.getSamplesPerPixel()!==1 || img.getWidth()!==cols || img.getHeight()!==rows) return null;
    const data=await img.readRasters({interleave:true,samples:[0],signal:deadline});
    return (x,z)=>{
      const i=Math.floor((x-box[0])*cols/(box[2]-box[0])),j=Math.floor((z-box[1])*rows/(box[3]-box[1]));
      return i>=0 && i<cols && j>=0 && j<rows?cdlCrop(data[j*cols+i]):null;
    };
  } catch {signal.throwIfAborted();return null;}
}

// USDA crop sequence boundaries distributed as public MVT by fiboa. Read whole field shapes
// at their native zoom where the street map lacks parcels. Each worker shares nearby map reads.
const archive=new PMTiles('https://data.source.coop/fiboa/us-usda-cropland/us_usda_cropland.pmtiles');
const fieldTiles=new Map(),layer='us_usda_cropland',Z=10;
async function fieldTile(i,j) {
  const key=i+','+j;
  if (fieldTiles.has(key)) return fieldTiles.get(key);
  const task=archive.getZxy(Z,i,j,AbortSignal.timeout(2400)).then(t=>{
    if (!t) return [];
    const features=decodeMvtTile(t.data,Z,i,j,new Set([layer]))[layer] ?? [];
    return features.flatMap(f=>f.geom.map(p=>({id:f.tags.id,crop:cdlCrop(Number(f.tags['crop:code'])),...p,box:extent(p.outer)})));
  }).catch(()=>{fieldTiles.delete(key);return [];});
  if (fieldTiles.size>=5) fieldTiles.delete(fieldTiles.keys().next().value);
  fieldTiles.set(key,task);return task;
}
export async function fieldBoundaries(tile,signal) {
  if (!agricultural(tile) || tile.vectors.sites?.some(s=>['orchard','vineyard'].includes(s.kind) || s.cls==='farmland')) return [];
  const box=tile.bounds.map((v,i)=>v+(i<2?-64:64)),[w,s,e,n]=geoBounds(box,tile.origin),[i0,j0]=latLonToTileXY(n,w,Z),[i1,j1]=latLonToTileXY(s,e,Z),jobs=[];
  for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) jobs.push(fieldTile(i,j));
  const all=(await Promise.all(jobs)).flat(),out=[],seen=new Set();
  for (const p of all) {
    if (!p.crop || seen.has(p.id) || !overlaps(p.box,[s,w,n,e])) continue;
    const project=r=>r.map(([lat,lon])=>toWorld(lat,lon,tile.origin)),outer=project(p.outer);
    out.push({id:'csb-'+p.id,kind:'farm',cls:p.crop,csb:true,outer,holes:p.holes.map(project),box:extent(outer)});
    seen.add(p.id);
  }
  signal.throwIfAborted();return out;
}
export async function ruralEvidence(tile,signal) {
  // Do not delay the game for a stalled PMTiles header (separate from the tile read).
  let timer;
  const deadline=new Promise(r=>{timer=setTimeout(()=>r([]),2100);});
  try {return await Promise.all([readCdl(tile,signal),Promise.race([fieldBoundaries(tile,signal),deadline])]);}
  finally {clearTimeout(timer);}
}
