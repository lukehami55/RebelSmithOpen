import {pointAt,project} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {areaOf,boundsOf,centroid,grow,rectFrame,shapes} from '../recreation/geometry.js';
import {corridor,polygonRegion,subtract} from '../ground/clip.js';
import {protectedLanes} from './lane-space.js';
import {readIsland} from './islands.js';

function islandParts(tile,network,ribbon,form,mapped) {
  const box=boundsOf(ribbon),keep=[];
  if (!overlaps(box,tile.bounds,4)) return [];
  for (const e of network.edges) if (!e.bridge && overlaps(e.box,box,e.half+1)) {
    keep.push(...protectedLanes(e,.12));
    if (e.oneway) keep.push(corridor(e.points,Math.max(1.85,e.half-.22),{cap:'round'}));
  }
  for (const p of tile.vectors.paths ?? []) if (p.crosswalk && overlaps(p.box,box,2)) keep.push(corridor(p.points,Math.max(.95,(p.width ?? 2.4)/2),{cap:'square'}));
  const f=rectFrame(ribbon);
  for (const c of tile.vectors.crossings ?? []) {
    const p=c.point ?? c;
    if (!overlaps(box,[...p,...p],5)) continue;
    const [u,v]=f.local(...p);
    if (Math.abs(v)>f.hv+4 || Math.abs(u)>f.hu-.6) continue;
    keep.push(polygonRegion([{outer:f.rect(u-1.15,-f.hv-.5,u+1.15,f.hv+.5)}]));
  }
  const out=[];
  for (const shape of shapes(subtract(polygonRegion([{outer:ribbon}]),...keep))) {
    if (areaOf(shape)<2.6 || rectFrame(shape.outer).hv<.42) continue;
    const obs=readIsland(tile,shape,mapped);
    if (!obs) continue;
    const [x,z]=centroid(shape.outer);
    out.push({...shape,...obs,box:boundsOf(shape.outer),x,z,form,curb:obs.paint?0:.13,apron:.17,mound:0,pitch:2});
  }
  return out;
}
const outward=(e,node)=>e.a===node?e.points:e.points.toReversed();
export function approachIslands(tile,network) {
  const out=[];
  for (const ring of network.rings ?? []) {
    if (!overlaps(ring.box,tile.bounds,55)) continue;
    const [cx,cz]=centroid(ring.outer),arms=ring.approaches.map(e=>{
      const node=e.a.edges.some(q=>q.edge.roundabout)?e.a:e.b,points=outward(e,node),p=pointAt(points,Math.min(18,e.length*.8));
      return {e,node,points,bearing:Math.atan2(p.z-cz,p.x-cx)};
    });
    for (const a of arms) {
      if (!a.e.oneway) {
        if (a.e.service==='driveway' || a.e.length<7) continue;
        const left=[],right=[];
        for (let d=3;d<=Math.min(17,a.e.length*.65);d+=1) {
          const p=pointAt(a.points,d),w=Math.min(1.03,(d-2)*.45,(18-d)*.15);
          left.push([p.x-p.dz*w,p.z+p.dx*w]);right.push([p.x+p.dz*w,p.z-p.dx*w]);
        }
        if (left.length>2) out.push(...islandParts(tile,network,[...left,...right.reverse()],'splitter',true));
        continue;
      }
      if (a.node!==a.e.b) continue;
      const other=arms.filter(b=>b.e.oneway && b.node===b.e.a && Math.cos(b.bearing-a.bearing)>.85)
        .sort((b,c)=>Math.cos(c.bearing-a.bearing)-Math.cos(b.bearing-a.bearing))[0];
      if (!other) continue;
      const left=[],right=[];
      for (let d=2;d<Math.min(140,a.e.length-1);d+=1.5) {
        const p=pointAt(a.points,d),q=project(other.points,p.x,p.z);
        if(q.distance>22 || q.s>=other.e.length-.5 || q.distance<2.5) break;
        left.push([p.x,p.z]);right.push([q.x,q.z]);
      }
      if (left.length<3) continue;
      const bed=grow({outer:[...left,...right.reverse()],holes:[]},-.2)[0];
      if (bed) out.push(...islandParts(tile,network,bed.outer,'splitter',true));
    }
  }
  return out;
}
