import {project} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {intersect,offset,polygonRegion,rectRegion,subtract} from '../ground/clip.js';
import {areaOf,boundsOf,centroid,convexHull,insideShape,makeFrame,shapes} from '../recreation/geometry.js';
import {lightness} from '../recreation/palette.js';
import {protectedLanes} from './lane-space.js';

// A junction fillet can consume most of a small slip island. Recover the
// enclosed space between the running lanes, never an open shoulder or bay.
export function slipRefuge(tile,network,shape,narrow) {
  const [x,z]=centroid(shape.outer),box=boundsOf(shape.outer).map((v,i)=>v+(i<2?-14:14));
  const lanes=[],arms=[];
  for (const e of network.edges) if (!e.bridge && overlaps(e.box,box,e.half+1)) {
    lanes.push(...protectedLanes(e));
    if (e.oneway && !e.link && !e.freeway && e.rank>=5) arms.push(e);
  }
  if (arms.length<2) return;
  const pocket=shapes(subtract(rectRegion(box),...lanes)).find(p=>insideShape(x,z,p));
  // The lane envelope includes the uncurbed tapers at both ends of
  // the slip. Only the finished island needs to meet the area limit.
  if (!pocket || pocket.holes.length || areaOf(pocket)>(narrow?520:780)) return;
  const bounds=boundsOf(pocket.outer);
  if (bounds.some((v,i)=>Math.abs(v-box[i])<.01)) return;
  const clear=shapes(intersect(polygonRegion([shape]),polygonRegion([pocket])));
  const result={clear:clear.length===1?clear[0]:null};
  const [arm,...rest]=arms.map(e=>({...project(e.points,x,z),rank:e.rank})).sort((a,b)=>b.rank-a.rank || a.distance-b.distance);
  const across=!narrow && rest.find(p=>Math.abs(arm.dx*p.dx+arm.dz*p.dz)<.8);
  if (narrow || across) result.fit=fitConcrete(tile,pocket,bounds,arm,across);
  return result;
}

// Measure the extent of pale concrete along and across the main road.
// Ignore stray bright samples (paint, cars), allow for the kerb and
// roll a standard radius inside both the observed limits and the lanes.
function fitConcrete(tile,pocket,bounds,q,across) {
  const road=[],samples=[],c=[];
  for (let i=Math.floor(bounds[0])-2;i<=bounds[2]+2;i+=.5) for (let j=Math.floor(bounds[1])-2;j<=bounds[3]+2;j+=.5) {
    if (!tile.imagery.color(i,j,c) || tile.imagery.ndvi(i,j)>.1) continue;
    if (insideShape(i,j,pocket)) samples.push([i,j,lightness(c)]);
    else road.push(lightness(c));
  }
  if (road.length<20) return;
  const threshold=road.sort((a,b)=>a-b)[road.length>>1]+24;
  const pale=[];
  for (const [i,j,l] of samples) {
    if (l<=threshold) continue;
    let count=0;
    for (const [a,b] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]) {
      if (tile.imagery.color(i+a,j+b,c) && lightness(c)>threshold) count++;
    }
    if (count>=3) pale.push([i,j]);
  }
  // At half-metre spacing, 60 votes represent 15 square metres.
  if (pale.length<60 || pale.length<samples.length*.3) return;
  // At a broad corner the two approaches independently bound the
  // crossing. Trim stray votes at the ends of each measured span.
  const trim=across?Math.floor(pale.length*.02):0,margin=across?.75:.55;
  let room=polygonRegion([pocket]);
  for (const arm of across?[q,across]:[q]) {
    const frame=makeFrame(arm.x,arm.z,arm.dx,arm.dz);
    const local=pale.map(p=>frame.local(...p));
    const u=local.map(p=>p[0]).sort((a,b)=>a-b),v=local.map(p=>p[1]).sort((a,b)=>a-b);
    const outer=frame.rect(u[trim]-margin,v[trim]-margin,u.at(-1-trim)+margin,v.at(-1-trim)+margin);
    room=intersect(room,polygonRegion([{outer}]));
  }
  // The two spans alone leave square shoulders where a diagonal slip
  // peels away. Keep the measured oblique faces too, bridging shadows
  // across the refuge but never extending through the lane envelope.
  // A stripe beside a large refuge can reach the ends of both spans.
  // Where enough of the slab survives a metre inset, use its interior
  // to find the faces, then restore that metre up to the measured limits.
  const core=across?pale.filter(([x,z])=>[[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>
    tile.imagery.color(x+a,z+b,c) && lightness(c)>threshold)):[];
  const inset=core.length>=60 && core.length>=pale.length*.4;
  const hull=polygonRegion([{outer:convexHull(inset?core:pale)}]);
  room=intersect(room,offset(hull,inset?1.05:.4));
  const bodies=shapes(intersect(room,offset(offset(room,-1.2),1.2)));
  if (bodies.length!==1) return;
  const area=areaOf(bodies[0]);
  if (area<15 || area>520 || pale.length*.25<area*.5) return;
  return bodies[0];
}
