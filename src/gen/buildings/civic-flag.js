import {BUILD} from '../landmarks/structures.js';
import {spaceOf} from '../../world/clearance.js';

// Stand beside the entrance, outside the walk, never between appliances
// and their street. Leave existing mapped poles alone.
export function civicFlag(sink,p,tile,e,door,h,canopy=0) {
  if (!tile.surfaceAt || !tile.vectors || !tile.padded) return;
  const height=Math.max(5.5,Math.min(8,h+1.5)),space=spaceOf(tile);
  const start=p.station?.start,end=start+p.station?.count*p.station?.step;
  // Keep the whole flag outside a school's name board, even broadside.
  const offsets=canopy?[-6.9,6.9,-8.5,8.5]:[-2.65,2.65,-4.4,4.4];
  for (const delta of offsets) {
    const s=door+delta;
    if (s<-.5 || s>e.len+.5 || p.station && s>start-.6 && s<end+.6) continue;
    for (const d of [Math.max(3.9,canopy+.75),2.35]) {
      if (d<canopy+.65) continue;
      const [x,z]=e.at(s,d);
      if (!space.known(x,z) || !/^(ground|hard|grass|lawn)$/.test(tile.surfaceAt(x,z))) continue;
      if (tile.vectors.landmarks?.some(l=>l.kind==='flagpole' && l.box && Math.hypot(x-l.box[0],z-l.box[1])<22)) return;
      if (space.blocker('stand',{x,z,r:.3},{road:1,y1:height})) continue;
      space.claim('stand',{x,z,r:.3},{id:'b:'+p.id,owner:'b:'+p.id,y1:height});
      BUILD.flagpole(sink,{height,seed:p.seed},x,z,tile.height(x,z));
      return;
    }
  }
}
