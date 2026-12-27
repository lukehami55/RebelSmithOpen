// Where a letter box stands on its post: at the mouth of a home's drive. Beside a country road that is the road's own edge, so that the carrier
// reaches it from the car, and the drive may be a long one that is mapped as a way of its own.
import {project} from '../../core/line.js';
import {ditched} from '../roads/ditches.js';
import {isHome} from '../rural/set-back.js';

/** Mouths [{x,z,dirX,dirZ,width,id,edge}], dir towards the road, of mapped drives that come from a home to a country road. */
export function countryMouths(tile,edges) {
  const out=[],homes=(tile.vectors.nearBuildings ?? []).filter(b=>b.box && b.outer?.length>2 && isHome(b)),[w,n,e,s]=tile.bounds;
  for (const drive of edges) {
    if (drive.service!=='driveway' || drive.points.length<2) continue;
    for (const [node,points] of [[drive.a,drive.points],[drive.b,drive.points.toReversed()]]) {
      const road=node?.edges?.find(q=>ditched(q.edge))?.edge;
      if (!road || node.x<w-20 || node.z<n-20 || node.x>e+20 || node.z>s+20) continue;
      const q=points.find(p=>Math.hypot(p[0]-node.x,p[1]-node.z)>road.half+1.5) ?? points.at(-1),l=Math.hypot(node.x-q[0],node.z-q[1]);
      if (l<1) continue;
      // Its far end is out of sight, or a home stands along it.
      const far=points.at(-1),lost=far[0]<w-40 || far[1]<n-40 || far[0]>e+40 || far[1]>s+40;
      if (!lost && !homes.some(b=>project(drive.points,(b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2).distance<38)) continue;
      const dirX=(node.x-q[0])/l,dirZ=(node.z-q[1])/l;
      out.push({x:node.x-dirX*(road.half+.7),z:node.z-dirZ*(road.half+.7),dirX,dirZ,width:drive.half*2+1.4,id:drive.id,edge:road});
    }
  }
  return out;
}
