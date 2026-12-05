// What the street engine planned, in world metres: every street's lanes left to right and every junction's outline.
import {toWorld} from '../../data/geography.js';

// The engine's plane: x east, y south, 0.1 mm units, from the corner of its bounds, scaled by great-circle lengths of the bounds' sides.
const R=6371000,rad=Math.PI/180;
const haversine=(lon1,lat1,lon2,lat2)=>{
  const a=Math.sin((lat2-lat1)*rad/2)**2+Math.cos(lat1*rad)*Math.cos(lat2*rad)*Math.sin((lon2-lon1)*rad/2)**2;
  return 2*R*Math.asin(Math.sqrt(a));
};
export function planeOf({min_lon,min_lat,max_lon,max_lat},origin) {
  const width=haversine(min_lon,min_lat,max_lon,min_lat),height=haversine(min_lon,min_lat,min_lon,max_lat);
  return ({x,y})=>toWorld(min_lat+(height-y/1e4)/height*(max_lat-min_lat),min_lon+x/1e4/width*(max_lon-min_lon),origin);
}

// Lane kinds as the kit knows them.
const KIND={Driving:'lane',Parking:'parking',Biking:'bike',Bus:'bus',SharedLeftTurn:'centre',Shoulder:'shoulder',Sidewalk:'walk',Footway:'walk',SharedUse:'walk',
  Construction:'lane',LightRail:'rail',Buffer:'buffer'};
const kindOf=lt=>typeof lt==='string'?KIND[lt] ?? 'buffer':'Parking' in lt?'parking':'Buffer' in lt?lt.Buffer==='Curb'?'curb':'buffer':KIND[Object.keys(lt)[0]] ?? 'buffer';
const turnsOf=bits=>bits;

/** {roads:[{id,ways:[wayId],line,lanes:[{kind,dir,width,turns}],src,dst,trim:[start,end],layer}], junctions:Map(id->{id,ring,kind,control,roads})} */
export function readPlan(json,origin) {
  const net=typeof json==='string'?JSON.parse(json):json,at=planeOf(net.gps_bounds,origin),pts=l=>(l?.pts ?? []).map(at);
  const roads=[],junctions=new Map();
  for (const [,r] of net.roads) roads.push({id:r.id,ways:r.osm_ids,line:pts(r.center_line),ref:pts(r.reference_line),placement:r.reference_line_placement,
    lanes:r.lane_specs_ltr.map(l=>({kind:kindOf(l.lt),dir:/^F/.test(l.dir)?1:/^B/.test(l.dir)?-1:0,width:l.width/1e4,turns:turnsOf(l.allowed_turns),lt:l.lt})),
    src:r.src_i,dst:r.dst_i,trim:[r.trim_start/1e4,r.trim_end/1e4],layer:r.layer,highway:r.highway_type,internal:r.internal_junction_road});
  for (const [,i] of net.intersections) junctions.set(i.id,{id:i.id,ring:pts(i.polygon?.rings?.[0]),kind:i.kind,control:i.control,roads:i.roads});
  return {roads,junctions};
}
