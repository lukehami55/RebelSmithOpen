// Decodes map tiles into the metre-space features of one window. Nothing here
// invents geometry: it reads, clips tile seams, joins and classifies.
import {contains,extent,geoBounds,insidePolygon,overlaps,reaches,toWorld} from './geography.js';
import {selectBuildings,bindTowers,bindWaterTowerFootprints,joinPieces,footprintReader} from './building-footprints.js';
import {areaOf,rectFrame} from '../gen/recreation/geometry.js';
import {passagesOf} from '../gen/garages/passage.js';
import {discoverLandmarks} from './landmarks.js';
import {cropTag} from './crop-tags.js';
import {airwayOf,wholeAirways} from './airways.js';
import {readAddresses,readPlaces,readShopPoints} from './places.js';
import {loadSegments,readWays} from './roads.js';
import {ashore} from './piers.js';
import {standInWater} from './standing.js';
import {openPitches,recreationTags} from './recreation-data.js';
import {readSites} from './sites.js';
import {signalPoint} from './road-facts.js';

const parse=value=>{
  if (!value) return {};
  if (typeof value==='object') return value;
  try {return JSON.parse(value) ?? {};} catch {return {};}
};
// Buildings this far past the window still say how built-up a street is.
const STAND=/^(stadium|grandstand|bleachers)$/;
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
// Signs and signals are read a little past the halo: a junction at the halo's edge is decided from what stands around all of it, as the
// tile that owns it decides it (gen/roads/control.js reads 26 m from its nodes).
const POINT_REACH=64;

// A market is an optional use of a public square. A similarly named
// business, pedestrian centreline or retail parcel is not a pitch.
export function marketArea(f,raw) {
  if (f.type!==3) return null;
  const t=f.tags,cls=t.class;
  const market=cls==='marketplace' || raw.amenity==='marketplace';
  const square=cls==='plaza' || cls==='square' || raw.place==='square';
  if (!market && !square && cls!=='pedestrian') return null;
  if ([raw.access ?? t.access,raw.foot ?? t.foot].some(a=>a && !/^(yes|public|permissive|designated)$/.test(a)) ||
      /^(yes|designated|delivery|permissive)$/.test(raw.motor_vehicle ?? raw.vehicle) ||
      raw.building || raw.covered==='yes' || raw.indoor==='yes' || /^(indoor|underground|roof)$/.test(raw.location) ||
      raw.area==='no' || raw.parking || raw.public_transport || raw.railway || raw.construction ||
      /^(steps|service|footway|cycleway)$/.test(raw.highway)) return null;
  return market?'marketplace':square?'square':'pedestrian';
}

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

function readDeck(read,out,f,tags) {
  const parking=tags.parking ?? f.tags.subtype;
  if (parking!=='multi-storey' && parking!=='rooftop') return false;
  const levels=Number(tags['building:levels'] ?? tags.levels ?? tags['parking:levels']);
  read(out.garages,f,'garage',{parking,levels:Number.isInteger(levels) && levels>0?levels:0,
    capacity:Number(tags.capacity) || 0,access:tags.access ?? ''});
  return true;
}

/** An outline a machine drew on a playing field somebody mapped was a tent, a stage or an old stand: games are played there now. */
export function offPitches(out) {
  const pitches=out.pitches.filter(p=>!p.covered);
  if (!pitches.length) return;
  const on=b=>b.machine && b.area>40 && pitches.some(p=>overlaps(p.box,b.box) && b.area<areaOf(p)*.9 && b.outer.concat([[(b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2]]).filter(q=>insidePolygon(...q,p)).length>(b.outer.length+1)*.6);
  const gone=new Set([...out.buildings,...out.nearBuildings].filter(on).map(b=>b.id));
  if (gone.size) for (const key of ['buildings','nearBuildings','built']) out[key]=out[key].filter(b=>!gone.has(b.id));
}
/** A building standing inside a mapped parking structure is that structure. */
function garageKinds(buildings,garages) {
  if (!garages.length) return;
  for (const b of buildings) {
    if (/^(house|detached|apartments|residential|church|school|hospital|roof|canopy|carport|hotel|office|retail|supermarket|mall)$/.test(b.kind) || b.minHeight>2) continue;
    const x=(b.box[0]+b.box[2])/2,z=(b.box[1]+b.box[3])/2,g=garages.find(q=>
      q.parking==='multi-storey' && overlaps(q.box,b.box) && insidePolygon(x,z,q) && b.area<=q.area*1.5);
    if (g) {b.kind='parking';if (!b.levels && g.levels) b.levels=g.levels;}
  }
}

// A mapped multi-storey structure sometimes has no separate building
// record. Only a complete, nearly rectangular footprint can take the
// deck kit. A rooftop amenity alone says nothing about the floors below.
export function applyGarages(out,owned,padded) {
  if (!out.garages.length) return;
  out.garages=joinPieces(out.garages).filter(g=>overlaps(g.box,padded));
  for (const g of out.garages) g.area=areaOf(g);
  garageKinds(out.buildings,out.garages);
  garageKinds(out.nearBuildings,out.garages);
  for (const g of out.garages) {
    if (g.parking!=='multi-storey' || g.id==null || g.holes.length || g.area<350 || g.area>25000 ||
        g.outer.length>100 || g.levels===1 || out.nearBuildings.some(b=>overlaps(g.box,b.box)) ||
        out.built.some(b=>overlaps(g.box,b.box))) continue;
    const f=rectFrame(g.outer);
    if (f.hu<12 || f.hv<6 || g.area<.94*4*f.hu*f.hv || passagesOf(g.outer,out.roads).length) continue;
    const [w,n,e,s]=g.box,id='deck:'+g.id+':'+Math.round(w)+','+Math.round(n);
    const b={...g,id,source:'parking',kind:'parking',height:0,minHeight:0,part:false,hasParts:false};
    out.nearBuildings.push(b);
    out.built.push({id,box:g.box,area:g.area,outer:g.outer,solid:true});
    if (contains(owned,(w+e)/2,(n+s)/2)) {out.buildings.push(b);out.returned++;}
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
    playgrounds:[],grounds:[],parkingFar:[],garages:[],barriers:[],stoneWalls:[],walls:[],hedges:[],farmland:[],cropland:[],wetland:[],sand:[],golf:[],crossings:[],stops:[],signals:[],kitPoints:{crossings:[],stops:[],signals:[]},treeRows:[],bridges:[],errors};
  const eventArea=(f,tags)=>{
    const kind=marketArea(f,tags);
    if (kind) read(out.marketSites??=[],f,'market',{designation:kind});
  };
  // The layout uses the complete parking outline while the paving pass
  // uses only nearby pieces. Project each polygon once, preserving the
  // same attributes in both views even across a tile boundary.
  const parkingArea=(f,tags)=>{
    const n=out.parkingFar.length;
    const count=v=>/^\d+$/.test(v) && Number.isSafeInteger(+v)?+v:null;
    readSite(out.parkingFar,f,'parking',{
      surface:f.tags.surface || tags.surface,capacity:count(tags.capacity ?? f.tags.capacity) ?? 0,
      accessible:count(tags['capacity:disabled']),trucks:count(tags['capacity:hgv'] ?? tags['capacity:truck']),
      lit:tags.lit,
    });
    for (let i=n;i<out.parkingFar.length;i++) if (overlaps(out.parkingFar[i].box,padded)) out.parking.push(out.parkingFar[i]);
  };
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
      const tags=(f.raw ?? parse(f.tags.source_tags)),cls=f.tags.class ?? '';
      if (f.type===2 && cls==='tree_row') {
        for (const line of f.geom) out.treeRows.push(line.map(([lat,lon])=>toWorld(lat,lon,origin)));
        continue;
      }
      if (f.type!==3) continue;
      const crop=cropTag(f.tags,tags);
      if (/^(wood|forest)$/.test(cls)) read(out.woods,f,cls,{leafType:tags.leaf_type});
      else if (cls==='wetland') read(out.wetland,f,tags.wetland ?? 'wetland');
      else if (/^(beach|sand|dune)$/.test(cls)) read(out.sand,f,cls);
      else if (/parking/.test(cls) && !['underground','street_side','lane'].includes(tags.parking) && !readDeck(readSite,out,f,tags)) parkingArea(f,tags);
      else if (/^(pitch|track)$/.test(cls)) readSite(out.pitches,f,cls,recreationTags(f.tags,tags));
      else if (cls==='playground') readSite(out.playgrounds,f,cls,recreationTags(f.tags,tags));
      else if (f.tags.subtype==='golf') readGolf(out.golf,f,cls,recreationTags(f.tags,tags));
      else if (crop) read(out.farmland,f,crop);
      else if (GREEN.test(cls)) read(out.land,f,cls);
      else if (tags.amenity==='place_of_worship' || cls==='place_of_worship') read(out.zones,f,cls,{subtype:'religious'});
      else if (ZONES.has(f.tags.subtype)) read(out.zones,f,cls,{subtype:f.tags.subtype});
      // Where games are played: parks, schools, dog parks, stadiums.
      if (/^(pedestrian|plaza)$/.test(cls)) read(out.paved,f,'plaza',{surface:tags.surface});
      if (context.markets) eventArea(f,tags);
      if (GROUNDS.test(cls)) readSite(out.grounds,f,cls,recreationTags(f.tags,tags));
    }
    // Tilled ground as the satellites saw it. It comes with the map, so it is there whenever the map is (the crop labels may be late).
    for (const f of tile.land_cover ?? []) if (f.type===3 && f.tags.subtype==='crop') read(out.cropland,f,'crop');
    for (const f of tile.infrastructure ?? []) {
      const tags=(f.raw ?? parse(f.tags.source_tags));
      if (context.markets) eventArea(f,tags);
      if (f.tags.subtype==='bridge' && f.type!==1 && reaches(f,padded,origin,BRIDGE_REACH)) {readBridgeFeature(out.bridges,f,tags,origin);continue;}
      if (f.type===3 && f.tags.class==='parking' && !['underground','street_side','lane'].includes(tags.parking) && !readDeck(readSite,out,f,tags)) {
        parkingArea(f,tags);
      }
      workOrField(out,f,tags,read,origin,padded);
      const list=POINT_LISTS[f.tags.class];
      if (f.type!==1 || !list) continue;
      if (list==='signals' && !signalPoint({...tags,highway:'traffic_signals'})) continue;
      for (const g of f.geom) {
        const point=toWorld(g[0],g[1],origin),R=POINT_REACH;
        if (point[0]>=padded[0]-R && point[0]<=padded[2]+R && point[1]>=padded[1]-R && point[1]<=padded[3]+R) out[list].push({point,kind:f.tags.class,tags});
        // the road kit's window reaches past the tile's halo (its build holds a block plus 160 m): it reads its map
        // points from everything the wide fetch holds, so a stop sign just outside the halo is seen by every tile alike
        if (point[0]>=padded[0]-SITE_REACH && point[0]<=padded[2]+SITE_REACH && point[1]>=padded[1]-SITE_REACH && point[1]<=padded[3]+SITE_REACH) out.kitPoints[list].push({point,kind:f.tags.class,tags});
      }
    }
  }
  out.pitches.push(...openPitches(layers[3],out.pitches,grow(SITE_REACH),origin));
  // Centres and sizes over a wider reach decide how built-up a street is.
  out.built=[];
  const footprint=footprintReader(origin);
  for (const tile of layers[0]) for (const f of tile.building ?? []) if (f.type===3 && reaches(f,padded,origin,BUILT_REACH)) for (const p of f.geom) {
    const {outer,box}=footprint(p);
    // `solid`: something a street must keep clear of, however far off it stands.
    if (overlaps(box,padded,BUILT_REACH)) out.built.push({id:f.tags.id ?? f.id,box,area:(box[2]-box[0])*(box[3]-box[1])*.75,outer,solid:!(f.tags.min_height>2) && !/^(roof|canopy|shelter|kiosk)$/.test(f.tags.class ?? '') && !/^(true|1)$/.test(String(f.tags.is_underground ?? '')) && (box[2]-box[0])*(box[3]-box[1])>90});
  }
  Object.assign(out,selectBuildings(layers[0],layers[3],owned,origin,{read:footprint}));
  // Footprints just outside the window still shape driveways, lots and clearances.
  out.nearBuildings=selectBuildings(layers[0],layers[3],padded,origin,{touching:true,read:footprint}).buildings;
  // Where games are watched the whole ground is read, stands beyond the window too (gen/venues): only where the map has a stand or a building round a field.
  const held=(p,b)=>b.box[0]<p.box[0] && b.box[1]<p.box[1] && b.box[2]>p.box[2] && b.box[3]>p.box[3];
  const stands=layers[0].some(tile=>(tile.building ?? []).some(f=>STAND.test(f.tags.class ?? '') && reaches(f,padded,origin,SITE_REACH))) ||
    out.grounds.some(g=>g.kind==='stadium' && areaOf(g)<16000) || out.built.some(b=>b.area>7000 && out.pitches.some(p=>held(p,b)));
  out.stands=stands?selectBuildings(layers[0],[],grow(SITE_REACH),origin,{touching:true,read:footprint}).buildings.filter(b=>b.area>90)
    .map(b=>({id:b.id,outer:b.outer,holes:b.holes ?? [],box:b.box,area:b.area,kind:b.kind,name:b.name,height:b.height || 0,stand:STAND.test(b.kind),plain:!b.kind && !b.name})):[];
  offPitches(out);
  applyGarages(out,owned,padded);
  // Fences are drawn panel by panel, so every tile a fence crosses must know it.
  const around=discoverLandmarks(layers[2],[],grow(SITE_REACH),origin),wide=around.features;
  if (out.marketSites?.length) {
    // Check a neighbouring tile's fixtures before accepting a pitch at a seam.
    out.marketFixtures=wide.filter(p=>p.point).map(p=>p.point).concat(around.trees);
  }
  // Evidence of a road's pole line: mapped distribution lines and poles (gen/props).
  out.utilityLines=(around.utilityLines ?? []).map(points=>({points,box:extent(points)}));
  out.powerPoles=wide.filter(f=>f.point && f.kind==='power_pole').map(f=>f.point);
  out.noiseBarriers=wide.filter(f=>f.kind==='noise_barrier' && f.points);
  out.barriers=wide.filter(f=>f.kind==='fence' && f.points);
  // Field walls laid of the stones the plough turned up, where the map says so in as many words (gen/rock/field-walls.js).
  out.stoneWalls=wide.filter(f=>f.kind==='wall' && f.points?.length>1 && /dry_?stone|field_?stone|rubble/i.test(f.wallType));
  // Other walls that stand free, and clipped hedges (gen/walls/standing.js, gen/vegetation/foundation.js).
  out.walls=wide.filter(f=>f.kind==='wall' && f.points?.length>1 && !out.stoneWalls.includes(f)).map(f=>({...f,box:f.box ?? extent(f.points)}));
  out.hedges=wide.filter(f=>f.kind==='hedge' && f.points?.length>1);
  // Road barriers mapped as lines: evidence for a freeway's median barrier (gen/roads/medians.js).
  out.guards=wide.filter(f=>/^(guard_rail|jersey_barrier|cable_barrier)$/.test(f.kind) && f.points).map(f=>({kind:f.kind,points:f.points,box:f.box ?? extent(f.points)}));
  out.floodlights=wide.filter(f=>f.kind==='floodlight' && f.point).map(f=>f.point);
  out.streetLamps=wide.filter(f=>f.kind==='street_lamp' && f.point).map(f=>f.point);
  out.pylons=wide.filter(f=>f.point && f.kind==='transmission_tower');
  out.busStops=wide.filter(f=>f.point && /^(bus_stop|bus_shelter)$/.test(f.kind));
  // So are piers and docks, stretch by stretch.
  out.decks=wide.filter(f=>f.profile==='deck' && f.type!==1 && overlaps(f.box ?? extent(f.points ?? f.outer),padded,8));
  for (const k of ['roads','paths']) out[k]=ashore(out[k],out.decks,out.water);
  const {features,trees,bells}=discoverLandmarks(layers[2],layers[3],owned,origin);
  bindWaterTowerFootprints(features,out.buildings,owned);
  bindTowers(features,bells,[out.buildings,out.nearBuildings]);
  // Business and address points, shared by every kit that needs a name or a frontage.
  out.places=readPlaces(layers[4],padded,origin);
  if (out.places.length) out.shopPoints=readShopPoints(layers[3],padded,origin);
  out.addresses=readAddresses(layers[5],padded,origin);
  // A disc golf course is one named point; its park reaches far past a tile.
  out.discGolf=readPlaces(layers[4],grow(GOLF_REACH),origin,t=>/disc_golf_course/.test(`${t.basic_category ?? ''}${typeof t.taxonomy==='string'?t.taxonomy:JSON.stringify(t.taxonomy ?? '')}`)).filter(p=>p.category==='disc_golf_course');
  // Driving ranges, golf entertainment venues and mini golf: their grounds reach far past a tile too (gen/ranges).
  out.golfPlaces=readPlaces(layers[4],grow(GOLF_REACH),origin,t=>/driving_range|miniature_golf|golf_entertainment/.test(`${t.basic_category ?? ''}${typeof t.taxonomy==='string'?t.taxonomy:JSON.stringify(t.taxonomy ?? '')}`) || /top ?golf|drive ?shack|big ?shots golf/i.test(`${t['@name'] ?? ''} ${typeof t.brand==='string'?t.brand:JSON.stringify(t.brand ?? '')}`));
  out.landmarks=features;
  out.airways=await wholeAirways(source,out.airways,padded,origin,context);
  standInWater(out);
  out.sites=readSites(layers[2],padded,origin);
  out.trees=trees;
  return out;
}
