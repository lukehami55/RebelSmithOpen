import {fromCustomClient} from 'geotiff';
import {sharedRead} from './requests.js';
import proj4 from 'proj4';
import {canonicalBoxes,geoBounds,toGeo,wrapLongitude} from './geography.js';
import {readElevationExport} from './elevation-export.js';
import {elevationBytes,elevationRange,rangeReadQueue} from './elevation-range.js';
import {chooseElevation} from './elevation-selection.js';
import {albers6350,publishedSeamlessTile,seamlessPrefixes} from './seamless-dem.js';

const NATIONAL_MAP = 'https://tnmaccess.nationalmap.gov/api/v1/products';
const HOST = 'https://prd-tnm.s3.amazonaws.com';
const BUCKET = HOST+'/StagedProducts/Elevation';
const SIDE = 129;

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

export class ElevationSource {
  constructor(count) {
    this.count = count;
    this.files = new Map();
    this.pending = new Map();
    this.inventory = new Map();
    this.seamlessInventory = new Map();
    this.seamlessPending = new Map();
    this.rangePending = new Map();
    // Reserve two of the six range slots for the fallback. An incomplete
    // set of survey requests cannot keep the lower-resolution read queued.
    this.readFineRange = rangeReadQueue(4);
    this.readCoarseRange = rangeReadQueue(2);
  }

  async seamlessProduct(name,context) {
    if (this.seamlessInventory.has(name.tile)) return this.seamlessInventory.get(name.tile);
    return sharedRead(this.seamlessPending,name.tile,context.signal,async signal=>{
      const query=new URLSearchParams({'list-type':'2','max-keys':'24',prefix:name.prefix});
      const bytes=await elevationBytes(`${HOST}/?${query}`,{signal,count:this.count},2200);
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
    const query = new URLSearchParams({bbox:bbox.join(','), datasets:'Digital Elevation Model (DEM) 1 meter',max:'8',outputFormat:'JSON'});
    const bytes=await elevationBytes(`${NATIONAL_MAP}?${query}`,context,4300);
    const {items=[],error} = JSON.parse(new TextDecoder().decode(bytes));
    if (error) throw Error(String(error));
    const urls = [];
    for (const item of items) {
      const url = item.downloadURL;
      if (!url?.startsWith('https://prd-tnm.s3.amazonaws.com/') || !url.endsWith('.tif')) continue;
      urls.push(url);
      if (item.boundingBox) {
        if (this.inventory.size>=40) this.inventory.delete(this.inventory.keys().next().value);
        this.inventory.set(url,{url,box:item.boundingBox});
      }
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

  async readImage(url,signal) {
    // Keep each TIFF range read scoped to its terrain window's cancellation signal.
    const readRange=/\/Elevation\/(13|1)\//.test(url) ? this.readCoarseRange : this.readFineRange;
    const tiff = await fromCustomClient({
      url,
      request:async options => {
        const requestSignal=AbortSignal.any([signal,options.signal ?? signal]);
        const key=url+'\n'+new Headers(options.headers).get('range');
        return sharedRead(this.rangePending,key,requestSignal,sharedSignal=>
          readRange(sharedSignal,()=>{
            const deadline=AbortSignal.any([sharedSignal,AbortSignal.timeout(7000)]);
            return elevationRange(url,options.headers,deadline,this.count);
          }));
      },
    },{allowFullFile:false},signal);
    const reference=await tiff.getImage();
    // Preserve the finest 3DEP survey available. Prefilter the 1 m COG at 2 m
    // for a 4 m mesh, avoiding the full-resolution blocks between vertices.
    let overview;
    if (url.includes('/Elevation/1m/') || url.includes('/Elevation/S1M/')) {
      try {
        const image=await tiff.getImage(1);
        const [step]=image.getResolution(reference);
        if (step>0 && step<=2.1) overview=image;
      } catch {
        signal.throwIfAborted();
      }
    }
    signal.throwIfAborted();
    return {reference,overview};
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
    const keys = reference.getGeoKeys();
    const code = keys?.ProjectedCSTypeGeoKey ?? 4326;
    let projection;
    if (code !== 4326) {
      const alaskaAlbers='+proj=aea +lat_0=50 +lon_0=-154 +lat_1=55 +lat_2=65 +datum=NAD83 +units=m +no_defs';
      const datum = code >= 26901 && code <= 26923 ? 'NAD83' : code >= 32601 && code <= 32660 ? 'WGS84' : null;
      if (code!==3338 && code!==6350 && !datum) throw new Error(`Unsupported DEM CRS EPSG:${code}`);
      projection=proj4('EPSG:4326',code===3338 ? alaskaAlbers :
        code===6350 ? albers6350 : `+proj=utm +zone=${code%100} +datum=${datum} +units=m +no_defs`);
    }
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
    if (!Number.isFinite(x0)) return 0;
    const window=[Math.max(0,Math.floor(x0)),Math.max(0,Math.floor(y0)),
      Math.min(cols,Math.floor(x1)+2),Math.min(rows,Math.floor(y1)+2)];
    const windowRead=new AbortController();
    const until=AbortSignal.any([signal,windowRead.signal]);
    const raster=await image.readRasters({window,samples:[0],interleave:true,signal:until}).finally(()=>windowRead.abort());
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
  }

  async load(bounds,origin,context) {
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
      await read(record,signal,seamlessUrls,'seamless 1 m',5600);
      if (!record.heights.includes(NaN)) return;
      const inventories=await Promise.allSettled(boxes.map(box=>this.products(box,request)));
      signal.throwIfAborted();
      const products=new Set();
      for (const inventory of inventories) {
        if (inventory.status==='fulfilled') for (const url of inventory.value) products.add(url);
        else record.errors.push(`1 m inventory: ${inventory.reason.message}`);
      }
      await read(record,signal,products,'1 m',7800);
    };
    const readCoarse=async (record,signal)=>{
      const areas=[...new Set(boxes.flatMap(([w,s,e,n])=>elevationOptions([w,s,e===180?180-1e-9:e,n])))];
      await read(record,signal,areas.map(tile=>`${BUCKET}/13/TIFF/current/${tile}/USGS_13_${tile}.tif`),'≈10 m',6500);
      if (record.heights.includes(NaN)) await read(record,signal,
        areas.map(tile=>`${BUCKET}/1/TIFF/current/${tile}/USGS_1_${tile}.tif`),'≈30 m',6500);
    };
    const {heights,used,errors}=await chooseElevation(SIDE*SIDE,context.signal,readFine,readCoarse);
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
