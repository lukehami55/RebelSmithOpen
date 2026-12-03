import {readShade,readStands} from './read-park.js';
import {mappedFrames} from './read-mapped.js';
import {assembleStreet} from './assemble.js';
import {boundsOf,makeFrame} from '../recreation/geometry.js';
import {planeOf} from '../recreation/grade.js';

export function planStreetscape(tile) {
  const mapped=mappedFrames(tile),shade=[...mapped.shade,...readShade(tile)],stands=[...mapped.stands,...readStands(tile)];
  const claimed=new Set([...mapped.shade,...mapped.stands].map(o=>o.buildingId));
  tile.streetPlan={shade,stands,claimed};
  if (claimed.size && tile.buildingPlan) tile.buildingPlan={...tile.buildingPlan,buildings:tile.buildingPlan.buildings.filter(p=>!claimed.has(p.id))};
  for (const o of [...shade,...stands]) {
    const f=makeFrame(o.x,o.z,o.ux,o.uz),outer=f.rect(-o.width/2,-o.depth/2,o.width/2,o.depth/2),outline={outer,holes:[],box:boundsOf(outer)};
    (tile.kitOutlines ??= []).push(outline);
    (tile.kitPads ??= []).push({outline,plane:planeOf(tile.rawHeight,outer,.018),ease:1.2});
  }
}
export const generateStreetscape=tile=>assembleStreet(tile,tile.streetPlan ?? {shade:[],stands:[]});
