import {BLOCK,flightYear} from './imagery.js';
import {UNKNOWN} from './imagery-store.js';
import {openGround} from '../gen/buildings/absence.js';

// Ask once per relevant photograph. Attach dates to this tile's sampler,
// leaving shared blocks immutable even when the catalogue is unavailable.
/** -> false where a year it asked for did not come. */
export async function dateAbsences(tile,signal,again=false) {
  const {imagery,lidar,origin}=tile;
  if (!imagery?.blockAt || !lidar?.year || !lidar.stats?.absentBuildings?.length) return true;
  const absent=new Set(lidar.stats.absentBuildings),blocks=new Set(),years=new Map();
  const over=([w,n,e,s])=>{
    const list=[];
    for (let j=Math.floor(n/BLOCK);j<=Math.floor(s/BLOCK);j++)
      for (let i=Math.floor(w/BLOCK);i<=Math.floor(e/BLOCK);i++) list.push(imagery.blockAt(i,j));
    return list;
  };
  for (const b of tile.vectors.nearBuildings ?? tile.vectors.buildings) {
    if (!absent.has(b.id) || b.parts) continue;
    // Avoid a catalogue round trip where the answer cannot change the plan.
    // With open ground only a newer map can disagree. With a possible roof
    // only a laser flight later than the map could override the photograph.
    if (openGround(b,tile) ? !(b.sourceYear>lidar.year) : b.sourceYear>=lidar.year) continue;
    for (const block of over(b.box)) if (block?.stamp && block.source.startsWith('naip')) blocks.add(block);
  }
  await Promise.all([...blocks].map(async block=>{
    years.set(block,await flightYear(block,origin,signal,{again}));
  }));
  imagery.yearOf=box=>{
    const list=over(box),year=years.get(list[0]);
    return year && list.every(block=>years.get(block)===year)?year:null;
  };
  return ![...years.values()].includes(UNKNOWN);
}
