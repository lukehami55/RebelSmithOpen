// Numeric USDA Cropland Data Layer classes. No colourized pixels are interpreted as labels.
import {photoFields,fieldOutline} from '../gen/rural/photo-parcels.js';
import {MapSource} from './sources.js';
import {fillPolygon,makeGrid} from '../gen/vegetation/raster.js';
import {insideShape} from '../gen/recreation/geometry.js';
import {sharedRead} from './requests.js';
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
  if(!v.nearBuildings)return false;
  if(tile.horizon){
    const tiles=(bounds[2]-bounds[0])*(bounds[3]-bounds[1])/(256*256);
    return v.nearBuildings.length<tiles*5;
  }
  if (v.nearBuildings.length>5 || v.golf?.length || v.zones?.length) return false;
  if (v.sites?.some(p=>['airport','air','cemetery'].includes(p.kind))) return false;
  return !v.woods?.some(p=>p.box[0]<=bounds[0] && p.box[2]>=bounds[2] && p.box[1]<=bounds[1] && p.box[3]>=bounds[3]);
}
// The same service pixels must be sampled on both sides of a game tile.
const cdlBlocks=new Map(),pending=new Map(),BLOCK=2048,STEP=16;
async function labelBlock(i,j,origin,signal) {
  const k=[origin.centerLat,origin.centerLon,i,j].join(',');
  if (cdlBlocks.has(k)) return cdlBlocks.get(k);
  return sharedRead(pending,k,signal,async signal=>{
    const w=i*BLOCK-BLOCK/2,n=j*BLOCK-BLOCK/2,box=[w,n,w+BLOCK,n+BLOCK],cols=BLOCK/STEP,rows=cols;
    const query=new URLSearchParams({bbox:geoBounds(box,origin).join(','),bboxSR:'4326',imageSR:'4326',size:cols+','+rows,adjustAspectRatio:'false',format:'tiff',pixelType:'U8',interpolation:'RSP_NearestNeighbor',f:'image'});
    const deadline=AbortSignal.any([signal,AbortSignal.timeout(7000)]);
    try {
      const [response,{fromArrayBuffer}]=await Promise.all([fetch(CDL+'?'+query,{signal:deadline}),import('geotiff')]);
      if (!response.ok) return null;
      const img=await (await fromArrayBuffer(await response.arrayBuffer())).getImage();
      if (img.getSamplesPerPixel()!==1 || img.getWidth()!==cols || img.getHeight()!==rows) return null;
      const data=await img.readRasters({interleave:true,samples:[0],signal:deadline});
      if (cdlBlocks.size>=48) cdlBlocks.delete(cdlBlocks.keys().next().value);
      cdlBlocks.set(k,data);
      return data;
    } catch {signal.throwIfAborted();return null;}
  });
}
const photoParcels=new WeakMap(),pendingPhotos=new Map();
const surveyMap=new MapSource(()=>{});
async function surveyBarriers(box,origin,signal) {
  const geo=geoBounds(box,origin),context={signal,count(){}},ways=[],water=[];
  const [transport,base]=await Promise.all(['transportation','base'].map(theme=>surveyMap.theme(theme,geo,context)));
  if(transport.errors.length||base.errors.length)throw Error('Incomplete field boundary evidence');
  const project=ring=>ring.map(([lat,lon])=>toWorld(lat,lon,origin));
  for(const tile of transport.tiles)for(const f of tile.segment??[]){
    if(f.type!==2)continue;
    for(const line of f.geom)ways.push({points:project(line),width:3});
  }
  for(const tile of base.tiles)for(const f of tile.water??[]){
    if(f.type===3)for(const p of f.geom)water.push({outer:project(p.outer),holes:p.holes.map(project)});
    if(f.type===2)for(const line of f.geom)ways.push({points:project(line),width:3});
  }
  return {ways,water};
}
async function photoSurvey(data,i,j,origin,signal) {
  if(photoParcels.has(data))return photoParcels.get(data);
  let crops=0;for(let k=0;k<data.length;k+=4)if(cdlCrop(data[k]))crops++;
  if(crops<24 || typeof OffscreenCanvas==='undefined'){photoParcels.set(data,[]);return [];}
  return sharedRead(pendingPhotos,data,signal,async shared=>{
    const key=[origin.centerLat,origin.centerLon,i,j].join(','),url='https://fields.invalid/'+key;
    const resolve=async()=>{
      const store=await globalThis.caches?.open('rebelsmith-fields-1').catch(()=>null);
      const held=await store?.match(url).catch(()=>null);
      if(held && Number(held.headers.get('expires-at'))>Date.now())return held.json();
      const plots=await surveyBlock(data,i,j,origin,shared);
      if(store){
        // Neighbours also share a temporary miss while optional imagery is down.
        const expires=Date.now()+(plots?86400000:300000);
        await store.put(url,new Response(JSON.stringify(plots??[]),{headers:{'expires-at':String(expires)}})).catch(()=>{});
        const keys=await store.keys();if(keys.length>256)await store.delete(keys[0]);
      }
      return plots??[];
    };
    const plots=globalThis.navigator?.locks?await navigator.locks.request('field:'+key,{signal:shared},resolve):await resolve();
    photoParcels.set(data,plots);return plots;
  });
}
async function surveyBlock(data,i,j,origin,shared) {
  const x=(i-.5)*BLOCK,z=(j-.5)*BLOCK,box=[x,z,x+BLOCK,z+BLOCK],size=512;
  const q=new URLSearchParams({bbox:geoBounds(box,origin).join(','),bboxSR:'4326',imageSR:'4326',size:size+','+size,
    format:'jpg',adjustAspectRatio:'false',interpolation:'RSP_BilinearInterpolation',f:'image',compressionQuality:'90'});
  try{
    const deadline=AbortSignal.any([shared,AbortSignal.timeout(7000)]);
    const [r,barriers]=await Promise.all([fetch('https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?'+q,{signal:deadline}),surveyBarriers(box,origin,deadline)]);
    if(!r.ok)return null;
    const img=await createImageBitmap(await r.blob()),ctx=new OffscreenCanvas(size,size).getContext('2d');
    ctx.drawImage(img,0,0,size,size);img.close();
    return photoFields(ctx.getImageData(0,0,size,size).data,size,box,data,cdlCrop,barriers);
  }catch{shared.throwIfAborted();return null;}
}
export async function readCdl(tile,signal,sequences=[]) {
  if (!agricultural(tile)) return null;
  const blocks=new Map(),jobs=new Map(),index=x=>Math.floor(x/BLOCK+.5);
  const visit=(box,fn)=>{
    for(let j=index(box[1]);j<=index(box[3]);j++)for(let i=index(box[0]);i<=index(box[2]);i++)fn(i,j,i+','+j);
  };
  const request=(i,j,k)=>{
    if(!jobs.has(k))jobs.set(k,labelBlock(i,j,tile.origin,signal).then(data=>{if(data)blocks.set(k,data);}));
  };
  visit(tile.bounds.map((v,k)=>v+(k<2?-64:64)),request);
  // Survey every block touched by a complete parcel, including those outside
  // this owner's bounds. Limit broad land-use zones to the normal tile read.
  const [sequenceFields]=await Promise.all([sequences,Promise.all(jobs.values())]);
  const fields=[...sequenceFields,...(tile.vectors.farmland??[]),...(tile.vectors.sites??[]).filter(s=>['farm','vineyard','orchard'].includes(s.kind))];
  const whole=p=>p.outer && p.box[2]-p.box[0]<=4096 && p.box[3]-p.box[1]<=4096;
  for(const p of fields)if(whole(p) && overlaps(p.box,tile.bounds))visit(p.box,request);
  await Promise.all(jobs.values());
  if (!blocks.size) return null;
  const key=(x,z,i,j)=>Math.floor((z-(j-.5)*BLOCK)/STEP)*(BLOCK/STEP)+Math.floor((x-(i-.5)*BLOCK)/STEP);
  const sample=(x,z)=>{
    const i=index(x),j=index(z),data=blocks.get(i+','+j);
    return data?cdlCrop(data[key(x,z,i,j)]):null;
  };
  // Count source pixels across the whole field. If a worker lacks a block,
  // leave the nominal mapped class in charge on every worker for this field.
  sample.majority=shape=>{
    const [w,n,e,s]=shape.box;
    const grid=makeGrid([Math.floor(w/STEP)*STEP,Math.floor(n/STEP)*STEP,Math.ceil(e/STEP)*STEP,Math.ceil(s/STEP)*STEP],STEP);
    if(!grid.size || grid.size>65536)return null;
    const mask=new Uint8Array(grid.size),votes=new Map();
    fillPolygon(grid,mask,[shape.outer,...(shape.holes??[])],1);
    for(let k=0;k<mask.length;k++)if(mask[k]){
      const crop=sample(grid.x(k%grid.width),grid.z(Math.floor(k/grid.width)));
      if(crop)votes.set(crop,(votes.get(crop)??0)+1);
    }
    return [...votes].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0];
  };
  sample.covers=p=>{
    if(!whole(p))return false;
    let covered=true;visit(p.box,(i,j,k)=>{if(!blocks.has(k))covered=false;});
    return covered;
  };
  const surveys=await Promise.all([...blocks].map(([k,data])=>{
    const [i,j]=k.split(',').map(Number);
    return photoSurvey(data,i,j,tile.origin,signal);
  }));
  sample.photoFields=surveys.flat().sort((a,b)=>a.id.localeCompare(b.id));
  const seasons=new Map(),parcelKey=p=>p.id+'|'+p.box.join(',');
  const woody=fields.filter(p=>p.outer && overlaps(p.box,tile.bounds) &&
    ['vineyard','orchard'].includes(cropTag(p.tags,p.raw)??(p.kind==='farm'?p.cls:p.kind)));
  await Promise.all(woody.map(async p=>{
    const survey=p.surveyChroma!=null?p:await parcelChroma(p,tile.origin,signal);
    seasons.set(parcelKey(p),survey?.surveyChroma??null);
  }));
  sample.season=p=>seasons.get(parcelKey(p));
  return sample;
}

// USDA crop sequence boundaries distributed as public MVT by fiboa. Read whole field shapes
// at their native zoom where the street map lacks parcels. Each worker shares nearby map reads.
const archive=new PMTiles('https://data.source.coop/fiboa/us-usda-cropland/us_usda_cropland.pmtiles');
const fieldTiles=new Map(),layer='us_usda_cropland',Z=10;
async function fieldTile(i,j) {
  const key=i+','+j;
  if (fieldTiles.has(key)) return fieldTiles.get(key);
  const task=archive.getZxy(Z,i,j,AbortSignal.timeout(7500)).then(t=>{
    if (!t) return [];
    const features=decodeMvtTile(t.data,Z,i,j,new Set([layer]))[layer] ?? [];
    return features.flatMap(f=>f.geom.map(p=>({id:f.tags.id,crop:cdlCrop(Number(f.tags['crop:code'])),...p,box:extent(p.outer)})));
  }).catch(()=>{fieldTiles.delete(key);return [];});
  if (fieldTiles.size>=5) fieldTiles.delete(fieldTiles.keys().next().value);
  fieldTiles.set(key,task);return task;
}
// An oversized sequence parcel can span more image blocks than any one worker
// loads. One north-up survey over its complete bounds gives all owners the same
// seasonal colour, even at opposite corners. Retain only the two medians.
const surveyCache=new Map(),pendingSurveys=new Map();
async function parcelChroma(p,origin,signal) {
  const bbox=geoBounds(p.box,origin).join(','),key=p.id+'|'+bbox;
  if(surveyCache.has(key))return surveyCache.get(key);
  if(typeof OffscreenCanvas==='undefined')return null;
  return sharedRead(pendingSurveys,key,signal,async shared=>{
    const size=48,q=new URLSearchParams({bbox,bboxSR:'4326',imageSR:'4326',size:size+','+size,
      format:'jpg',adjustAspectRatio:'false',interpolation:'RSP_BilinearInterpolation',f:'image'});
    try{
      const r=await fetch('https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?'+q,
        {signal:AbortSignal.any([shared,AbortSignal.timeout(4000)])});
      if(!r.ok)return null;
      const bmp=await createImageBitmap(await r.blob()),ctx=new OffscreenCanvas(size,size).getContext('2d');
      ctx.drawImage(bmp,0,0,size,size);bmp.close();
      const bytes=ctx.getImageData(0,0,size,size).data,values=[],tones=[];
      for(let j=1;j<size;j+=2)for(let i=1;i<size;i+=2){
        const k=(j*size+i)*4,r=bytes[k],g=bytes[k+1];
        if(r+g<18||r+g>495)continue;
        const x=p.box[0]+(i+.5)*(p.box[2]-p.box[0])/size,z=p.box[1]+(j+.5)*(p.box[3]-p.box[1])/size;
        if(insideShape(x,z,p)){values.push((g-r)/(g+r+1));tones.push(g);}
      }
      if(!values.length)return null;
      const median={surveyChroma:values.sort((a,b)=>a-b)[values.length>>1],surveyGreen:tones.sort((a,b)=>a-b)[tones.length>>1]};
      if(surveyCache.size>=192)surveyCache.delete(surveyCache.keys().next().value);
      surveyCache.set(key,median);return median;
    }catch{shared.throwIfAborted();return null;}
  });
}
export async function fieldBoundaries(tile,signal) {
  if (!agricultural(tile)) return [];
  const box=tile.bounds.map((v,i)=>v+(i<2?-64:64)),[w,s,e,n]=geoBounds(box,tile.origin),[i0,j0]=latLonToTileXY(n,w,Z),[i1,j1]=latLonToTileXY(s,e,Z),jobs=[];
  for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) jobs.push(fieldTile(i,j));
  const all=(await Promise.all(jobs)).flat(),out=[],seen=new Set();
  for (const p of all) {
    if (!p.crop || seen.has(p.id) || !overlaps(p.box,[s,w,n,e])) continue;
    const project=r=>r.map(([lat,lon])=>toWorld(lat,lon,tile.origin)),outer=project(p.outer);
    const shape=fieldOutline({id:'csb-'+p.id,kind:'farm',cls:p.crop,csb:true,outer,holes:p.holes.map(project),box:extent(outer)},12);
    if(shape)out.push({...shape,surveyRing:outer});
    seen.add(p.id);
  }
  await Promise.all(out.filter(p=>p.cls!=='bare' && Math.max(p.box[2]-p.box[0],p.box[3]-p.box[1])>512)
    .map(async p=>{Object.assign(p,await parcelChroma(p,tile.origin,signal));}));
  signal.throwIfAborted();return out;
}
export async function ruralEvidence(tile,signal) {
  // Do not delay the game for a stalled PMTiles header (separate from the tile read).
  let timer;
  const deadline=new Promise(r=>{timer=setTimeout(()=>r([]),7800);});
  try {
    const fields=Promise.race([fieldBoundaries(tile,signal),deadline]);
    return await Promise.all([readCdl(tile,signal,fields),fields]);
  }
  finally {clearTimeout(timer);}
}
