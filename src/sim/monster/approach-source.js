// What the map knows of the streets, the water and the houses about a pin, for approach.js. Read by the world's own sources.
import {computeWorldOrigin,geoBounds,toGeo,toWorld,withinUsCoverage} from '../../data/geography.js';
import {MapSource} from '../../data/sources.js';
import {loadSegments,readWays} from '../../data/roads.js';
import {insideOf,pickBuilding,planApproach} from './approach.js';

const REACH=960; // the raster is about the building, which may be a way off the click
const WIDTH={motorway:22,trunk:18,primary:15,secondary:13,tertiary:11,unclassified:8.4,residential:9,living_street:7.2,service:5,pedestrian:9};
const tall=t=>Number(t.height ?? t.render_height) || (Number(t.num_floors ?? t.levels) || 0)*3.4 || 6;

const source=new MapSource(()=>{});
source.tiles.count=16;

let known=null; // the ground read last, for the same building asked for again from another side
/** from: {lat,lon} where the player wants it to start, or null. {path:[[lat,lon],...], length, from, building:{rings:[[[lat,lon],...]], at:[lat,lon] well inside it, height, name}}: the building meant
 *  by a click on the map, and the way it will come to it. */
export async function loadApproach(place,signal,from=null) {
  const {origin,features,rings,at:[px,pz],building}=known?.place.lat===place.lat && known.place.lon===place.lon?known:await survey(place,signal);
  const geo=([x,z])=>toGeo(x+px,z+pz,origin),start=from && toWorld(from.lat,from.lon,origin),plan=planApproach({...features,start:start && [start[0]-px,start[1]-pz]});
  return {...plan,path:plan.path.map(geo),building:{rings:rings.map(r=>r.map(geo)),at:geo([0,0]),...building}};
}
/** What stands and runs about the building meant by a click, and that building; all about its middle. */
async function survey(place,signal) {
  signal.throwIfAborted();
  if (!withinUsCoverage(place.lat,place.lon)) throw new Error('Choose a place in the lower 48 states.');
  const origin=computeWorldOrigin(place.lat,place.lon),[px,pz]=toWorld(place.lat,place.lon,origin),bounds=[px-REACH,pz-REACH,px+REACH,pz+REACH],box=geoBounds(bounds,origin),context={signal,count() {}};
  const read=(list,f,more)=>{for (const p of f.geom) if (p.outer?.length>2) list.push({outer:p.outer.map(([lat,lon])=>{const [x,z]=toWorld(lat,lon,origin);return [x-px,z-pz];}),holes:(p.holes ?? []).map(r=>r.map(([lat,lon])=>{const [x,z]=toWorld(lat,lon,origin);return [x-px,z-pz];})),...more});};
  const asked=await Promise.allSettled([loadSegments(source,bounds,origin,box,context,{whole:false}),source.theme('base',box,context),source.theme('buildings',box,context)]);
  signal.throwIfAborted();
  if (asked.every(a=>a.status==='rejected')) throw new Error('Unable to load the map. Check the connection and try again.',{cause:asked[0].reason});
  const [streets,base,houses]=asked.map(a=>a.status==='fulfilled'?a.value:null),water=[],buildings=[];
  const roads=streets?readWays(streets.segments,origin,bounds).roads.filter(r=>!r.tunnel && !r.construction).map(r=>({points:r.points.map(([x,z])=>[x-px,z-pz]),width:r.width ?? WIDTH[r.cls] ?? 6})):[];
  for (const tile of base?.tiles ?? []) for (const f of tile.water ?? []) if (f.type===3 && !/swimming_pool|wetland|fountain/.test(f.tags.class)) read(water,f);
  for (const tile of houses?.tiles ?? []) for (const f of tile.building ?? []) if (f.type===3) read(buildings,f,{height:tall(f.tags),id:f.tags.id ?? f.id,name:f.tags['@name'] ?? f.tags.name ?? ''});
  if (!houses) throw new Error('The buildings here could not be loaded. Try again.',{cause:asked[2].reason});
  const chosen=pickBuilding(buildings);
  if (!chosen) throw new Error('Click a building to protect.');
  // A tile's edge may cut it in two: all of it that carries its name. The way is worked out about its middle.
  const rings=buildings.filter(b=>b===chosen || chosen.id!==undefined && b.id===chosen.id).map(b=>b.outer),[mx,mz]=insideOf(chosen.outer),off=points=>points.map(([x,z])=>[x-mx,z-mz]);
  const about=rings.map(off),features={roads:roads.map(r=>({...r,points:off(r.points)})),water:water.map(w=>({...w,outer:off(w.outer),holes:w.holes.map(off)})),buildings:buildings.map(b=>({...b,outer:off(b.outer)})),rings:about};
  // Where the streets or the water did not come it is asked for again the next time.
  const found={place:{lat:place.lat,lon:place.lon},origin,features,rings:about,at:[px+mx,pz+mz],building:{height:chosen.height,name:chosen.name}};
  if (streets && base) known=found;
  return found;
}
