import {contains} from './geography.js';
import {acrossRoad,filletPolyline,markFolds} from '../vendor/citygen/road-geometry.js';

const widths={motorway:13,trunk:12,primary:10.5,secondary:9,tertiary:7.8,residential:6.3,
  unclassified:5.6,living_street:5.3,service:4.2,minor:5.8,driveway:3.5,pedestrian:3,
  cycleway:2.5,footway:1.8,path:1.55,track:3,steps:1.5,bridleway:2.2};

export const isGroundPath=road=>road.walk && road.paved && !road.bridge && !/^(steps|bridleway)$/.test(road.kind);
export const isGroundRoad=road=>!road.walk && road.paved && !road.bridge;
export const concreteSurface=road=>/concrete|paving_stones/.test(road.surface ?? '') || Boolean(road.sidewalk && /^(paved|)$/.test(road.surface ?? ''));
export const pavementShoulder=road=>Math.min(.37,.16+road.width*.021);
export const roadPaintMode={whiteLanes:32768,doubleYellow:65536};
export const paintsCenterline=road=>road.paved && !road.walk && !road.oneway && road.width>=6.4 &&
  /^(primary|secondary|tertiary)$/.test(road.kind);
export const hasCorridorPaint=road=>!road.walk && road.paved && !road.bridge && road.stations.length>=4 &&
  (/^(motorway|trunk|primary|secondary|tertiary)$/.test(road.kind) && road.width>=7.5 ||
    (road.lanes ?? 0)>=2 && !/^(service|driveway)$|_link$/.test(road.kind));
export function pavementLift(road) {
  if (isGroundRoad(road)) return .13;
  if (isGroundPath(road)) return .087;
  return road.walk?.16:.265;
}

export function prepareRoads(roads) {
  const key=([x,z])=>`${Math.round(x*2)},${Math.round(z*2)}`;
  const junctions=new Map();
  for (const road of roads) for (const p of road.points) junctions.set(key(p),(junctions.get(key(p)) ?? 0)+1);
  const prepared=roads.map((road,id) => {
    const walk=/footway|path|cycleway|pedestrian|steps|bridleway/.test(road.kind);
    const width=road.width ?? widths[road.kind] ?? (widths[road.kind.replace('_link','')]*0.68 || 5.4);
    const raw=road.points.filter(([x,z],i,a)=>!i || Math.hypot(x-a[i-1][0],z-a[i-1][1])>.13);
    const points=[];
    for (let i=0;i<raw.length;i++) {
      const p=raw[i], a=raw[i-1], b=raw[i+1];
      if (!a || !b || junctions.get(key(p))>1) {points.push(p);continue;}
      const ax=p[0]-a[0], az=p[1]-a[1], bx=b[0]-p[0], bz=b[1]-p[1];
      const m=Math.hypot(ax,az), n=Math.hypot(bx,bz);
      const angle=Math.acos(Math.max(-1,Math.min(1,(ax*bx+az*bz)/(m*n))));
      if (m < 2 || n < 2 || angle < .06 || angle > .54) {points.push(p);continue;}
      // Fit Citygen's tangent arc only at shallow digitization kinks. The
      // mapped endpoints, shared nodes and sharper turns remain in place.
      const d=Math.min(3.5,m*.2,n*.2,.85/Math.sin(angle/2));
      points.push(...filletPolyline([a,p,b],d/Math.tan(angle/2)).slice(1,-1));
    }
    const stations=[];
    for (let i=0;i<points.length-1;i++) {
      const [x,z]=points[i], [ex,ez]=points[i+1];
      const n=Math.max(1,Math.ceil(Math.hypot(ex-x,ez-z)/3.2));
      for (let j=0;j<n;j++) stations.push([x+(ex-x)*j/n,z+(ez-z)*j/n]);
    }
    if (points.length) stations.push(points.at(-1));
    const folds={};
    const samples=stations.map(([x,z],i)=>{
      const [nx,nz]=crossDirection(stations,i);
      return {x,z,dx:nz,dz:-nx};
    });
    for (const [i,{left,right}] of markFolds(samples).entries()) {
      if (junctions.get(key(stations[i]))>1) continue;
      const limit=width*.72+1.1;
      if (left<limit || right<limit) folds[i]={left,right};
    }
    return {...road,id,width,walk,stations,folds};
  }).filter(r=>r.stations.length>1);
  planConnections(prepared);
  return prepared;
}

export function crossDirection(points,i) {
  const p=points[i], prev=points[Math.max(0,i-1)], next=points[Math.min(points.length-1,i+1)];
  const [a,b,c,d]=[p[0]-prev[0],p[1]-prev[1],next[0]-p[0],next[1]-p[1]];
  const m=Math.hypot(a,b), n=Math.hypot(c,d);
  const nx=(m ? -b/m : 0)+(n ? -d/n : 0);
  const nz=(m ? a/m : 0)+(n ? c/n : 0);
  const len=Math.hypot(nx,nz) || 1;
  const x=nx/len, z=nz/len;
  const miter=m && n ? Math.min(1.45,1/Math.max(.15,(-b*x+a*z)/m)) : 1;
  return [x,z,miter];
}

function planConnections(roads) {
  // A join requires agreement in the mapped topology. Nearby unrelated ends
  // can be sidewalks across a street, ramps or real stopped paths.
  const nodes=new Map();
  for (const road of roads) for (const [i,point] of road.points.entries()) {
    const key=point.map(value=>Math.round(value*20)).join(',');
    if (!nodes.has(key)) nodes.set(key,[]);
    const end=i===0?0:i===road.points.length-1?1:null;
    nodes.get(key).push({road,point,end});
  }
  for (const entries of nodes.values()) {
    const vehicle=entries.filter(({road})=>isGroundRoad(road));
    if (vehicle.reduce((sum,{end})=>sum+(end===null?2:1),0)>=3) {
      const clearance=Math.max(...vehicle.map(({road})=>road.width*.5))+.85;
      for (const {road,point} of vehicle) {
        const i=road.stations.findIndex(([x,z])=>Math.hypot(x-point[0],z-point[1])<.06);
        if (i>=0) (road.junctionClearance ??= []).push([i,clearance]);
      }
    }
    if (entries.length!==2) continue;
    const [a,b]=entries;
    const typical=road=>isGroundPath(road)||isGroundRoad(road);
    if (a.end===null || b.end===null || !typical(a.road) || !typical(b.road) || a.road.walk!==b.road.walk ||
      concreteSurface(a.road)!==concreteSurface(b.road) || Math.abs(a.road.width-b.road.width)>.45 ||
      a.road.curbSides?.length || b.road.curbSides?.length) continue;
    const pick=(r,offset)=>r.end?r.road.stations.at(-1-offset):r.road.stations[offset];
    const p=pick(a,0),q=pick(b,0),before=pick(a,1),after=pick(b,1);
    if (Math.hypot(p[0]-q[0],p[1]-q[1])>.055) continue;
    const [x,z]=[(p[0]+q[0])*.5,(p[1]+q[1])*.5];
    const [ax,az]=[before[0]-x,before[1]-z], [bx,bz]=[after[0]-x,after[1]-z];
    const half=(a.road.width+b.road.width)*.25;
    if (ax*bx+az*bz>1e-5) continue;
    const [nx,nz,miter]=crossDirection([before,[x,z],after],1);
    const reaches=(u,v)=>Math.abs(nx*u+nz*v)*miter*(half+.37)<u*u+v*v-.08;
    if (!reaches(ax,az) || !reaches(bx,bz)) continue;
    for (const [entry,sign] of [[a,a.end?1:-1],[b,b.end?-1:1]]) {
      (entry.road.endJoins ??= [null,null])[entry.end]={x,z,nx:nx*sign,nz:nz*sign,miter,half};
    }
  }
}

export function roadSection(road,index,widths) {
  const join=index===0?road.endJoins?.[0]:index===road.stations.length-1?road.endJoins?.[1]:null;
  if (join) return {...join,left:join.half,right:join.half};
  const [x,z]=road.stations[index], [nx,nz,miter]=crossDirection(road.stations,index);
  const [left,right]=widths?.[index] ?? [road.width*.5,road.width*.5];
  return {x,z,nx,nz,miter,left,right,fold:road.folds?.[index]};
}

export function roadPoint({x,z,nx,nz,miter,fold},offset) {
  return acrossRoad({x,z,dx:nz,dz:-nx,...fold},offset*miter);
}

export function roadConnectionCounts(roads,bounds) {
  const joins=new Set(),junctions=new Set();
  for (const road of roads) {
    for (const join of road.endJoins ?? []) {
      if (join && contains(bounds,join.x,join.z)) joins.add(`${join.x},${join.z}`);
    }
    if (!paintsCenterline(road)) continue;
    for (const [i] of road.junctionClearance ?? []) {
      const [x,z]=road.stations[i];
      if (contains(bounds,x,z)) junctions.add(`${Math.round(x*20)},${Math.round(z*20)}`);
    }
  }
  return {joins:joins.size,junctions:junctions.size};
}

export function chooseCandidates(roads,bounds) {
  // Color edges in narrow driveways can be vehicles or shadows. Preserve the
  // mapped width until the full driveway and its approach can be verified.
  return roads.filter(r=>r.paved && !r.bridge &&
    (r.walk ? /^(footway|cycleway|path|pedestrian)$/.test(r.kind) && r.width>=1.5 && r.width<=6 :
      r.kind!=='motorway' && r.kind!=='driveway' && !r.kind.endsWith('_link')) &&
    r.stations.some(p=>contains(bounds,...p)));
}
