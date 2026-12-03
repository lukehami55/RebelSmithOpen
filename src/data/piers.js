// A street or walk mapped along a pier is the pier's own deck (gen/water/docks.js): laid on the sea bed it would lie under water.
import {insidePolygon,overlaps} from './geography.js';
import {samples} from '../core/line.js';

/** Ways that do not lie on a mapped pier over water. Ways called bridges keep their own decks. */
export function ashore(ways,piers,water) {
  const list=piers.filter(d=>d.outer && d.kind==='pier').map(d=>({...d,holes:d.holes ?? []})),wet=water.filter(w=>w.outer);
  if (!list.length) return ways;
  return ways.filter(r=>{
    if (r.bridge || !list.some(d=>overlaps(d.box,r.box))) return true;
    const pts=samples(r.points,6),on=pts.filter(p=>list.some(d=>insidePolygon(p.x,p.z,d)) && wet.some(w=>insidePolygon(p.x,p.z,w))).length;
    return on<pts.length*.6;
  });
}
