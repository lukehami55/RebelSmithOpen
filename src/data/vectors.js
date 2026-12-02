// Decodes map tiles into the metre-space features of one window. Nothing here
// invents geometry: it reads, clips tile seams, joins and classifies.
import {extent,overlaps,toWorld} from './geography.js';
import {selectBuildings,bindWaterTowerFootprints} from './building-footprints.js';
import {discoverLandmarks} from './landmarks.js';
import {cropTag} from './crop-data.js';
import {readAddresses,readPlaces} from './places.js';

const parse=value=>{
  if (!value) return {};
  if (typeof value==='object') return value;
  try {return JSON.parse(value) ?? {};} catch {return {};}
};
const DRIVE=new Set(['motorway','trunk','primary','secondary','tertiary','residential','unclassified','living_street','service','unknown','track']);
// Junctions outside the window still decide how an edge is split.
const ROAD_REACH=420;
const WALK=new Set(['footway','path','cycleway','pedestrian','steps','bridleway']);

function tileBox([z,x,y]) {
  const n=2**z,lat=row=>Math.atan(Math.sinh(Math.PI*(1-2*row/n)))*180/Math.PI;
  return [x/n*360-180,lat(y+1),(x+1)/n*360-180,lat(y)];
}

// Each tile carries a buffer past its edge. Keep only the part a tile owns, so
// the two halves of a line meet exactly once on the seam.
function clipLine(line,[w,s,e,n]) {
  const out=[];
  let run=[];
  const flush=()=>{if (run.length>1) out.push(run);run=[];};
  for (let i=1;i<line.length;i++) {
    const [ay,ax]=line[i-1],[by,bx]=line[i],dx=bx-ax,dy=by-ay;
    let t0=0,t1=1,keep=true;
    for (const [p,q] of [[-dx,ax-w],[dx,e-ax],[-dy,ay-s],[dy,n-ay]]) {
      if (p===0) {if (q<0) keep=false;continue;}
      if (p<0) t0=Math.max(t0,q/p);else t1=Math.min(t1,q/p);
    }
    if (!keep || t0>=t1) {flush();continue;}
    if (!run.length) run.push([ay+dy*t0,ax+dx*t0]);
    run.push([ay+dy*t1,ax+dx*t1]);
    if (t1<1) flush();
  }
  flush();
  return out;
}

function joinParts(parts) {
  const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.6;
  const chains=parts.map(p=>p.slice());
  for (let changed=true;changed;) {
    changed=false;
    outer: for (let i=0;i<chains.length;i++) for (let j=0;j<chains.length;j++) {
      if (i===j || !near(chains[i].at(-1),chains[j][0])) continue;
      chains[i].push(...chains[j].slice(1));
      chains.splice(j,1);
      changed=true;
      break outer;
    }
  }
  return chains.map(chain=>chain.filter((p,i)=>!i || Math.hypot(p[0]-chain[i-1][0],p[1]-chain[i-1][1])>.05)).filter(c=>c.length>1);
}

const osmWay=sources=>{
  const list=parse(sources);
  const record=Array.isArray(list) && list.find(s=>s.provider==='osm')?.record_id;
  return record?.startsWith('w') ? Number(record.slice(1).split('@')[0]) : 0;
};
const general=(rules,fallback)=>Array.isArray(rules)?(rules.find(r=>!r.between) ?? rules[0])?.value ?? fallback:fallback;

function readRoads(tiles,origin,bounds) {
  const merged=new Map();
  for (const tile of tiles) {
    const box=tileBox(tile.address);
    for (const f of tile.segment ?? []) {
      if (f.type!==2) continue;
      for (const line of f.geom) for (const piece of clipLine(line,box)) {
        const entry=merged.get(f.tags.id) ?? {tags:f.tags,parts:[]};
        entry.parts.push(piece.map(([lat,lon])=>toWorld(lat,lon,origin)));
        merged.set(f.tags.id,entry);
      }
    }
  }
  const roads=[],paths=[],rails=[];
  for (const [id,{tags:t,parts}] of merged) {
    const flags=String(t.road_flags ?? '')+String(t.rail_flags ?? '');
    const restrictions=parse(t.access_restrictions);
    const denied=Array.isArray(restrictions) && restrictions.find(r=>!r.between && r.access_type==='denied' &&
      Object.keys(r.when ?? {}).length===1 && r.when.heading);
    const width=Number(general(parse(t.width_rules)));
    const common={osm:osmWay(t.sources),name:t['@name'] ?? '',surface:String(general(parse(t.road_surface),t.road_surface ?? '')),
      bridge:flags.includes('is_bridge'),tunnel:flags.includes('is_tunnel'),level:Number(general(parse(t.level_rules),0)) || 0,
      width:width>1.5 && width<40?width:undefined};
    joinParts(parts).forEach((points,part)=>{
      const box=extent(points);
      if (!overlaps(box,bounds,ROAD_REACH)) return;
      const item={...common,id:part?`${id}#${part}`:id,points,box};
      if (t.subtype==='rail') {if (!item.tunnel && !/subway/.test(t.class ?? '')) rails.push({...item,kind:t.class});return;}
      if (t.subtype && t.subtype!=='road') return;
      if (DRIVE.has(t.class)) roads.push({...item,cls:t.class,link:t.subclass==='link' || flags.includes('is_link'),
        service:t.class==='service'?t.subclass ?? '':'',oneway:denied?(denied.when.heading==='backward'?1:-1):0,
        construction:flags.includes('is_under_construction')});
      else if (WALK.has(t.class)) paths.push({...item,cls:t.class,sidewalk:t.subclass==='sidewalk',
        crosswalk:t.subclass==='crosswalk' || t.subclass==='cycle_crossing'});
    });
  }
  return {roads:roads.filter(r=>!r.construction && !r.tunnel),paths:paths.filter(p=>!p.tunnel),rails};
}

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

const GREEN=/^(park|grass|meadow|recreation_ground|cemetery|garden|village_green|scrub|heath|shrub|grassland)$/;
const ZONES=new Set(['residential','developed','education','medical','religious','campground','military','transportation','entertainment']);
const POINT_LISTS={crossing:'crossings',stop:'stops',give_way:'stops',traffic_signals:'signals'};

/** Features overlapping `padded`. `buildings`, `landmarks` and `trees` are owned
 *  by `owned` (centre inside), so adjoining tiles never build one twice. */
export async function loadVectors(source,owned,padded,origin,geoBox,context) {
  const themes=['buildings','transportation','base','open','places','addresses'];
  const fetched=await Promise.allSettled(themes.map(t=>source.theme(t,geoBox,context)));
  context.signal.throwIfAborted();
  const errors=fetched.flatMap((f,i)=>f.status==='rejected'?[`${themes[i]}: ${f.reason.message}`]:f.value.errors);
  if (fetched.slice(0,4).every(f=>f.status==='rejected')) throw new Error(errors[0]);
  const layers=fetched.map(f=>f.status==='fulfilled'?f.value.tiles:[]);
  const read=polygonReader(origin,padded);
  const out={...readRoads(layers[1],origin,padded),water:[],streams:[],woods:[],land:[],zones:[],parking:[],pitches:[],pools:[],
    playgrounds:[],farmland:[],wetland:[],sand:[],golf:[],crossings:[],stops:[],signals:[],treeRows:[],errors};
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
      else if (/^(pitch|track)$/.test(cls)) read(out.pitches,f,cls,{sport:tags.sport ?? '',surface:f.tags.surface ?? tags.surface ?? ''});
      else if (cls==='playground') read(out.playgrounds,f,cls);
      else if (f.tags.subtype==='golf') read(out.golf,f,cls);
      else if (crop) read(out.farmland,f,crop);
      else if (GREEN.test(cls)) read(out.land,f,cls);
      else if (ZONES.has(f.tags.subtype)) read(out.zones,f,cls,{subtype:f.tags.subtype});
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
  // Centres and sizes over a wider reach decide how built-up a street is.
  out.built=[];
  for (const tile of layers[0]) for (const f of tile.building ?? []) if (f.type===3) for (const p of f.geom) {
    const box=extent(p.outer.map(([lat,lon])=>toWorld(lat,lon,origin)));
    if (overlaps(box,padded,ROAD_REACH)) out.built.push({box,area:(box[2]-box[0])*(box[3]-box[1])*.75});
  }
  Object.assign(out,selectBuildings(layers[0],layers[3],owned,origin));
  // Footprints just outside the window still shape driveways, lots and clearances.
  out.nearBuildings=selectBuildings(layers[0],layers[3],padded,origin).buildings;
  const {features,trees}=discoverLandmarks(layers[2],layers[3],owned,origin);
  bindWaterTowerFootprints(features,out.buildings,owned);
  // Business and address points, shared by every kit that needs a name or a frontage.
  out.places=readPlaces(layers[4],padded,origin);
  out.addresses=readAddresses(layers[5],padded,origin);
  out.landmarks=features;
  out.trees=trees;
  return out;
}
