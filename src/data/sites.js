// Working places the map names but no older kit builds: farms, yards, airfields, utilities, resting grounds, platforms, launches.
// Reads and classifies only. `tags` keeps the source's own words for the kits.
import {extent,overlaps,toWorld} from './geography.js';
import {nearby} from './nearby.js';

const parse=value=>{
  if (!value) return {};
  if (typeof value==='object') return value;
  try {return JSON.parse(value) ?? {};} catch {return {};}
};
const RULES=[
  [/^roller_coaster$/,'attraction'],
  [/^(runway|taxiway|taxilane|apron|helipad|heliport|windsock)$/,'air'],
  [/^(airport|aerodrome|airstrip|airfield|municipal_airport|private_airport|regional_airport|international_airport|military_airport|seaplane_airport)$/,'airport'],
  [/^(substation|transformer|switchgear)$/,'substation'],
  [/^(wastewater_plant|sewage|water_works|settling_basin|clarifier|wastewater)$/,'wastewater'],
  [/^(orchard)$/,'orchard'],[/^(vineyard)$/,'vineyard'],[/^(plant_nursery|greenhouse_horticulture|greenhouse)$/,'nursery'],[/^(allotments)$/,'allotments'],
  [/^(farmland|farmyard|farm|animal_keeping|meadow|paddock)$/,'farm'],
  [/^(cemetery|grave_yard)$/,'cemetery'],
  [/^(quarry|mineshaft|salt_pond|spoil_heap|landfill)$/,'quarry'],[/^(construction|brownfield|greenfield)$/,'construction'],
  [/^(industrial|works|depot|container_terminal|port|logistics|storage|warehouse|garages)$/,'industrial'],
  [/^(bus_depot|bus_station)$/,'depot'],[/^(railway|rail_yard)$/,'railyard'],
  [/^(platform|railway_station|railway_halt|subway_station|tram_stop|light_rail_station)$/,'platform'],
  [/^(slipway|boat_ramp)$/,'ramp'],[/^(breakwater|groyne|jetty|mole)$/,'jetty'],[/^(marina|boatyard)$/,'marina'],
  [/^(camp_site|campground|camp_pitch|caravan_site|summer_camp)$/,'camp'],
  [/^(solar_panel|solar|photovoltaic|solar_farm|solar_plant)$/,'solar'],
  [/^(traffic_island|roundabout|traffic_calming|speed_bump|speed_hump|speed_table)$/,'street'],
  [/^(swimming_area|beach_resort|water_park|miniature_golf|stadium|grandstand|bleachers)$/,'leisure'],
];
const WORDS=['aeroway','power','landuse','man_made','leisure','railway','public_transport','waterway','amenity','tourism','industrial','traffic_calming','generator:source','plant:source','building'];
export const REACH=140;

function kindOf(tags,raw) {
  if (raw.power==='generator' && raw['generator:source']==='solar' || raw.power==='plant' && raw['plant:source']==='solar') return 'solar';
  for (const word of [tags.class,...WORDS.map(k=>raw[k]),tags.subtype]) {
    if (!word) continue;
    for (const [test,kind] of RULES) if (test.test(word)) return kind;
  }
  return null;
}

/** [{id,kind,cls,type:'point'|'line'|'area',point?,points?,outer?,holes?,box,name,tags,raw}] over `bounds` grown by REACH. */
export function readSites(tiles,bounds,origin) {
  const out=[],seen=new Set(),near=bounds.map((v,i)=>i<2?v-REACH:v+REACH),world=ring=>ring.map(([lat,lon])=>toWorld(lat,lon,origin));
  for (const tile of tiles) for (const layer of ['infrastructure','land_use','land','water']) for (const f of nearby(tile[layer],near,origin)) {
    const raw=parse(f.tags.source_tags),kind=kindOf(f.tags,raw);
    if (!kind || /^(underground|indoor)$/.test(raw.location ?? '')) continue;
    const base={id:String(f.tags.id ?? f.id),kind,cls:f.tags.class ?? '',subtype:f.tags.subtype ?? '',layer,name:f.tags['@name'] ?? '',tags:f.tags,raw};
    const keep=(type,box,rest)=>{
      const key=`${kind}:${base.id}:${type}:${box.map(v=>Math.round(v)).join(',')}`;
      if (seen.has(key) || !overlaps(box,near)) return;
      seen.add(key);out.push({...base,type,box,...rest});
    };
    if (f.type===1) for (const [lat,lon] of f.geom) {const p=toWorld(lat,lon,origin);keep('point',[p[0],p[1],p[0],p[1]],{point:p});}
    else if (f.type===2) for (const line of f.geom) {const points=world(line);if (points.length>1) keep('line',extent(points),{points});}
    else for (const p of f.geom) {const outer=world(p.outer);if (outer.length>2) keep('area',extent(outer),{outer,holes:p.holes.map(world)});}
  }
  return out;
}
export const sitesOf=(tile,...kinds)=>(tile.vectors.sites ?? []).filter(s=>kinds.includes(s.kind));
