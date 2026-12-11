import {project} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {intersect,offset,polygonRegion,rectRegion,subtract} from '../ground/clip.js';
import {areaOf,boundsOf,centroid,insideShape,makeFrame,shapes} from '../recreation/geometry.js';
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
  if (!pocket || pocket.holes.length || areaOf(pocket)>520) return;
  const bounds=boundsOf(pocket.outer);
  if (bounds.some((v,i)=>Math.abs(v-box[i])<.01)) return;
  const clear=shapes(intersect(polygonRegion([shape]),polygonRegion([pocket])));
  // A broad island can have a pale walk through a darker concrete bed.
  // Keep its full footprint, clipping only where it enters a lane.
  const result={clear:clear.length===1?clear[0]:null};
  if (narrow) {
    const [arm]=arms.map(e=>({...project(e.points,x,z),rank:e.rank})).sort((a,b)=>b.rank-a.rank || a.distance-b.distance);
    result.fit=fitConcrete(tile,pocket,bounds,arm);
  }
  return result;
}

// Measure the extent of pale concrete along and across the main road.
// Ignore stray bright samples (paint, cars), allow for the kerb and
// roll a standard radius inside both the observed limits and the lanes.
function fitConcrete(tile,pocket,bounds,q) {
  const f=makeFrame(q.x,q.z,q.dx,q.dz),road=[],samples=[],c=[];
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
    if (count>=3) pale.push(f.local(i,j));
  }
  // At half-metre spacing, 60 votes represent 15 square metres.
  if (pale.length<60 || pale.length<samples.length*.3) return;
  const [u0,v0,u1,v1]=boundsOf(pale);
  const room=intersect(polygonRegion([pocket]),polygonRegion([{outer:f.rect(u0-.55,v0-.55,u1+.55,v1+.55)}]));
  const bodies=shapes(intersect(room,offset(offset(room,-1.2),1.2)));
  if (bodies.length!==1 || areaOf(bodies[0])<15 || pale.length*.25<areaOf(bodies[0])*.5) return;
  return bodies[0];
}
