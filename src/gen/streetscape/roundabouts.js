import {overlaps} from '../../data/geography.js';
import {areaOf,boundsOf,centroid,grow,rectFrame,ringArea} from '../recreation/geometry.js';
import {readIsland} from './islands.js';

// Fit the cycle before ramp alignment or intersection fillets can displace its approaches.
export function fitRoundabouts(edges) {
  const groups=new Map(),rings=[];
  for (const e of edges) {
    if (!e.oneway || e.bridge || e.freeway || !e.osm || e.length>300) continue;
    if (!groups.has(e.osm)) groups.set(e.osm,[]);
    groups.get(e.osm).push(e);
  }
  for (const group of groups.values()) {
    const taken=new Set(),ring=[];
    let e=group[0];
    while (e && !taken.has(e)) {
      taken.add(e);ring.push(...e.points.slice(0,-1));e=group.find(next=>next.a===e.b);
    }
    if (e!==group[0] || taken.size!==group.length || ring.length<7 || group.filter(g=>g.a.edges.length>=3).length<2) continue;
    const area=-ringArea(ring),perimeter=group.reduce((s,g)=>s+g.length,0);
    if (area<40 || area>8000 || 4*Math.PI*area/perimeter**2<.69) continue;
    const f=rectFrame(ring);
    if (f.hv/f.hu<.53) continue;
    const approaches=[...new Set(group.flatMap(g=>g.a.edges.map(q=>q.edge)).filter(a=>!taken.has(a)))];
    const two=f.hv>=16 && approaches.some(a=>a.lanes[0]>=2 && (a.oneway?a.width>=7 || a.divided && a.half>=4.4:a.half>=7.2));
    const width=two?Math.min(9.5,8+f.hv*.025):Math.min(6,4.5+f.hv*.065);
    for (const g of group) Object.assign(g,{roundabout:true,half:width/2,lanes:[two?2:1,0],laneWidth:two?3.55:3.4,centre:0,speed:two?8:6.5});
    for (const a of approaches) {
      a.roundApproach=true;
      if (a.a.edges.some(q=>taken.has(q.edge))) a.flareA=true;
      if (a.b.edges.some(q=>taken.has(q.edge))) a.flareB=true;
      if (a.oneway && !two) Object.assign(a,{half:Math.min(a.half,a.length>60?3.35:2.65),lanes:[1,0],laneWidth:3.3,centre:0});
    }
    rings.push({outer:ring,holes:[],width,approaches,box:boundsOf(ring)});
  }
  return rings;
}
export function roundaboutIslands(tile,network) {
  const out=[];
  for (const ring of network.rings ?? fitRoundabouts(network.edges)) {
    if (!overlaps(ring.box,tile.padded ?? tile.bounds,4)) continue;
    const shape=grow(ring,-ring.width/2)[0];
    if (!shape || areaOf(shape)<5) continue;
    const [x,z]=centroid(shape.outer),f=rectFrame(shape.outer),apron=Math.min(3.2,Math.max(1.1,f.hv*.29));
    const core=grow(shape,-apron)[0] ?? shape,obs=readIsland(tile,core,true);
    out.push({...shape,...obs,x,z,box:boundsOf(shape.outer),form:'roundabout',pitch:2,apronFinish:obs.fill==='concrete'?'pavers':'cooldeck',
      curbForm:'mountable',apron,curb:.095,mound:obs.fill==='semi'?.35:0});
  }
  return out;
}
