import {PMTiles, FetchSource} from 'pmtiles';
import {sharedRead} from './requests.js';
import {decodeMvtTile, latLonToTileXY} from './upstream-geo.js';

export const RELEASE = '2026-11-18.0';
const OVERTURE = 'https://tiles.overturemaps.org';
const OVERTURE_S3 = 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles';
const OPENFREE = 'https://tiles.openfreemap.org/planet';
const THEME_LAYERS = {
  buildings:new Set(['building','building_part']),
  transportation:new Set(['segment']),
  base:new Set(['land','land_use','land_cover','water','infrastructure']),
  places:new Set(['place']),
  addresses:new Set(['address']),
};
const OPEN_LAYERS = new Set(['building','transportation','water','waterway','park','landuse','landcover','place']);

export async function getBytes(url, context, kind, limit=11000) {
  const signal = AbortSignal.any([context.signal, AbortSignal.timeout(limit)]);
  const response = await fetch(url, {signal});
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const bytes = await response.arrayBuffer();
  context.count(kind, bytes.byteLength);
  return {bytes, type:response.headers.get('content-type') ?? ''};
}

class MeteredPMTilesSource extends FetchSource {
  constructor(url, count) {
    super(url);
    this.count = count;
  }
  async getBytes(offset, length, signal, etag) {
    const budget = AbortSignal.timeout(8000);
    const result = await super.getBytes(offset,length,signal ? AbortSignal.any([signal,budget]) : budget,etag);
    this.count('vector',result.data.byteLength);
    return result;
  }
}

function tileRange(bounds, zoom) {
  const [west,south,east,north] = bounds;
  const [,y0]=latLonToTileXY(north,0,zoom);
  const [,y1]=latLonToTileXY(south,0,zoom);
  const columns=2**zoom;
  const tileX=longitude=>Math.floor((longitude+180)/360*columns);
  const result=[];
  for (let x=tileX(west);x<=tileX(east);x++) for (let y=y0;y<=y1;y++) {
    result.push([((x%columns)+columns)%columns,y]);
  }
  return result;
}

export class MapSource {
  constructor(count) {
    this.tiles = new Map();
    this.pending = new Map();
    this.archives = new Map();
    this.count=count;
  }

  async release(context) {
    if (this.releaseName) return this.releaseName;
    try {
      const latest=await sharedRead(this.pending,'overture/latest',context.signal,async signal=>{
        const {bytes}=await getBytes('https://stac.overturemaps.org/catalog.json',{...context,signal},'vector',2800);
        const catalog=JSON.parse(new TextDecoder().decode(bytes));
        const version=catalog.latest ?? catalog.links?.find(link=>link.latest===true)?.href?.match(/\/(\d{4}-\d{2}-\d{2}\.\d+)\//)?.[1];
        return /^\d{4}-\d{2}-\d{2}\.\d+$/.test(version) ? version : RELEASE;
      });
      this.releaseName=latest;
      return latest;
    } catch (error) {
      context.signal.throwIfAborted();
      this.releaseName=RELEASE;
      return RELEASE;
    }
  }

  archive(url) {
    if (!this.archives.has(url)) this.archives.set(url,new PMTiles(new MeteredPMTilesSource(url,this.count)));
    return this.archives.get(url);
  }

  // Cache only completed, decoded tiles. A cancelled read can be retried by a new chunk.
  async tile(theme,z,x,y,context,archive,url='open') {
    const key = `${url}/${z}/${x}/${y}`;
    if (this.tiles.has(key)) return this.tiles.get(key);
    return sharedRead(this.pending,key,context.signal,async signal=>{
      const decoded=await this.readTile(theme,z,x,y,{...context,signal},archive);
      if (this.tiles.size >= 64) this.tiles.delete(this.tiles.keys().next().value);
      this.tiles.set(key,decoded);
      return decoded;
    });
  }

  async readTile(theme,z,x,y,context,archive) {
    let decoded = {};
    if (theme === 'open') {
      if (!this.openTemplate) {
        this.openTemplate=await sharedRead(this.pending,'open template',context.signal,async signal=>{
          const {bytes}=await getBytes(OPENFREE,{...context,signal},'vector',6000);
          return JSON.parse(new TextDecoder().decode(bytes)).tiles[0];
        });
      }
      const url = this.openTemplate.replace('{z}',z).replace('{x}',x).replace('{y}',y);
      const {bytes} = await getBytes(url, context, 'vector');
      let input = new Uint8Array(bytes);
      if (input[0] === 31 && input[1] === 139) {
        const stream = new Blob([input]).stream().pipeThrough(new DecompressionStream('gzip'));
        input = await new Response(stream).arrayBuffer();
      }
      decoded = decodeMvtTile(input,z,x,y,OPEN_LAYERS);
    } else {
      const tile = await archive.getZxy(z,x,y,context.signal);
      if (tile) decoded = decodeMvtTile(tile.data,z,x,y,THEME_LAYERS[theme]);
    }
    context.signal.throwIfAborted();
    // Readers know the tile by its address, which is also the name of a layer.
    if (decoded.address) decoded.addressPoints=decoded.address;
    decoded.address=[z,x,y];
    return decoded;
  }

  async readTheme(theme,bbox,context,url,version,retry) {
    const archive=url ? this.archive(url) : null;
    const zoom=archive ? (await archive.getHeader()).maxZoom : 14;
    context.signal.throwIfAborted();
    if (retry && retry.zoom!==zoom) throw new Error('Overture mirror zoom differs from its primary archive');
    const coordinates=retry?.missing ?? tileRange(bbox,zoom);
    const results=await Promise.allSettled(coordinates.map(([x,y])=>this.tile(theme,zoom,x,y,context,archive,url)));
    context.signal.throwIfAborted();
    const tiles=[], errors=[], missing=[];
    for (const [i,result] of results.entries()) {
      if (result.status==='fulfilled') tiles.push(result.value);
      else {
        errors.push(`${theme}: ${result.reason.message}`);
        missing.push(coordinates[i]);
      }
    }
    if (!tiles.length && errors.length) throw new Error(errors[0]);
    return {tiles,errors,missing,version,zoom};
  }

  async theme(theme,bbox,context) {
    if (theme==='open') return this.readTheme(theme,bbox,context);
    const release=await this.release(context);
    let lastError;
    for (const version of new Set([release,RELEASE])) {
      let partial;
      for (const base of [OVERTURE,OVERTURE_S3]) {
        try {
          const result=await this.readTheme(theme,bbox,context,`${base}/${version}/${theme}.pmtiles`,version,partial);
          if (partial) return {...result,tiles:[...partial.tiles,...result.tiles]};
          if (!result.missing.length) return result;
          partial=result;
        } catch (error) {
          context.signal.throwIfAborted();
          lastError=error;
        }
      }
      if (partial) return partial;
    }
    throw lastError;
  }
}
