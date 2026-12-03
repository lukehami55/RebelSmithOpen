import {laneLine} from '../roads/flare.js';
import {corridor} from '../ground/clip.js';
import {laneOffsets} from '../roads/offsets.js';

// A run of contiguous parallel lanes has one outer envelope. Keep opposing runs separate at a median.
export function protectedLanes(edge,margin=.25) {
  const {width,forward,backward}=laneOffsets(edge);
  const out=[];
  for (const offsets of [forward,backward.map(o=>-o)]) {
    if (!offsets.length) continue;
    const first=offsets[0],last=offsets.at(-1),mid=(first+last)/2,r=Math.abs(last-first)/2+Math.max(1.28,width/2+margin);
    out.push(corridor(mid?laneLine(edge,edge.points,mid):edge.points,r,{cap:'round'}));
  }
  return out;
}
