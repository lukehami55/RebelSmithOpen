import {overlaps} from '../../data/geography.js';
import {areaOf,boundsOf,centroid,depthInside,grow,rectFrame,ringArea} from '../recreation/geometry.js';
import {readIsland} from './islands.js';

// Fit the cycle before ramp alignment or intersection fillets can displace its approaches.
// The survey's junction=roundabout pieces are one ring however many ways map it; others are a ring only as one closed way.
export const taggedRound=e=>/^(roundabout|circular)$/.test(e.streetTags?.junction ?? e.facts?.tags?.junction ?? '');
export function fitRoundabouts(edges) {
  const groups=new Map(),rings=[],root=new Map(),find=k=>{while (root.get(k)!==k) k=root.get(k);return k;};
  for (const e of edges) if (e.oneway && !e.bridge && taggedRound(e)) for (const n of [e.a.key,e.b.key]) if (!root.has(n)) root.set(n,n);
  for (const e of edges) if (e.oneway && !e.bridge && taggedRound(e)) root.set(find(e.a.key),find(e.b.key));
  for (const e of edges) {
    if (!e.oneway || e.bridge || e.freeway || !e.osm && !taggedRound(e) || e.length>300) continue;
    const k=taggedRound(e)?`r:${find(e.a.key)}`:e.osm;
    if (!groups.has(k)) groups.set(k,[]);
    groups.get(k).push(e);
  }
  for (const group of groups.values()) {
    const tagged=taggedRound(group[0]);
    const taken=new Set(),ring=[];
    let e=group[0];
    while (e && !taken.has(e)) {
      taken.add(e);ring.push(...e.points.slice(0,-1));e=group.find(next=>next.a===e.b);
    }
    if (e!==group[0] || taken.size!==group.length || ring.length<7 || group.filter(g=>g.a.edges.length>=3).length<2) continue;
    const area=-ringArea(ring),perimeter=group.reduce((s,g)=>s+g.length,0);
    if (area<40 || area>8000 || 4*Math.PI*area/perimeter**2<(tagged?.5:.69)) continue;
    const f=rectFrame(ring);
    if (f.hv/f.hu<(tagged?.4:.53)) continue;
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
// Round the corners of coarse, convex survey polygons from the inside.
// End tangents stay on the survey chords and no part enters a traffic lane.
// Dense rings, non-convex islands and plazas keep their surveyed outlines.
function softenRim(shape) {
  const p=shape.outer,n=p.length;
  if (n<7 || n>30 || shape.holes?.length) return shape;
  const f=rectFrame(p),sign=Math.sign(ringArea(p)),outer=[];
  if (f.hv<3 || f.hv<f.hu*.85) return shape;
  for (let i=0;i<n;i++) {
    const [x,z]=p[i],a=p[(i+n-1)%n],b=p[(i+1)%n];
    const ax=a[0]-x,az=a[1]-z,bx=b[0]-x,bz=b[1]-z;
    const la=Math.hypot(ax,az),lb=Math.hypot(bx,bz);
    if (la<.01 || lb<.01 || sign*(ax*bz-az*bx)>0) return shape;
    const bend=Math.hypot(ax/la+bx/lb,az/la+bz/lb);
    if (bend>1.1) return shape;
    const d=Math.min(.49*la,.49*lb,1.1/bend);
    if (bend*d<.12) {outer.push(p[i]);continue;}
    const steps=Math.min(3,Math.ceil(Math.sqrt(bend*d/.14)));
    for (let k=0;k<=steps;k++) {
      const t=k/steps,u=d*(1-t)**2/la,v=d*t*t/lb;
      outer.push([x+u*ax+v*bx,z+u*az+v*bz]);
    }
  }
  return {...shape,outer,surveyRim:shape.outer};
}

export function roundaboutIslands(tile,network) {
  const out=[];
  for (const ring of network.rings ?? fitRoundabouts(network.edges)) {
    if (!overlaps(ring.box,tile.padded ?? tile.bounds,4)) continue;
    const raw=grow(ring,-ring.width/2)[0];
    if (!raw || areaOf(raw)<5) continue;
    const shape=softenRim(raw);
    const [x,z]=centroid(shape.outer),f=rectFrame(shape.outer),width=Math.min(3.2,Math.max(1.1,f.hv*.29));
    const core=grow(shape,-width)[0] ?? shape;
    const {obs,apron}=roundFinish(tile,f,width,readIsland(tile,core,true));
    // A nominally circular junction may have long chords at the approaches.
    // Smooth only the planting bed. Its radius leaves at least the planned
    // apron width on every side, preserving the mapped carriageway.
    const r=depthInside(x,z,shape);
    const coreRadius=obs.fill==='semi' && !shape.holes?.length && r>apron+2 &&
      r*r*Math.PI>areaOf(shape)*.82 && f.hv>f.hu*.9?r-apron:0;
    const local=ring.approaches?.length && ring.approaches.every(e=>e.rank<=4);
    const low=r-apron<3.5 || local && r-apron<6;
    const lowBed=low && obs.planting && obs.fill==='semi' && r-apron>=1.25 &&
      plantedCentre(tile.imagery,x,z,r-apron,r);
    out.push({...shape,...obs,x,z,coreRadius,...(lowBed?{lowBed:r-apron}:{}),box:boundsOf(shape.outer),form:'roundabout',pitch:2,apronFinish:apronSurface(tile,f,apron),
      planting:!!obs.planting && !low,curbForm:'mountable',apron,curb:.095,mound:obs.fill==='semi'?(low?.1:.35):0});
  }
  return out;
}

// A small traffic circle can have a low bed. Require a dark, leafy centre
// that falls away towards the road on several sides. A broad overhanging
// crown, a cast shadow or uniformly bright grass is insufficient.
function plantedCentre(im,x,z,bed,rim) {
  if (!im?.ndvi || !im.color) return false;
  const rgb=[];
  let supported=0;
  for (let k=0;k<8;k++) {
    const u=Math.cos(k*Math.PI/4),v=Math.sin(k*Math.PI/4);
    const a=x+u*bed*.48,b=z+v*bed*.48,c=im.color(a,b,rgb);
    if (!c || c[1]<c[0]+8 || c[1]>115) continue;
    const ir=im.ndvi(a,b),road=im.ndvi(x+u*(rim+.9),z+v*(rim+.9));
    if (ir>.35 && Number.isFinite(road) && ir-road>.16) supported++;
  }
  return supported>=5;
}

// Match coloured aggregate only where the same warm annulus stands out
// against the adjacent carriageway. Ignore foliage and regional soil casts.
function apronSurface(tile,f,width) {
  const im=tile.imagery;
  if (!im?.color || !im.ndvi || f.hv<5 || f.hv<f.hu*.85) return 'concrete';
  const a=[],b=[];
  let warm=0;
  for (let k=0;k<12;k++) {
    const t=k*Math.PI/6,at=d=>f.at((f.hu+d)*Math.cos(t),(f.hv+d)*Math.sin(t));
    const p=at(-width*.5),c=im.color(...p,a),road=im.color(...at(1.8),b);
    if (!c || !road || !(im.ndvi(...p)<.09)) continue;
    if (c[0]>115 && c[0]-c[1]>13 && c[0]-c[2]>28 && c[0]-c[2]>road[0]-road[2]+18) warm++;
  }
  return warm>=8?'pavers':'concrete';
}

// Pale truck aprons can dominate a small dormant bed even after the nominal
// inset. Compare paired samples along spokes so a shadow across half the
// circle or a uniform stained slab cannot turn a plaza into a lawn.
export function roundFinish(tile,f,width,reading) {
  const obs=centreOf(reading),photo=tile.imagery;
  if (!photo?.ndvi || !photo.color || f.hv<6 || f.hv<f.hu*.72 || obs.fill!=='concrete') return {obs,apron:width};
  const inner=[],outer=[];
  let dark=0,green=0,valid=0,lightGap=0,irGap=0;
  for (let k=0;k<12;k++) {
    const a=k*Math.PI/6,u=Math.cos(a)*f.hu,v=Math.sin(a)*f.hv;
    const p=f.at(.24*u,.24*v),q=f.at(.72*u,.72*v);
    const c=photo.color(...p,inner),rim=photo.color(...q,outer);
    if (!c || !rim) continue;
    const ir=photo.ndvi(...p),edge=photo.ndvi(...q);
    if (ir==null || edge==null) continue;
    const gap=(rim[0]+rim[1]+rim[2]-c[0]-c[1]-c[2])/3;
    valid++;lightGap+=gap;irGap+=ir-edge;
    if (gap>9 && ir>.02 && c[1]>=c[2]) dark++;
    if (ir>.12 && c[1]>c[0]*.92) green++;
  }
  if (valid>=9) {
    const planted=green>=valid*.33;
    const dormant=dark>=valid*.58 && lightGap>valid*11 && irGap>valid*.008;
    if (planted || dormant) return {
      obs:{fill:'semi',planting:planted,confidence:Math.max(green,dark)/valid},
      apron:planted?width:Math.max(width,Math.min(4.6,f.hv*.46))
    };
  }
  return {obs,apron:width};
}

/** A roundabout's centre, as American ones are built: a planted mound inside a pale concrete truck apron. Only a clearly hard, pale
 *  core (a plaza, a monument base) stays paved; a tan or brown one is turf in its dormant season, a dark one a planted bed. */
export function centreOf(obs) {
  if (!obs) return {fill:'semi',planting:false,confidence:.5};
  if (obs.fill==='semi') return obs;
  if (obs.fill==='mulch') return {fill:'semi',planting:true,confidence:obs.confidence};
  if (obs.fill==='concrete' && obs.confidence<1 || obs.fill==='pavers') return obs;
  return {fill:'semi',planting:false,confidence:.5};
}
