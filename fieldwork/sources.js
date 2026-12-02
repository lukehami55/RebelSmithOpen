import {PMTiles, FetchSource} from 'pmtiles';
import {sharedRead} from './requests.js';
import {bindWaterTowerFootprints,selectBuildings} from './building-footprints.js';
import {discoverLandmarks} from './landmarks.js';
import {crossingFinish,explicitCurbSides} from './street-evidence.js';
import {naturalGroundKind} from './natural-ground.js';
import {cropTag} from './crop-data.js';
import {decodeMvtTile, latLonToTileXY} from './upstream-geo.js';
import {geoBounds, toWorld, extent, overlaps} from './geography.js';

export const RELEASE = '2026-11-18.0';
const OVERTURE = 'https://tiles.overturemaps.org';
const OVERTURE_S3 = 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles';
const OPENFREE = 'https://tiles.openfreemap.org/planet';
const THEME_LAYERS = {
  buildings:new Set(['building','building_part']),
  transportation:new Set(['segment']),
  base:new Set(['land','land_use','water','infrastructure']),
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
      if (this.tiles.size >= 40) this.tiles.delete(this.tiles.keys().next().value);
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

  async load(bounds,origin,context) {
    const padded = [bounds[0]-28,bounds[1]-28,bounds[2]+28,bounds[3]+28];
    const bbox = geoBounds(padded,origin);
    const themes = ['buildings','transportation','base','open'];
    const fetched = await Promise.allSettled(themes.map(t => this.theme(t,bbox,context)));
    context.signal.throwIfAborted();
    const errors = fetched.flatMap((f,i) => f.status === 'rejected' ? [`${themes[i]}: ${f.reason.message}`] : f.value.errors);
    const layers = fetched.map(f => f.status === 'fulfilled' ? f.value.tiles : []);
    const seen = new Set();
    const map = {...selectBuildings(layers[0],layers[3],bounds,origin), roads:[], rails:[], water:[], land:[], naturalGround:[], woods:[], parking:[], courts:[], trees:[], crossings:[], farmland:[], errors,
      buildingRelease:fetched[0].status==='fulfilled' ? fetched[0].value.version : null,
      sources:themes.filter((_,i)=>fetched[i].status === 'fulfilled')};
    const transform = (ring) => ring.map(([lat,lon])=>toWorld(lat,lon,origin));
    function polygon(f,group,source,kind) {
      const tags = f.tags;
      for (const [part,p] of f.geom.entries()) {
        const outer = transform(p.outer), holes = p.holes.map(transform), box = extent(outer);
        const key = `${group}:${tags.id ?? f.id}:${part}:${Math.round(box[0]*4)},${Math.round(box[1]*4)}`;
        if (seen.has(key)) continue;
        if (!overlaps(box,padded)) continue;
        seen.add(key);
        map[group].push({outer, holes, box, kind:kind ?? tags.class ?? tags.subtype ?? '', id:tags.id ?? f.id,
          height:Number(tags.height ?? tags.render_height) || 0, levels:Number(tags.num_floors) || 0, source,
          subtype:tags.subtype, sport:tags.sport, name:tags['@name'] ?? tags.name ?? '',
          ...(group==='woods' ? {leafType:tags.leaf_type ?? readTags(tags.source_tags).leaf_type} : {}),
          ...(group==='farmland' ? {otherCrop:kind==='farmland' && Boolean(readTags(tags.source_tags).crop ?? tags.crop)} : {}),
          ...(group==='courts' || group==='parking' ? {surface:tags.surface ?? readTags(tags.source_tags).surface} : {})});
      }
    }
    function line(f,source) {
      const t = f.tags, tags = readTags(t.source_tags);
      const driveway = t.class==='service' && (tags.service==='driveway' || t.subclass==='driveway');
      const kind = driveway ? 'driveway' : t.class;
      if (source === 'Overture' && t.subtype !== 'road') return;
      if (!kind || /rail|ferry|aerialway|planned|construction|proposed|^pier$|^dock$|^boardwalk$/.test(kind)) return;
      const name = t['@name'] ?? t.name ?? '';
      for (const [part,coords] of f.geom.entries()) {
        const points = transform(coords), box = extent(points);
        const key = `road:${t.id ?? f.id}:${part}:${Math.round(box[0]*4)},${Math.round(box[1]*4)}`;
        if (seen.has(key) || !overlaps(box,padded)) continue;
        seen.add(key);
        const flags = String(t.road_flags ?? '');
        const rawSurface=t.road_surface;
        const rules=readTags(rawSurface);
        const surface=String(tags.surface ?? t.surface ?? (Array.isArray(rules)?
          rules.find(row=>!row.between)?.value : rawSurface) ?? '');
        const sidewalk=t.subclass==='sidewalk' || tags.footway==='sidewalk';
        const restrictions=readTags(t.access_restrictions);
        const denied=Array.isArray(restrictions) && restrictions.find(rule=>!rule.between &&
          rule.access_type==='denied' && Object.keys(rule.when ?? {}).length===1 &&
          ['forward','backward'].includes(rule.when.heading));
        const onewayHeading=tags.oneway==='yes'?'forward':tags.oneway==='-1'?'backward':
          denied?(denied.when.heading==='backward'?'forward':'backward'):undefined;
        const lanes=Number(tags.lanes ?? t.lanes);
        if (t.brunnel === 'tunnel' || flags.includes('is_tunnel') || tags.tunnel === 'yes') continue;
        const width = Number(tags.width ?? t.width);
        map.roads.push({points, box, kind, name, source, width:width > 1 && width < 40 ? width : undefined,
          sidewalk,oneway:Boolean(onewayHeading),onewayHeading,lanes:Number.isInteger(lanes) && lanes>=1 && lanes<=8?lanes:undefined,
          surface,paved:!/(unpaved|gravel|dirt|ground|grass|sand)/.test(surface), curbSides:explicitCurbSides(tags),
          bridge:t.brunnel === 'bridge' || flags.includes('is_bridge') || tags.bridge === 'yes'});
      }
    }
    function rail(f,source) {
      const t=f.tags,tags=readTags(t.source_tags);
      const kind=tags.railway ?? t.subclass ?? t.class;
      const flags=String(t.rail_flags ?? t.road_flags ?? '');
      if (source==='Overture' ? t.subtype!=='rail' : t.class!=='rail' && t.class!=='transit') return;
      if (!/^(rail|railway|light_rail|tram|narrow_gauge|main|branch|siding|spur)$/.test(kind ?? 'rail') ||
          /tunnel|bridge/.test(t.brunnel ?? '') || /is_(tunnel|bridge)/.test(flags) ||
          tags.tunnel==='yes' || tags.bridge==='yes' || Number(tags.layer ?? t.layer)<0 ||
          (t.subtype==='rail' && /subway|underground/.test(t.class ?? ''))) return;
      const gauge=Number(tags.gauge ?? t.gauge);
      const gaugeMapped=Number.isFinite(gauge) && gauge>=760 && gauge<=1750;
      for (const coords of f.geom) {
        const points=transform(coords),box=extent(points);
        if (points.length<2 || !overlaps(box,padded)) continue;
        const key='rail:'+points.map(point=>point.map(n=>Math.round(n*4)).join(',')).join(';');
        if (seen.has(key)) continue;
        seen.add(key);
        map.rails.push({id:t.id ?? f.id,points,box,source,gauge:gaugeMapped?gauge/1000:1.435,gaugeMapped});
      }
    }
    const readTags = (str) => {
      if (!str) return {};
      if (typeof str==='object') return str;
      try {return JSON.parse(str);} catch {return {};}
    };
    for (const tile of layers[1]) for (const f of tile.segment ?? []) if (f.type === 2) {
      if (f.tags.subtype==='rail') rail(f,'Overture');
      else line(f,'Overture');
    }
    for (const tile of layers[2]) {
      for (const f of tile.water ?? []) if (f.type === 3 && f.tags.class !== 'wetland') polygon(f,'water','Overture');
      for (const f of [...(tile.land ?? []),...(tile.land_use ?? [])]) {
        if (f.type !== 3) continue;
        const t = readTags(f.tags.source_tags);
        const crop=cropTag(f.tags,t);
        if (crop) polygon(f,'farmland','Overture',crop);
        const substrate=naturalGroundKind(f.tags,t);
        if (substrate) polygon(f,'naturalGround','Overture',substrate);
        const key = [f.tags.class,f.tags.subtype,t.natural,t.leisure,t.landuse,t.amenity].join(' ');
        if (/\b(wood|forest|tree_row)\b/.test(key)) polygon(f,'woods','Overture');
        else if (/\bparking\b/.test(key) && !/parking_entrance|parking_space/.test(key)) polygon(f,'parking','Overture');
        else if (/\b(pitch|sports_court|tennis_court)\b/.test(key)) {
          f.tags.sport ??= t.sport;
          polygon(f,'courts','Overture');
        } else {
          const scrub=key.match(/\b(scrub|heath|shrub)\b/)?.[1];
          if (scrub || /\b(park|grass|meadow|recreation_ground|cemetery|playground)\b/.test(key)) {
            polygon(f,'land','Overture',scrub);
          }
        }
      }
      for (const f of tile.infrastructure ?? []) {
        if (f.type===1 && f.tags.class==='crossing') {
          const finish=crossingFinish(readTags(f.tags.source_tags));
          if (!finish) continue;
          for (const point of transform(f.geom)) {
            const [x,z]=point, id=f.tags.id ?? f.id;
            if (!overlaps([x-12,z-12,x+12,z+12],bounds)) continue;
            const key=`crossing:${id}:${Math.round(x)}:${Math.round(z)}`;
            if (seen.has(key)) continue;
            seen.add(key);
            map.crossings.push({id,point,finish});
          }
        }
        if (f.type !== 3 || f.tags.class !== 'parking') continue;
        const parking=readTags(f.tags.source_tags).parking;
        if (!['underground','multi-storey','street_side','lane'].includes(parking)) polygon(f,'parking','Overture');
      }
    }
    const supplementRails=!map.rails.length;
    for (const tile of layers[3]) {
      if (supplementRails) for (const f of tile.transportation ?? []) if (f.type===2) rail(f,'OpenFreeMap');
      if (fetched[1].status === 'rejected') for (const f of tile.transportation ?? []) if (f.type === 2) line(f,'OpenFreeMap');
      if (fetched[2].status === 'rejected') {
        for (const f of tile.water ?? []) if (f.type === 3) polygon(f,'water','OpenFreeMap');
      }
      for (const f of tile.landcover ?? []) {
        if (f.type !== 3) continue;
        const crop=cropTag(f.tags);
        if (crop) polygon(f,'farmland','OpenFreeMap',crop);
        const substrate=naturalGroundKind(f.tags);
        if (substrate) polygon(f,'naturalGround','OpenFreeMap',substrate);
        if (!/wood|forest/.test(f.tags.class)) continue;
        const coverBox=f.geom[0]?.outer && extent(transform(f.geom[0].outer));
        if (coverBox && !map.woods.some(p=>overlaps(p.box,coverBox,3))) polygon(f,'woods','OpenFreeMap');
      }
      for (const f of tile.park ?? []) if (f.type === 3) polygon(f,'land','OpenFreeMap');
      for (const f of tile.landuse ?? []) if (f.type === 3) {
        if (!f.geom[0]?.outer) continue;
        const crop=cropTag(f.tags);
        if (crop) polygon(f,'farmland','OpenFreeMap',crop);
        if (f.tags.class === 'pitch' && !map.courts.some(p => overlaps(p.box,extent(transform(f.geom[0].outer)),1))) polygon(f,'courts','OpenFreeMap');
        if (f.tags.class === 'parking' && !map.parking.some(p => overlaps(p.box,extent(transform(f.geom[0].outer)),1))) polygon(f,'parking','OpenFreeMap');
      }
    }
    const {features,unmodeled,trees,duplicateDockLines}=discoverLandmarks(layers[2],layers[3],bounds,origin);
    for (const f of features) {
      if (f.kind!=='beach' || map.naturalGround.some(p=>p.source===f.source && p.box.every((edge,i)=>edge===f.box[i]))) continue;
      map.naturalGround.push({...f,kind:naturalGroundKind({class:'beach',surface:f.surface})});
    }
    bindWaterTowerFootprints(features,map.buildings,bounds);
    map.landmarks=features;
    map.duplicateDockLines=duplicateDockLines;
    map.unmodeledLandmarks=unmodeled;
    map.trees=trees;
    return map;
  }
}
