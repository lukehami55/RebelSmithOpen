// Decodes map tiles into the metre-space features of one window. Nothing here
// invents geometry: it reads, clips tile seams, joins and classifies.
import {extent,geoBounds,overlaps,reaches,toWorld} from './geography.js';
import {selectBuildings,bindWaterTowerFootprints} from './building-footprints.js';
import {discoverLandmarks} from './landmarks.js';
import {cropTag} from './crop-tags.js';
import {airwayOf,wholeAirways} from './airways.js';
import {readAddresses,readPlaces} from './places.js';
import {loadSegments,readWays} from './roads.js';
import {ashore} from './piers.js';
import {openPitches,recreationTags} from './recreation-data.js';
import {readSites} from './sites.js';
import {rockTag} from '../gen/ground/bedrock.js';
import {readVenues} from './venues.js';

const parse=value=>{
  if (!value) return {};
  if (typeof value==='object') return value;
  try {return JSON.parse(value) ?? {};} catch {return {};}
};
// Buildings this far past the window still say how built-up a street is.
const BUILT_REACH=240,ROAD_REACH=420;

function polygonReader(origin,bounds) {
  const seen=new Set();
  return (target,f,kind,extra={})=>{
    if (!reaches(f,bounds,origin)) return;
    for (const p of f.geom) {
      const outer=p.outer.map(([lat,lon])=>toWorld(lat,lon,origin)),box=extent(outer);
      const key=`${kind}:${f.tags.id ?? f.id}:${box.map(v=>Math.round(v)).join(',')}`;
      if (outer.length<3 || seen.has(key) || !overlaps(box,bounds)) continue;
      seen.add(key);
      target.push({id:f.tags.id ?? f.id,kind,outer,holes:p.holes.map(r=>r.map(([lat,lon])=>toWorld(lat,lon,origin))),box,
        name:f.tags['@name'] ?? '',...extra});
    }
  };
}

// What the map says of bridges: their kind and structure. A bridge is one thing from end to end, so it is read far.
const BRIDGE_REACH=900;
function readBridgeFeature(list,f,tags,origin) {
  const common={id:f.tags.id ?? f.id,kind:f.tags.class ?? '',structure:tags['bridge:structure'] ?? '',movable:tags['bridge:movable'] ?? '',covered:tags.covered==='yes',name:f.tags['@name'] ?? '',
    foot:/^(footway|path|cycleway|pedestrian|steps|bridleway)$/.test(tags.highway ?? ''),rail:Boolean(tags.railway)};
  for (const g of f.geom) {
    if (f.type===3) {const outer=g.outer.map(([lat,lon])=>toWorld(lat,lon,origin));list.push({...common,outer,holes:[],box:extent(outer)});}
    else {const points=g.map(([lat,lon])=>toWorld(lat,lon,origin));list.push({...common,points,box:extent(points)});}
  }
}

// How far past its window a tile reads playing grounds and golf features.
const SITE_REACH=140,GOLF_REACH=460;
const GREEN=/^(park|grass|meadow|recreation_ground|cemetery|garden|village_green|scrub|heath|shrub|grassland)$/;
const GROUNDS=/^(park|recreation_ground|village_green|dog_park|stadium|school|college|university|schoolyard|kindergarten|sports_centre)$/;
const ZONES=new Set(['residential','developed','education','medical','religious','campground','military','transportation','entertainment']);
const POINT_LISTS={crossing:'crossings',stop:'stops',give_way:'stops',traffic_signals:'signals'};

// Ground that airfields pave, and what is built in and across water.
function workOrField(out,f,tags,read,origin,padded) {
  const cls=f.tags.class ?? '';
  if (f.tags.subtype==='airport' && /^(apron|helipad|heliport|runway|taxiway|stopway|taxilane)$/.test(cls)) {
    if (f.type===3) read(out.paved,f,cls,{surface:f.tags.surface ?? tags.surface});
    else if (f.type===2) for (const line of f.geom) {
      const points=line.map(([lat,lon])=>toWorld(lat,lon,origin)),box=extent(points);
      if (overlaps(box,padded,40)) out.airways.push(airwayOf(f,cls,tags,points,box));
    }
  } else if (/^(dam|weir|lock_gate|breakwater|groyne|seawall|quay)$/.test(cls)) {
    if (f.type===3) read(out.works,f,cls,{area:true});
    else if (f.type===2) for (const line of f.geom) {
      const points=line.map(([lat,lon])=>toWorld(lat,lon,origin)),box=extent(points);
      if (overlaps(box,padded,20)) out.works.push({id:f.tags.id ?? f.id,kind:cls,points,box,width:parseFloat(tags.width) || 0});
    }
  }
}

/** Features overlapping `padded`. `buildings`, `landmarks` and `trees` are owned
 *  by `owned` (centre inside), so adjoining tiles never build one twice. */
export async function loadVectors(source,owned,padded,origin,geoBox,context) {
  const themes=['buildings','transportation','base','open','places','addresses'];
  // Grounds and golf holes reach further than a tile: their map tiles are read whole, so every tile sees one shape.
  const farBox=geoBounds(padded.map((v,i)=>i<2?v-GOLF_REACH:v+GOLF_REACH),origin);
  const wideBox=geoBounds(padded.map((v,i)=>i<2?v-SITE_REACH:v+SITE_REACH),origin);
  const roadBox=geoBounds(padded.map((v,i)=>i<2?v-ROAD_REACH:v+ROAD_REACH),origin);
  const builtBox=geoBounds(padded.map((v,i)=>i<2?v-BUILT_REACH:v+BUILT_REACH),origin);
  const fetched=await Promise.allSettled(themes.map(t=>t==='transportation'?loadSegments(source,padded,origin,owned===padded?geoBox:roadBox,context,{whole:owned!==padded || context.whole}):
    source.theme(t,t==='buildings'?builtBox:t==='places'?farBox:/base|open/.test(t)?wideBox:geoBox,context)));
  context.signal.throwIfAborted();
  const errors=fetched.flatMap((f,i)=>f.status==='rejected'?[`${themes[i]}: ${f.reason.message}`]:f.value.errors);
  // A theme that did not answer is unknown, and nothing is made of the unknown until the stated limit has passed.
  const unknown=fetched.find(f=>f.status==='rejected');
  if (unknown && (!context.allow || fetched.slice(0,4).every(f=>f.status==='rejected'))) throw unknown.reason;
  const layers=fetched.map(f=>f.status==='fulfilled'?f.value.tiles ?? []:[]);
  const segments=fetched[1].status==='fulfilled'?fetched[1].value.segments:new Map();
  const read=polygonReader(origin,padded),grow=d=>padded.map((v,i)=>i<2?v-d:v+d),readSite=polygonReader(origin,grow(SITE_REACH)),readGolf=polygonReader(origin,grow(GOLF_REACH));
  const out={...readWays(segments,origin,padded),paved:[],airways:[],works:[],water:[],streams:[],woods:[],land:[],zones:[],parking:[],pitches:[],pools:[],
    playgrounds:[],grounds:[],parkingFar:[],barriers:[],farmland:[],wetland:[],sand:[],rocks:[],golf:[],crossings:[],stops:[],signals:[],treeRows:[],bridges:[],errors};
  for (const tile of layers[2]) {
    for (const f of tile.water ?? []) {
      if (f.type===3) {
        if (f.tags.class==='swimming_pool') read(out.pools,f,'pool');
        else if (!/wetland/.test(f.tags.class)) read(out.water,f,f.tags.class);
      } else if (f.type===2) for (const line of f.geom) {
        const points=line.map(([lat,lon])=>toWorld(lat,lon,origin)),box=extent(points);
        if (overlaps(box,padded)) out.streams.push({kind:f.tags.class,points,box});
      }
    }
    for (const f of [...(tile.land ?? []),...(tile.land_use ?? []),...(tile.land_cover ?? [])]) {
      const tags=(f.raw ?? parse(f.tags.source_tags)),cls=f.tags.class ?? '';
      if (f.type===2 && cls==='tree_row') {
        for (const line of f.geom) out.treeRows.push(line.map(([lat,lon])=>toWorld(lat,lon,origin)));
        continue;
      }
      if (f.type!==3) continue;
      const crop=cropTag(f.tags,tags);
      if (rockTag(tags.natural,cls,f.tags.subtype)) read(out.rocks,f,'rock');
      else if (/^(wood|forest)$/.test(cls)) read(out.woods,f,cls,{leafType:tags.leaf_type});
      else if (cls==='wetland') read(out.wetland,f,tags.wetland ?? 'wetland');
      else if (/^(beach|sand|dune)$/.test(cls)) read(out.sand,f,cls);
      else if (/parking/.test(cls) && tags.parking!=='underground' && tags.parking!=='multi-storey') {read(out.parking,f,'parking',{surface:tags.surface});readSite(out.parkingFar,f,'parking');}
      else if (/^(pitch|track)$/.test(cls)) readSite(out.pitches,f,cls,recreationTags(f.tags,tags));
      else if (cls==='playground') readSite(out.playgrounds,f,cls,recreationTags(f.tags,tags));
      else if (f.tags.subtype==='golf') readGolf(out.golf,f,cls,recreationTags(f.tags,tags));
      else if (crop) read(out.farmland,f,crop);
      else if (GREEN.test(cls)) read(out.land,f,cls);
      else if (ZONES.has(f.tags.subtype)) read(out.zones,f,cls,{subtype:f.tags.subtype});
      // Where games are played: parks, schools, dog parks, stadiums.
      if (/^(pedestrian|plaza)$/.test(cls)) read(out.paved,f,'plaza',{surface:tags.surface});
      if (GROUNDS.test(cls)) readSite(out.grounds,f,cls,recreationTags(f.tags,tags));
    }
    for (const f of tile.infrastructure ?? []) {
      const tags=(f.raw ?? parse(f.tags.source_tags));
      if (f.tags.subtype==='bridge' && f.type!==1 && reaches(f,padded,origin,BRIDGE_REACH)) {readBridgeFeature(out.bridges,f,tags,origin);continue;}
      if (f.type===3 && f.tags.class==='parking' && !['underground','multi-storey','street_side','lane'].includes(tags.parking)) {
        read(out.parking,f,'parking',{surface:f.tags.surface ?? tags.surface,capacity:Number(tags.capacity) || 0});
        readSite(out.parkingFar,f,'parking');
      }
      workOrField(out,f,tags,read,origin,padded);
      const list=POINT_LISTS[f.tags.class];
      if (f.type!==1 || !list) continue;
      for (const g of f.geom) {
        const point=toWorld(g[0],g[1],origin);
        if (point[0]>=padded[0] && point[0]<=padded[2] && point[1]>=padded[1] && point[1]<=padded[3]) out[list].push({point,kind:f.tags.class,tags});
      }
    }
  }
  for (const tile of layers[3]) for (const f of [...(tile.landuse ?? []),...(tile.landcover ?? [])]) {
    if (f.type===3 && rockTag(f.tags.class,f.tags.subclass,f.raw?.natural)) read(out.rocks,f,'rock');
  }
  out.pitches.push(...openPitches(layers[3],out.pitches,grow(SITE_REACH),origin));
  // Centres and sizes over a wider reach decide how built-up a street is.
  out.built=[];
  for (const tile of layers[0]) for (const f of tile.building ?? []) if (f.type===3 && reaches(f,padded,origin,BUILT_REACH)) for (const p of f.geom) {
    const outer=p.outer.map(([lat,lon])=>toWorld(lat,lon,origin)),box=extent(outer);
    // `solid`: something a street must keep clear of, however far off it stands.
    if (overlaps(box,padded,BUILT_REACH)) out.built.push({id:f.tags.id ?? f.id,box,area:(box[2]-box[0])*(box[3]-box[1])*.75,outer,solid:!(f.tags.min_height>2) && !/^(roof|canopy|shelter|kiosk)$/.test(f.tags.class ?? '') && !/^(true|1)$/.test(String(f.tags.is_underground ?? '')) && (box[2]-box[0])*(box[3]-box[1])>90});
  }
  Object.assign(out,selectBuildings(layers[0],layers[3],owned,origin));
  // Footprints just outside the window still shape driveways, lots and clearances.
  out.nearBuildings=selectBuildings(layers[0],layers[3],padded,origin,{touching:true}).buildings;
  // Fences are drawn panel by panel, so every tile a fence crosses must know it.
  const wide=discoverLandmarks(layers[2],[],grow(SITE_REACH),origin).features;
  out.barriers=wide.filter(f=>f.kind==='fence' && f.points);
  out.floodlights=wide.filter(f=>f.kind==='floodlight' && f.point).map(f=>f.point);
  out.pylons=wide.filter(f=>f.point && f.kind==='transmission_tower');
  out.busStops=wide.filter(f=>f.point && /^(bus_stop|bus_shelter)$/.test(f.kind));
  // So are piers and docks, stretch by stretch.
  out.decks=wide.filter(f=>f.profile==='deck' && f.type!==1 && overlaps(f.box ?? extent(f.points ?? f.outer),padded,8));
  for (const k of ['roads','paths']) out[k]=ashore(out[k],out.decks,out.water);
  const {features,trees}=discoverLandmarks(layers[2],layers[3],owned,origin);
  bindWaterTowerFootprints(features,out.buildings,owned);
  // Business and address points, shared by every kit that needs a name or a frontage.
  out.places=readPlaces(layers[4],padded,origin);
  out.addresses=readAddresses(layers[5],padded,origin);
  // A disc golf course is one named point; its park reaches far past a tile.
  out.discGolf=readPlaces(layers[4],grow(GOLF_REACH),origin,t=>/disc_golf_course/.test(`${t.basic_category ?? ''}${typeof t.taxonomy==='string'?t.taxonomy:JSON.stringify(t.taxonomy ?? '')}`)).filter(p=>p.category==='disc_golf_course');
  out.landmarks=features;
  out.airways=await wholeAirways(source,out.airways,padded,origin,context);
  out.sites=readSites(layers[2],padded,origin);
  out.venues=readVenues([
    ['map',layers[2],['land','land_use','infrastructure']],
    ['open map',layers[3],['park','landuse','place']],
    ['places',layers[4],['place']],
  ],grow(SITE_REACH),origin);
  if (out.venues.some(f=>f.role==='venue' || f.role==='candidate')) {
    out.venueBuildings=selectBuildings(layers[0],layers[3],grow(SITE_REACH),origin,{touching:true}).buildings;
  }
  out.trees=trees;
  return out;
}
