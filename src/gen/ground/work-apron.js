import {overlaps} from '../../data/geography.js';
import * as clip from './clip.js';

// In a rail-side industrial yard a broad, unmarked service drive beside
// a hall is working space. Stored pallets and trailers can repeat at a
// car's pitch. Keep the observed paving, but leave room to swing a rig.
export function workApron({vectors:v,padded},edges,lots) {
  if (!lots.length || !v.rails?.length) return [];
  const access=edges.filter(e=>e.cls==='service' && !e.service && !e.bridge && !e.tunnel &&
    e.half>=4.5 && e.length>30 && overlaps(e.box,padded,14));
  if (!access.length) return [];
  const zones=v.zones.filter(p=>/^(industrial|works|depot|port)$/.test(p.kind) && overlaps(p.box,padded));
  const halls=v.nearBuildings.filter(b=>b.area>=1400 && b.outer && overlaps(b.box,padded,36));
  const rails=v.rails.filter(r=>!r.bridge && !r.tunnel && r.points?.length>1 && overlaps(r.box,padded,52));
  if (!zones.length || !halls.length || !rails.length) return [];
  const corridors=(list,width)=>clip.union(...list.map(e=>clip.corridor(e.points,width(e),{cap:'round'})));
  let part=clip.intersect(lots,corridors(access,e=>e.half+7));
  if (!part.length) return [];
  part=clip.intersect(part,clip.polygonRegion(zones));
  part=clip.intersect(part,clip.offset(clip.polygonRegion(halls),36));
  part=clip.intersect(part,corridors(rails,()=>52));
  // Passenger facilities take precedence, including the banks either side
  // of an explicit aisle even when there is no mapped lot polygon.
  const aisles=edges.filter(e=>e.service==='parking_aisle' && overlaps(e.box,padded,12));
  const parking=clip.polygonRegion(v.parking.filter(p=>overlaps(p.box,padded,2)));
  return clip.intersect(lots,clip.subtract(clip.dropSmall(part,90),clip.offset(parking,1),corridors(aisles,()=>11)));
}
