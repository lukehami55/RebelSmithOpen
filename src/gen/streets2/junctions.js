// Junction outlines from the street engine: where several mapped nodes make one junction (a divided street crossing another, a dog-leg)
// it plans one outline for all of them, so the pavement between the arms' own corners holds no slivers of ground.
import {project} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {isMinor} from '../roads/network.js';

const boxOf=ring=>ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);

/** [{ring, curbed}] over `box`: junctions of three or more streets, each kerbed as the main street through it. */
export function engineJunctions(tile,edges,box) {
  const plan=tile.streetPlan2,out=[];
  if (!plan?.junctions?.length) return out;
  for (const j of plan.junctions) {
    if (j.kind!=='Intersection' || j.roads.length<2) continue;
    const b=boxOf(j.ring);
    if (!overlaps(b,box,2)) continue;
    const x=(b[0]+b[2])/2,z=(b[1]+b[3])/2,r=Math.hypot(b[2]-b[0],b[3]-b[1])/2;
    let main=null,count=0,divided=false;
    for (const e of edges) {
      if (e.bridge || e.service==='driveway' || !overlaps(e.box,b,4)) continue;
      const q=project(e.points,x,z);
      if (!q || q.distance>r+2) continue;
      count++;
      // Between the carriageways of a divided street lies a median whose nose the junction must not pave over.
      if (e.divided || e.median || e.oneway && !e.link && e.rank>=5) divided=true;
      if (!main || !isMinor(e) && (isMinor(main) || e.rank>main.rank)) main=e;
    }
    // A junction on a deck, or one of drives only, is no street corner of ours.
    if (!main || count<3 || divided || isMinor(main) || main.level>0) continue;
    out.push({ring:j.ring,curbed:main.curbed,box:b});
  }
  return out;
}
