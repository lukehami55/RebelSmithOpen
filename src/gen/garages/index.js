// Garages kit (worker side): every tile lays its own part of the decks of each parking structure it covers, with their
// paint and parked cars. The shell is the buildings kit's (buildings/highrise.js asks build.js).
import {hydrate} from '../buildings/plan.js';
import {overlaps} from '../../data/geography.js';
import {floorsOf,layoutOf} from './build.js';

/** Before the ground stage: the ground storey is a slab at the street door, so the footprint is graded to it (no grass or hill inside). */
export function planGarages(tile) {
  for (const recipe of tile.buildingPlan?.buildings ?? []) {
    if (recipe.kind!=='parking' || recipe.b?.part || !overlaps(recipe.b.box,tile.padded,8)) continue;
    const p=hydrate(recipe),lay=layoutOf(p,tile);
    if (lay) (tile.kitPads ??=[]).push({outline:{outer:p.reg.ring,holes:[]},plane:{x:0,z:0,y:lay.floor-.02,sx:0,sz:0},ease:1.5});
  }
}

export function generateGarages(tile) {
  const out={meshes:[],instances:[],colliders:[],meta:{garages:0}};
  for (const recipe of tile.buildingPlan?.buildings ?? []) {
    if (recipe.kind!=='parking' || recipe.b?.part || !overlaps(recipe.b.box,tile.bounds,2)) continue;
    const p=hydrate(recipe),lay=layoutOf(p,tile);
    if (!lay) continue;
    const part=floorsOf(lay,p,tile,tile.bounds,`b:${recipe.id}`);
    out.meshes.push(...part.meshes);out.instances.push(...part.instances);out.colliders.push(...part.colliders);
    out.meta.garages++;
  }
  return out;
}
