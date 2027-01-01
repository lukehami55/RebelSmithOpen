import {compute} from './evidence-work.js';
import {PMTiles, FetchSource} from 'pmtiles';
import {abortableDelay,sharedRead} from './requests.js';
import {netFetch,RANK,tileGeo,netHint} from './net.js';
import {decodeMvtTile, latLonToTileXY} from './upstream-geo.js';
import {Keep} from './keep.js';
import {decoded as noteDecode} from './decode-log.js';

// The edition of the map every visit reads. It is named here, not asked for: the catalogue refuses who asks often (429), and a visit it
// did not answer was made from another edition than the next, with other walks, drives and kerbs. Overture keeps an edition about two
// months. Name the newest at every release of the game.
export const RELEASE = '2026-12-16.0';
/**
 * Where a theme of an edition lies. The only place that names the address: the world, the start map and the places all ask here. It is the
 * bucket Overture's own pages name; tiles.overturemaps.org, once asked first, has answered 410 to everything since January 2027.
 */
export const overtureUrl=(release,theme)=>`https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/${release}/${theme}.pmtiles`;
/** Did the server say that there is no such file, rather than fail? */
export const isGone=error=>/(HTTP|code:?) (40[34]|410)\b/.test(error.message);
const OPENFREE = 'https://tiles.openfreemap.org/planet';
const THEME_LAYERS = {
  buildings:new Set(['building','building_part']),
  transportation:new Set(['segment']),
  base:new Set(['land','land_use','land_cover','water','infrastructure']),
  places:new Set(['place']),
  addresses:new Set(['address']),
  divisions:new Set(['division_area']),
};
const OPEN_LAYERS = new Set(['building','transportation','water','waterway','park','landuse','landcover','place','poi']);

export async function getBytes(url, context, kind, limit=11000) {
  const response = await netFetch(url, {signal:context.signal,limit,geo:context.geo ?? null,rank:context.rank ?? RANK.streets,keep:context.keep ?? false});
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const bytes = await response.arrayBuffer();
  context.count(kind, bytes.byteLength);
  return {bytes, type:response.headers.get('content-type') ?? ''};
}

// The archive reader passes only a signal along; this says which ground the read is for.
const places=new WeakMap();

// A release never changes, so its ranges are kept and shared: the browser's own cache leaves them out.
class MeteredPMTilesSource extends FetchSource {
  constructor(url, count) {
    super(url);
    this.count = count;
  }
  async getBytes(offset, length, signal, etag) {
    const place=places.get(signal) ?? {};
    const response=await netFetch(this.url,{signal,limit:8000,headers:{range:`bytes=${offset}-${offset+length-1}`},geo:place.geo ?? null,rank:place.rank ?? RANK.streets,keep:true,sent:place.sent ?? null,elsewhere:place.extra});
    if (response.status!==206 && !(response.status===200 && Number(response.headers.get('content-length'))<=length)) throw new Error(`HTTP ${response.status}`);
    const data=await response.arrayBuffer();
    this.count('vector',data.byteLength);
    return {data};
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

const RELEASE_URL='https://release.invalid/overture';
const releaseStore=()=>globalThis.caches?.open('rebelsmith-release-1').catch(()=>null);
/** The edition this browser reads since ours was withdrawn, or null: while ours is there, what an earlier visit was told counts for nothing. */
async function heldRelease(store) {
  const r=await store?.match(RELEASE_URL).catch(()=>null);
  return r?.headers.get('x-instead-of')===RELEASE?r.text():null;
}

export class MapSource {
  constructor(count) {
    this.tiles = new Keep('map tiles',{bytes:18e6,count:64,of:tile=>tile.bytes});
    this.pending = new Map();
    this.archives = new Map();
    this.ahead = false; // only fetches, for whoever comes after: src/world/worker.js scout
    this.count=count;
  }

  /** The edition everyone reads, without asking anybody. */
  async knownRelease() {
    return this.releaseName ??= await heldRelease(await releaseStore()) ?? RELEASE;
  }
  release() {return this.knownRelease();}

  /**
   * Another edition for one that is gone, or null while the catalogue has none to name. Settled by all workers at once
   * and kept until that one is gone too, so one place is never two worlds.
   */
  async nextRelease(gone,context) {
    const settle=async()=>{
      const store=await releaseStore(),known=await heldRelease(store);
      if (known && known!==gone) return known;
      for (let attempt=0;attempt<2;attempt++) try {
        const {bytes}=await getBytes('https://stac.overturemaps.org/catalog.json',context,'vector',7000);
        const catalog=JSON.parse(new TextDecoder().decode(bytes));
        const name=catalog.latest ?? catalog.links?.find(link=>link.latest===true)?.href?.match(/\/(\d{4}-\d{2}-\d{2}\.\d+)\//)?.[1];
        if (!/^\d{4}-\d{2}-\d{2}\.\d+$/.test(name) || name===gone) return null;
        await store?.put(RELEASE_URL,new Response(name,{headers:{'x-instead-of':RELEASE}})).catch(()=>{});
        return name;
      } catch {context.signal.throwIfAborted();}
      this.askAgain=Date.now()+6e4;
      return null;
    };
    if (this.releaseName && this.releaseName!==gone) return this.releaseName;
    if (Date.now()<this.askAgain) return null;
    const name=await sharedRead(this.pending,`overture/after ${gone}`,context.signal,signal=>globalThis.navigator?.locks?navigator.locks.request('overture-release',{signal},settle):settle());
    if (name) this.releaseName=name;
    return name;
  }

  archive(url) {
    if (!this.archives.has(url)) this.archives.set(url,new PMTiles(new MeteredPMTilesSource(url,this.count)));
    return this.archives.get(url);
  }

  /** One raw tile of any archive, for extras that are settled elsewhere: {data} or undefined where it holds none. */
  async range(url,z,x,y,{signal,rank=RANK.points,sent=null}) {
    places.set(signal,{geo:tileGeo(z,x,y),rank,sent,extra:true});
    try {return await this.archive(url).getZxy(z,x,y,signal);} catch (error) {
      this.archives.delete(url);
      throw error;
    }
  }

  // Cache only completed, decoded tiles. A cancelled read can be retried by a new chunk.
  async tile(theme,z,x,y,context,archive,url='open') {
    const key = `${url}/${z}/${x}/${y}`;
    if (this.tiles.has(key)) return this.tiles.get(key);
    // It is as urgent as the ground it is read for, though it may begin a kilometre away from that.
    if (context.forGeo) netHint(tileGeo(z,x,y),context.forGeo);
    return sharedRead(this.pending,key,context.signal,async signal=>{
      const place={geo:tileGeo(z,x,y),rank:context.rank ?? RANK.streets};
      places.set(signal,place);
      const decoded=await this.readTile(theme,z,x,y,{...context,signal,...place,keep:true},archive);
      this.tiles.set(key,decoded);
      return decoded;
    });
  }

  async readTile(theme,z,x,y,context,archive) {
    let decoded = {}, weight = 0;
    const unpack=(bytes,layers)=>compute(context.signal,()=>{
      const t=performance.now(),features=decodeMvtTile(bytes,z,x,y,layers);
      noteDecode('mvt',`${theme}/${z}/${x}/${y}`,performance.now()-t);
      return features;
    });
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
      weight = input.byteLength;
      if (!this.ahead) decoded=await unpack(input,OPEN_LAYERS);
    } else {
      const tile = await archive.getZxy(z,x,y,context.signal);
      if (tile) weight = tile.data.byteLength;
      if (tile && !this.ahead) decoded=await unpack(tile.data,THEME_LAYERS[theme]);
    }
    context.signal.throwIfAborted();
    // Readers know the tile by its address, which is also the name of a layer.
    if (decoded.address) decoded.addressPoints=decoded.address;
    decoded.address=[z,x,y];
    decoded.bytes=weight;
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
    return {tiles,errors,missing,version,zoom};
  }

  /**
   * Every map tile of a theme over a box: {tiles, errors, missing}. A tile that did not answer is unknown, never
   * empty: it is asked for again, then the read fails. Only where context.allow says the stated limit has passed
   * does a partial answer come back, with `missing` telling what it lacks.
   */
  async theme(theme,bbox,context) {
    let version=theme==='open'?null:await this.release(),failure=null,partial=null;
    for (;;) {
      partial=null;
      const url=theme==='open'?null:overtureUrl(version,theme);
      // Said twice running: one stray refusal does not change the world.
      let gone=0;
      for (let round=0;round<ROUNDS && gone<2;round++) {
        if (round) await abortableDelay(500*2**round,context.signal);
        try {
          const result=await this.readTheme(theme,bbox,context,url,version,partial);
          partial=partial?{...result,tiles:[...partial.tiles,...result.tiles]}:result;
          if (!partial.missing.length) return {...partial,tiles:inOrder(partial.tiles),errors:[]};
          failure=new Error(partial.errors[0]);
          gone=0;
        } catch (error) {
          context.signal.throwIfAborted();
          failure=error;
          gone=url && !partial && isGone(error)?gone+1:0;
          // A read that failed is remembered by the archive reader: start it afresh.
          if (url) this.archives.delete(url);
        }
      }
      // Another edition is another world: only where this one does not exist.
      const next=gone===2?await this.nextRelease(version,context):null;
      if (!next) break;
      version=next;
    }
    if (context.allow && partial) return {...partial,tiles:inOrder(partial.tiles)};
    throw new UnknownSource(`${theme}: ${failure?.message ?? 'no answer'}`);
  }
}
/** A source that did not answer. What it holds here is not known, which is not the same as nothing. */
export class UnknownSource extends Error {
  constructor(message) {super(message);this.name='UnknownSource';}
}
const ROUNDS=3;
const inOrder=tiles=>tiles.sort((a,b)=>a.address[1]-b.address[1] || a.address[2]-b.address[2]);
