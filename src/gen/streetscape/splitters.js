import {overlaps} from '../../data/geography.js';
import {protectedLanes} from './lane-space.js';
import {polygonRegion,subtract} from '../ground/clip.js';
import {areaOf,boundsOf,centroid,insideShape,rectFrame,shapes} from '../recreation/geometry.js';
import {readIsland,standsOut,roundSlip,recoveredSlips} from './islands.js';

// A slip and its two junction arms enclose a triangular pocket, even when the fillets cover it.
export function junctionIslands(tile,network) {
  const fitted=recoveredSlips(tile,network),out=[...fitted],seen=new Set();
  for (const node of network.nodes.values()) {
    if (node.edges.length<3 || !overlaps([node.x,node.z,node.x,node.z],tile.bounds,55)) continue;
    const arms=node.edges.filter(q=>q.edge.oneway && !q.edge.bridge && !q.edge.roundabout && q.edge.length<62);
    for (const a of arms) for (const b of arms) {
      if (!a.out || b.out || a.edge===b.edge) continue;
      const na=a.edge.b,nb=b.edge.a;
      if (na===nb || na===node || nb===node) continue;
      const link=na.edges.find(q=>(q.out?q.edge.b:q.edge.a)===nb && !q.edge.bridge);
      if (!link || link.edge.length>48) continue;
      const onRound=link.edge.roundabout,slip=[a.edge,b.edge,link.edge].some(e=>e.link);
      if (!onRound && !slip) continue;
      const key=[na.key,nb.key,node.key].sort().join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      const outer=[...a.edge.points.slice(0,-1),...(link.out?link.edge.points:link.edge.points.toReversed()).slice(0,-1),...b.edge.points.slice(0,-1)],p={outer,holes:[]},box=boundsOf(outer);
      if (areaOf(p)>680) continue;
      const lanes=[];
      for (const e of network.edges) if (!e.bridge && overlaps(e.box,box,e.half+1)) {
        lanes.push(...protectedLanes(e));
      }
      for (const q of shapes(subtract(polygonRegion([p]),...lanes))) {
        if (areaOf(q)<3.5 || rectFrame(q.outer).hv<.65) continue;
        if (fitted.some(i=>insideShape(i.x,i.z,q))) continue;
        const [x,z]=centroid(q.outer),obs=readIsland(tile,q);
        if (obs && !onRound && !obs.paint && obs.fill==='concrete' && !obs.tan && !standsOut(tile,q)) continue;
        if (!obs || [...tile.vectors.nearBuildings,...tile.vectors.water,...tile.vectors.parking].some(p=>insideShape(x,z,p))) continue;
        const body=!onRound && obs.fill==='concrete'?roundSlip(q):q;
        out.push({...body,...obs,box:boundsOf(body.outer),x,z,form:onRound?'splitter':'channelising',curb:obs.paint?0:.14,mound:0,apron:.16,pitch:1.8});
      }
    }
  }
  return out;
}
