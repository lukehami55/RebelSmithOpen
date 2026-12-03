// Decodes map tiles into the metre-space features of one window. Nothing here
// invents geometry: it reads, clips tile seams, joins and classifies.
import {extent,geoBounds,overlaps,toWorld} from './geography.js';
import {selectBuildings,bindWaterTowerFootprints} from './building-footprints.js';
import {discoverLandmarks} from './landmarks.js';
import {cropTag} from './crop-data.js';
import {readAddresses,readPlaces} from './places.js';
import {loadSegments,readWays} from './roads.js';
import {openPitches,recreationTags} from './recreation-data.js';
import {readSites} from './sites.js';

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

// How far past its window a tile reads playing grounds and golf features.
const SITE_REACH=140,GOLF_REACH=460;
const GREEN=/^(park|grass|meadow|recreation_ground|cemetery|garden|village_green|scrub|heath|shrub|grassland)$/;
const GROUNDS=/^(park|recreation_ground|village_green|dog_park|stadium|school|college|university|schoolyard|kindergarten|sports_centre)$/;
const ZONES=new Set(['residential','developed','education','medical','religious','campground','military','transportation','entertainment']);
const POINT_LISTS={crossing:'crossings',stop:'stops',give_way:'stops',traffic_signals:'signals'};

/** Features overlapping `padded`. `buildings`, `landmarks` and `trees` are owned
 *  by `owned` (centre inside), so adjoining tiles never build one twice. */
export async function loadVectors(source,owned,padded,origin,geoBox,context) {
  const themes=['buildings','transportation','base','open','places','addresses'];
  // Grounds and golf holes reach further than a tile: their map tiles are read whole, so every tile sees one shape.
  const farBox=geoBounds(padded.map((v,i)=>i<2?v-GOLF_REACH:v+GOLF_REACH),origin);
  const wideBox=geoBounds(padded.map((v,i)=>i<2?v-SITE_REACH:v+SITE_REACH),origin);
  const roadBox=geoBounds(padded.map((v,i)=>i<2?v-ROAD_REACH:v+ROAD_REACH),origin);
  const builtBox=geoBounds(padded.map((v,i)=>i<2?v-BUILT_REACH:v+BUILT_REACH),origin);
  const fetched=await Promise.allSettled(themes.map(t=>t==='transportation'?loadSegments(source,padded,origin,owned===padded?geoBox:roadBox,context,{whole:owned!==padded}):
    source.theme(t,t==='buildings'?builtBox:t==='places'?farBox:/base|open/.test(t)?wideBox:geoBox,context)));
  context.signal.throwIfAborted();
  const errors=fetched.flatMap((f,i)=>f.status==='rejected'?[`${themes[i]}: ${f.reason.message}`]:f.value.errors);
  if (fetched.slice(0,4).every(f=>f.status==='rejected')) throw new Error(errors[0]);
  const layers=fetched.map(f=>f.status==='fulfilled'?f.value.tiles ?? []:[]);
  const segments=fetched[1].status==='fulfilled'?fetched[1].value.segments:new Map();
  const read=polygonReader(origin,padded),grow=d=>padded.map((v,i)=>i<2?v-d:v+d),readSite=polygonReader(origin,grow(SITE_REACH)),readGolf=polygonReader(origin,grow(GOLF_REACH));
  const out={...readWays(segments,origin,padded),water:[],streams:[],woods:[],land:[],zones:[],parking:[],pitches:[],pools:[],
    playgrounds:[],grounds:[],farmland:[],wetland:[],sand:[],golf:[],crossings:[],stops:[],signals:[],treeRows:[],errors};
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
    for (const f of [...(tile.land ?? []),...(tile.land_use ?? [])]) {
      const tags=parse(f.tags.source_tags),cls=f.tags.class ?? '';
      if (f.type===2 && cls==='tree_row') {
        for (const line of f.geom) out.treeRows.push(line.map(([lat,lon])=>toWorld(lat,lon,origin)));
        continue;
      }
      if (f.type!==3) continue;
      const crop=cropTag(f.tags,tags);
      if (/^(wood|forest)$/.test(cls)) read(out.woods,f,cls,{leafType:tags.leaf_type});
      else if (cls==='wetland') read(out.wetland,f,tags.wetland ?? 'wetland');
      else if (/^(beach|sand|dune)$/.test(cls)) read(out.sand,f,cls);
      else if (/parking/.test(cls) && tags.parking!=='underground' && tags.parking!=='multi-storey') read(out.parking,f,'parking',{surface:tags.surface});
      else if (/^(pitch|track)$/.test(cls)) readSite(out.pitches,f,cls,recreationTags(f.tags,tags));
      else if (cls==='playground') readSite(out.playgrounds,f,cls,recreationTags(f.tags,tags));
      else if (f.tags.subtype==='golf') readGolf(out.golf,f,cls,recreationTags(f.tags,tags));
      else if (crop) read(out.farmland,f,crop);
      else if (GREEN.test(cls)) read(out.land,f,cls);
      else if (ZONES.has(f.tags.subtype)) read(out.zones,f,cls,{subtype:f.tags.subtype});
      // Where games are played: parks, schools, dog parks, stadiums.
      if (GROUNDS.test(cls)) readSite(out.grounds,f,cls,recreationTags(f.tags,tags));
    }
    for (const f of tile.infrastructure ?? []) {
      const tags=parse(f.tags.source_tags);
      if (f.type===3 && f.tags.class==='parking' && !['underground','multi-storey','street_side','lane'].includes(tags.parking)) {
        read(out.parking,f,'parking',{surface:f.tags.surface ?? tags.surface,capacity:Number(tags.capacity) || 0});
      }
      const list=POINT_LISTS[f.tags.class];
      if (f.type!==1 || !list) continue;
      for (const g of f.geom) {
        const point=toWorld(g[0],g[1],origin);
        if (point[0]>=padded[0] && point[0]<=padded[2] && point[1]>=padded[1] && point[1]<=padded[3]) out[list].push({point,kind:f.tags.class,tags});
      }
    }
  }
  out.pitches.push(...openPitches(layers[3],out.pitches,grow(SITE_REACH),origin));
  // Centres and sizes over a wider reach decide how built-up a street is.
  out.built=[];
  for (const tile of layers[0]) for (const f of tile.building ?? []) if (f.type===3) for (const p of f.geom) {
    const outer=p.outer.map(([lat,lon])=>toWorld(lat,lon,origin)),box=extent(outer);
    // `solid`: something a street must keep clear of, however far off it stands.
    if (overlaps(box,padded,BUILT_REACH)) out.built.push({box,area:(box[2]-box[0])*(box[3]-box[1])*.75,outer,solid:!(f.tags.min_height>2) && !/^(roof|canopy|shelter|kiosk)$/.test(f.tags.class ?? '') && !/^(true|1)$/.test(String(f.tags.is_underground ?? '')) && (box[2]-box[0])*(box[3]-box[1])>90});
  }
  Object.assign(out,selectBuildings(layers[0],layers[3],owned,origin));
  // Footprints just outside the window still shape driveways, lots and clearances.
  out.nearBuildings=selectBuildings(layers[0],layers[3],padded,origin,{touching:true}).buildings;
  const {features,trees}=discoverLandmarks(layers[2],layers[3],owned,origin);
  bindWaterTowerFootprints(features,out.buildings,owned);
  // Business and address points, shared by every kit that needs a name or a frontage.
  out.places=readPlaces(layers[4],padded,origin);
  out.addresses=readAddresses(layers[5],padded,origin);
  // A disc golf course is one named point; its park reaches far past a tile.
  out.discGolf=readPlaces(layers[4],grow(GOLF_REACH),origin).filter(p=>p.category==='disc_golf_course');
  out.landmarks=features;
  out.sites=readSites(layers[2],padded,origin);
  out.trees=trees;
  return out;
}
