// What the map knows of the streets, the water and the houses about a pin, for approach.js. Read by the world's own sources.
import {computeWorldOrigin,geoBounds,toGeo,toWorld,withinUsCoverage} from '../../data/geography.js';
import {MapSource} from '../../data/sources.js';
import {loadSegments,readWays} from '../../data/roads.js';
import {planApproach} from './approach.js';

const REACH=900;
const WIDTH={motorway:22,trunk:18,primary:15,secondary:13,tertiary:11,unclassified:8.4,residential:9,living_street:7.2,service:5,pedestrian:9};
const tall=t=>Number(t.height ?? t.render_height) || (Number(t.num_floors ?? t.levels) || 0)*3.4 || 6;

const source=new MapSource(()=>{});
source.tiles.count=16;

/** {path:[[lat,lon],...], length, from}: the way it will come to this place. */
export async function loadApproach(place,signal) {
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
  for (const tile of houses?.tiles ?? []) for (const f of tile.building ?? []) if (f.type===3) read(buildings,f,{height:tall(f.tags)});
  const plan=planApproach({roads,water,buildings});
  return {...plan,path:plan.path.map(([x,z])=>toGeo(x+px,z+pz,origin))};
}
