import {compute} from './evidence-work.js';
import {fromCustomClient,getDecoder} from 'geotiff';
import './lzw.js';
import {sharedRead} from './requests.js';
import proj4 from 'proj4';
import {canonicalBoxes,geoBounds,toGeo,wrapLongitude} from './geography.js';
import {readElevationExport} from './elevation-export.js';
import {elevationBytes,elevationRange,rangeReadQueue} from './elevation-range.js';
import {chooseElevation} from './elevation-selection.js';
import {surveyIndex} from './survey-index.js';
import {albers6350,publishedSeamlessTile,seamlessPrefixes} from './seamless-dem.js';

const NATIONAL_MAP = 'https://tnmaccess.nationalmap.gov/api/v1/products';
const HOST = 'https://prd-tnm.s3.amazonaws.com';
const BUCKET = HOST+'/StagedProducts/Elevation';

function elevationOptions(bbox) {
  const [west,south,east,north] = bbox;
  const areas = new Set();
  for (const lon of [west,east]) for (const lat of [south,north]) {
    const y = Math.floor(lat) + 1;
    const x = Math.floor(lon);
    areas.add(`${y >= 0 ? 'n':'s'}${String(Math.abs(y)).padStart(2,'0')}${x < 0 ? 'w':'e'}${String(Math.abs(x)).padStart(3,'0')}`);
  }
  return [...areas];
}

// Which ground a file read is for; the file reader passes only a signal along.
const places=new WeakMap();
/** Says which ground (degrees) the reads under this signal are for, so that the network worker puts the nearest first. */
export const readsFor=(signal,geo)=>{places.set(signal,geo);};
function boxOf(coordinates) {
  let w=Infinity,s=Infinity,e=-Infinity,n=-Infinity;
  for (let i=0;i<coordinates.length;i+=2) {w=Math.min(w,coordinates[i]);e=Math.max(e,coordinates[i]);s=Math.min(s,coordinates[i+1]);n=Math.max(n,coordinates[i+1]);}
  return [w,s,e,n];
}

/** Files of the 1 m survey by the year they were flown, newest first: it ends their name (.._D22.tif, .._2015.tif). */
export const surveyOrder=urls=>{
  const year=u=>{const y=+(/_[A-Z]?(\d{2}|\d{4})\.tif$/.exec(u)?.[1] ?? 0);return y && y<100?2000+y:y;},name=u=>u.slice(u.lastIndexOf('/')+1);
  return [...urls].sort((a,b)=>year(b)-year(a) || (name(a)<name(b)?-1:1));
};

/** proj4 from degrees to a survey file's own metres, undefined where the file is in degrees. */
export function projectionOf(keys) {
  const code = keys?.ProjectedCSTypeGeoKey ?? 4326;
  if (code === 4326) return undefined;
  const alaskaAlbers='+proj=aea +lat_0=50 +lon_0=-154 +lat_1=55 +lat_2=65 +datum=NAD83 +units=m +no_defs';
  const datum = code >= 26901 && code <= 26923 ? 'NAD83' : code >= 32601 && code <= 32660 ? 'WGS84' : null;
  if (code!==3338 && code!==6350 && !datum) throw new Error(`Unsupported DEM CRS EPSG:${code}`);
  return proj4('EPSG:4326',code===3338 ? alaskaAlbers :
    code===6350 ? albers6350 : `+proj=utm +zone=${code%100} +datum=${datum} +units=m +no_defs`);
}

const HEAD=65536;
export class ElevationSource {
  constructor(count) {
    this.count = count;
    this.patience = 14000; // ms the 1 m survey may take before the 10 m one is accepted
    this.files = new Map();
    this.pending = new Map();
    this.inventory = new Map();
    this.seamlessInventory = new Map();
    this.seamlessPending = new Map();
    this.rangePending = new Map();
    this.heads = new Map();
    // Which read goes first is for the network worker to say, which knows where the player is: wide enough here that they all get there.
    // The fallback has its own, so that surveys which do not come cannot keep it waiting.
    this.readFineRange = rangeReadQueue(24);
    this.readCoarseRange = rangeReadQueue(4);
  }

  async seamlessProduct(name,context) {
    if (this.seamlessInventory.has(name.tile)) return this.seamlessInventory.get(name.tile);
    return sharedRead(this.seamlessPending,name.tile,context.signal,async signal=>{
      const query=new URLSearchParams({'list-type':'2','max-keys':'24',prefix:name.prefix});
      const bytes=await elevationBytes(`${HOST}/?${query}`,{signal,count:this.count,keep:true},5000);
      const key=publishedSeamlessTile(new TextDecoder().decode(bytes),name);
      if (this.seamlessInventory.size>=64) this.seamlessInventory.delete(this.seamlessInventory.keys().next().value);
      const url=key && HOST+'/'+key;
      this.seamlessInventory.set(name.tile,url);
      return url;
    });
  }

  async products(bbox,context) {
    const existing = [...this.inventory.values()].find(item => {
      const b = item.box;
      return b.minX <= bbox[0] && b.minY <= bbox[1] && b.maxX >= bbox[2] && b.maxY >= bbox[3];
    });
    if (existing) return [existing.url];
    // Asked by cells of a twentieth of a degree, so neighbouring blocks and workers ask the same question once.
    const cell=[Math.floor(bbox[0]*20)/20,Math.floor(bbox[1]*20)/20,Math.ceil(bbox[2]*20)/20,Math.ceil(bbox[3]*20)/20].map(v=>v.toFixed(2));
    const query = new URLSearchParams({bbox:cell.join(','), datasets:'Digital Elevation Model (DEM) 1 meter',max:'24',outputFormat:'JSON'});
    const bytes=await elevationBytes(`${NATIONAL_MAP}?${query}`,{...context,keep:true},9000);
    const {items=[],error} = JSON.parse(new TextDecoder().decode(bytes));
    if (error) throw Error(String(error));
    const urls = [];
    for (const item of items) {
      const url = item.downloadURL;
      if (!url?.startsWith('https://prd-tnm.s3.amazonaws.com/') || !url.endsWith('.tif')) continue;
      const b=item.boundingBox;
      if (b) {
        if (this.inventory.size>=60) this.inventory.delete(this.inventory.keys().next().value);
        this.inventory.set(url,{url,box:b});
      }
      if (!b || b.maxX>bbox[0] && b.minX<bbox[2] && b.maxY>bbox[1] && b.minY<bbox[3]) urls.push(url);
    }
    return urls.slice(0,4);
  }

  async image(url,signal) {
    if (this.files.has(url)) return this.files.get(url);
    return sharedRead(this.pending,url,signal,async sharedSignal=>{
      const images=await this.readImage(url,sharedSignal);
      if (this.files.size >= 8) this.files.delete(this.files.keys().next().value);
      this.files.set(url,images);
      return images;
    });
  }

  /** Answers a small read from a 64 KB block of the file, or null where it cannot. */
  async header(url,headers,signal,readRange) {
    const range=new Headers(headers).get('range')?.match(/^bytes=(\d+)-(\d+)$/);
    if (!range) return null;
    const start=Number(range[1]),end=Number(range[2]),from=Math.floor(start/HEAD)*HEAD;
    if (end-start>=HEAD/4 || end>=from+HEAD) return null;
    const key=`${url}
${from}`;
    try {
      let block=this.heads.get(key);
      if (!block) {
        block=await sharedRead(this.rangePending,key,signal,shared=>readRange(shared,async()=>{
          const got=await elevationRange(url,{range:`bytes=${from}-${from+HEAD-1}`},shared,this.count);
          return {status:got.status,range:got.getHeader('content-range'),type:got.getHeader('content-type'),data:await got.getData()};
        }));
        if (this.heads.size>=48) this.heads.delete(this.heads.keys().next().value);
        this.heads.set(key,block);
      }
      if (end-from>=block.data.byteLength) return null;
      const data=block.data.slice(start-from,end-from+1);
      return {ok:true,status:206,getHeader:name=>/^content-range$/i.test(name)?block.range:/^content-type$/i.test(name)?block.type:null,getData:async()=>data};
    } catch (error) {
      signal.throwIfAborted();
      return null; // past the end of a short file: read it exactly
    }
  }

  async readImage(url,signal) {
    // Keep each TIFF range read scoped to its terrain window's cancellation signal.
    const readRange=/\/Elevation\/(13|1)\//.test(url) ? this.readCoarseRange : this.readFineRange;
    const tiff = await fromCustomClient({
      url,
      request:async options => {
        const requestSignal=AbortSignal.any([signal,options.signal ?? signal]);
        // The reader walks a file's headers a few bytes at a time, each a round trip: they are read by the block.
        const small=await this.header(url,options.headers,requestSignal,readRange);
        if (small) return small;
        // One piece of a file may serve several sheets, and the nearest of them says when it is wanted: each asks for itself, and the
        // network worker sends one request for all.
        return readRange(requestSignal,()=>elevationRange(url,options.headers,requestSignal,this.count,places.get(options.signal)));
      },
    },{allowFullFile:false},signal);
    const reference=await tiff.getImage();
    // Preserve the finest 3DEP survey available. Prefilter the 1 m COG at 2 m
    // for a 4 m mesh, avoiding the full-resolution blocks between vertices.
    let overview;
    let steps=null;
    if (url.includes('/Elevation/1m/') || url.includes('/Elevation/S1M/')) {
      if (await tiff.getImageCount()>1) {
        const image=await tiff.getImage(1);
        const [step]=image.getResolution(reference);
        if (step>0 && step<=2.1) overview=image;
      }
    }
    signal.throwIfAborted();
    // The coarsest picture of the file whose cells are no wider than so many metres.
    const upTo=async wide=>{
      steps??=await Promise.all(Array.from({length:await tiff.getImageCount()},(_,i)=>tiff.getImage(i)));
      const width=image=>Math.abs(image.getResolution(reference)[0]);
      return steps.filter(image=>width(image)<=wide).reduce((a,b)=>width(b)>width(a)?b:a,reference);
    };
    return {reference,overview,upTo};
  }

  /**
   * Heights at places far apart (a whole lake), read from the coarse pictures inside the same files, in the same order, as the ground's
   * sheets: {heights (NaN where no 1 m survey lies), from: which file each came from, -1 for none}. Throws where a file does not answer.
   */
  async spread(coords,boxes,wide,context) {
    const heights=new Float32Array(coords.length/2).fill(NaN),from=new Int8Array(heights.length).fill(-1);
    for (const [k,source] of ['seamless','1 m surveys'].entries()) for (const [i,url] of (await this.filesOf(source,boxes,context)).entries()) {
      const {reference,upTo}=await this.image(url,context.signal);
      if (!await this.rasterWindow(await upTo(wide),reference,coords,heights,context.signal)) continue;
      for (let j=0;j<from.length;j++) if (from[j]<0 && Number.isFinite(heights[j])) from[j]=k*64+i;
      if (!heights.includes(NaN)) return {heights,from};
    }
    return {heights,from};
  }

  async raster(url,coordinates,heights,signal) {
    const {reference,overview}=await this.image(url,signal);
    if (overview) {
      try {
        return await this.rasterWindow(overview,reference,coordinates,heights,signal);
      } catch {
        signal.throwIfAborted();
      }
    }
    return this.rasterWindow(reference,reference,coordinates,heights,signal);
  }

  async rasterWindow(image,reference,coordinates,heights,signal) {
    const region=await compute(signal,()=>{
      const keys = reference.getGeoKeys(), projection=projectionOf(keys);
      const [originX,originY] = reference.getOrigin(), [dx,dy] = image.getResolution(reference);
      const pixelOffset = keys?.GTRasterTypeGeoKey === 2 ? 0 : 0.5;
      const projected = new Float64Array(coordinates.length);
      let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
      const cols = image.getWidth(), rows = image.getHeight();
      for (let i=0; i<coordinates.length; i+=2) {
        const input=[coordinates[i],coordinates[i+1]];
        const [x,y]=projection ? projection.forward(input) : input;
        const px=(x-originX)/dx-pixelOffset, py=(y-originY)/dy-pixelOffset;
        projected[i]=px;
        projected[i+1]=py;
        if (px<-.6 || py<-.6 || px>cols-.4 || py>rows-.4) continue;
        x0=Math.min(x0,px); y0=Math.min(y0,py); x1=Math.max(x1,px); y1=Math.max(y1,py);
      }
      if (!Number.isFinite(x0)) return null;
      const window=[Math.max(0,Math.floor(x0)),Math.max(0,Math.floor(y0)),
        Math.min(cols,Math.floor(x1)+2),Math.min(rows,Math.floor(y1)+2)];
      return {projected,window,cols,rows};
    });
    if (!region) return 0;
    const {projected,window,cols,rows}=region;
    // GeoTIFF fetches each range before invoking the decoder. Take the slot
    // there, never while waiting for the file or for the decoder module.
    const pool={bindParameters(compression,parameters) {
      let decoder;
      return {async decode(slice) {
        const reader=await (decoder??=getDecoder(compression,parameters));
        return compute(signal,()=>reader.decode(slice));
      }};
    }};
    const windowRead=new AbortController();
    const until=AbortSignal.any([signal,windowRead.signal]);
    places.set(until,boxOf(coordinates));
    const raster=await image.readRasters({window,pool,samples:[0],interleave:true,signal:until}).finally(()=>windowRead.abort());
    return compute(signal,()=>{
      const width=window[2]-window[0], height=window[3]-window[1];
      const nodata=image.getGDALNoData() ?? reference.getGDALNoData();
      function usable(value) {return Number.isFinite(value) && value !== nodata && value > -500 && value < 9000;}
      let filled=0;
      for (let i=0; i<heights.length; i++) {
        if (Number.isFinite(heights[i])) continue;
        const px=projected[i*2], py=projected[i*2+1];
        if (px<-.6 || py<-.6 || px>cols-.4 || py>rows-.4) continue;
        const x=Math.min(width-1,Math.max(0,px-window[0])), y=Math.min(height-1,Math.max(0,py-window[1]));
        const ix=Math.floor(x), iy=Math.floor(y), a=x-ix, b=y-iy;
        const right=Math.min(width-1,ix+1), bottom=Math.min(height-1,iy+1);
        const values=[raster[iy*width+ix],raster[iy*width+right],raster[bottom*width+ix],raster[bottom*width+right]];
        const weights=[(1-a)*(1-b),a*(1-b),(1-a)*b,a*b];
        let value=0,total=0;
        for (let j=0; j<4; j++) if (usable(values[j])) {value+=values[j]*weights[j];total+=weights[j];}
        if (total > 0) {heights[i] = value/total; filled++;}
      }
      return filled;
    });
  }

  /**
   * The seamless 1 m survey over a window: heights, or null where it is not published. Any read that fails
   * throws: what the survey holds is then unknown, and nothing else may quietly take its place.
   */
  async seamless(coords,boxes,context) {
    const names=boxes.flatMap(seamlessPrefixes),urls=[...new Set((await Promise.all(names.map(name=>this.seamlessProduct(name,context)))).filter(Boolean))].sort();
    if (!urls.length) return null;
    const heights=new Float32Array(coords.length/2).fill(NaN);
    for (const url of urls) {
      const {reference,overview}=await this.image(url,context.signal);
      await this.rasterWindow(overview ?? reference,reference,coords,heights,context.signal);
      if (!heights.includes(NaN)) return heights;
    }
    return null;
  }

  /**
   * The 1 m surveys published over a box, newest first: what the national mosaic is made of (it agrees with the newest to 2 cm at the
   * median, 7 cm at nine tenths, on seven places). From a list of our own, not from the service's inventory.
   */
  async surveyFiles(bbox,context) {return surveyOrder((await surveyIndex(context.signal)).over(bbox));}
  /** The heights those surveys hold: null where together they leave a gap. A read that fails throws. */
  async surveyed(coords,boxes,context) {
    const urls=surveyOrder([...new Set((await Promise.all(boxes.map(box=>this.surveyFiles(box,context)))).flat())]).slice(0,12);
    if (!urls.length) return null;
    // Their headers at once: a file whose corner alone lies here says so in its first bytes.
    for (const url of urls.slice(0,3)) this.image(url,context.signal).catch(()=>{});
    const heights=new Float32Array(coords.length/2).fill(NaN);
    for (const url of urls) {
      const {reference,overview}=await this.image(url,context.signal);
      await this.rasterWindow(overview ?? reference,reference,coords,heights,context.signal);
      if (!heights.includes(NaN)) return heights;
    }
    return null;
  }

  /** The files a stretch of ground was read from, in the order they are read. source: what elevation-blocks.js says it used. */
  async filesOf(source,boxes,context) {
    if (/seamless/.test(source)) return [...new Set((await Promise.all(boxes.flatMap(seamlessPrefixes).map(name=>this.seamlessProduct(name,context)))).filter(Boolean))].sort();
    return /1 m surveys/.test(source)?surveyOrder([...new Set((await Promise.all(boxes.map(box=>this.surveyFiles(box,context)))).flat())]).slice(0,12):[];
  }

  async load(bounds,origin,context,SIDE=129) {
    const boxes=canonicalBoxes(geoBounds(bounds,origin));
    const coords=new Float64Array(SIDE*SIDE*2);
    for (let row=0; row<SIDE; row++) for (let col=0; col<SIDE; col++) {
      const [lat,lon]=toGeo(bounds[0]+(bounds[2]-bounds[0])*col/(SIDE-1),bounds[1]+(bounds[3]-bounds[1])*row/(SIDE-1),origin);
      const i=(row*SIDE+col)*2;
      coords[i]=wrapLongitude(lon);
      coords[i+1]=lat;
    }
    const read=async ({heights,used,errors},parent,urls,label,budget) => {
      const signal=AbortSignal.any([parent,AbortSignal.timeout(budget)]);
      for (const url of urls) {
        if (Number.isFinite(heights[0]) && !heights.includes(NaN)) break;
        try {
          if (await this.raster(url,coords,heights,signal)) {
            if (!used.includes(label)) used.push(label);
          }
        } catch (err) {
          parent.throwIfAborted();
          if (errors.length < 4) errors.push(`${label}: ${err.message}`);
        }
      }
    };
    const readFine=async (record,signal)=>{
      const request={...context,signal};
      const seamless=await Promise.allSettled(boxes.flatMap(seamlessPrefixes).map(name=>this.seamlessProduct(name,request)));
      signal.throwIfAborted();
      const seamlessUrls=new Set();
      for (const result of seamless) {
        if (result.status==='fulfilled') {
          if (result.value) seamlessUrls.add(result.value);
        } else record.errors.push(`Seamless 1 m inventory: ${result.reason.message}`);
      }
      await read(record,signal,seamlessUrls,'seamless 1 m',12000);
      if (!record.heights.includes(NaN)) return;
      const inventories=await Promise.allSettled(boxes.map(box=>this.products(box,request)));
      signal.throwIfAborted();
      const products=new Set();
      for (const inventory of inventories) {
        if (inventory.status==='fulfilled') for (const url of inventory.value) products.add(url);
        else record.errors.push(`1 m inventory: ${inventory.reason.message}`);
      }
      await read(record,signal,products,'1 m',14000);
    };
    const readCoarse=async (record,signal)=>{
      const areas=[...new Set(boxes.flatMap(([w,s,e,n])=>elevationOptions([w,s,e===180?180-1e-9:e,n])))];
      await read(record,signal,areas.map(tile=>`${BUCKET}/13/TIFF/current/${tile}/USGS_13_${tile}.tif`),'≈10 m',6500);
      if (record.heights.includes(NaN)) await read(record,signal,
        areas.map(tile=>`${BUCKET}/1/TIFF/current/${tile}/USGS_1_${tile}.tif`),'≈30 m',6500);
    };
    const {heights,used,errors}=await chooseElevation(SIDE*SIDE,context.signal,readFine,readCoarse,{fineWindow:this.patience ?? 6000});
    if (heights.includes(NaN)) {
      try {
        const exported=await readElevationExport(boxes,coords,heights,SIDE,context);
        if (exported.filled) used.push('3DEP export (mixed resolution)');
        errors.push(...exported.errors);
      } catch (error) {
        context.signal.throwIfAborted();
        errors.push(`3DEP export: ${error.message}`);
      }
    }
    context.signal.throwIfAborted();
    const known=heights.filter(Number.isFinite);
    const average=known.length ? known.reduce((sum,value)=>sum+value,0)/known.length : 0;
    let missing=0;
    for (let i=0;i<heights.length;i++) if (!Number.isFinite(heights[i])) {heights[i]=average;missing++;}
    if (missing) used.push(known.length ? 'partial fill' : 'flat fallback');
    return {bounds,side:SIDE,heights,elevation:used.join(' + '),errors,missing};
  }
}
