import {layoutLot,LOT_CAR_BAY} from '../vendor/citygen/parking-lot.js';
import {signedArea} from '../vendor/citygen/polygon.js';
import {contains,extent,insidePolygon,overlaps} from './geography.js';
import {segmentLimits} from './polygon-geometry.js';
import {segmentIntersections} from './water-geometry.js';

export const parkingSurfaceLift=.10;
export const parkingAsphalt='#5a5c58';
// Citygen's 12 cm stripe dimension, in metres.
export const parkingStripeWidth=.12;

const edges=ring=>ring.map((point,i)=>[point,ring[(i+1)%ring.length]]);
const between=(a,b,t)=>a.map((value,i)=>value+(b[i]-value)*t);

function pointDistance([x,z],[a,b],[c,d]) {
  const u=c-a,v=d-b,len=u*u+v*v || 1;
  const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/len));
  return Math.hypot(x-a-t*u,z-b-t*v);
}

function clearOf(a,b,c,d,gap) {
  return !segmentIntersections(a,b,c,d).length &&
    Math.min(pointDistance(a,c,d),pointDistance(b,c,d),pointDistance(c,a,b),pointDistance(d,a,b))>gap;
}

function validLine(a,b,boundary,obstructions,roads) {
  const box=extent([a,b]);
  if (!boundary.every(([c,d])=>clearOf(a,b,c,d,.14))) return false;
  if (obstructions.some(({polygon,edges})=>overlaps(box,polygon.box,.18) &&
      (insidePolygon(...a,polygon) || edges.some(([c,d])=>!clearOf(a,b,c,d,.18))))) return false;
  return roads.every(({c,d,width,box:other})=>!overlaps(box,other,width) || clearOf(a,b,c,d,width));
}

function observedRowFrame(lot,observed) {
  // Only coherent paint within the mapped surface can orient the lot.
  const samples=observed.flatMap(([ax,az,bx,bz,confidence])=>{
    const length=Math.hypot(bx-ax,bz-az), center=between([ax,az],[bx,bz],.5);
    if (length<3.5 || length>10.9 || confidence<.69 || !insidePolygon(...center,lot)) return [];
    return [{dx:(bx-ax)/length,dz:(bz-az)/length,length,center}];
  });
  if (samples.length<8) return null;
  let dominant=[];
  for (const {dx,dz} of samples) {
    const aligned=samples.filter(row=>Math.abs(row.dx*dx+row.dz*dz)>.993);
    if (aligned.length>dominant.length) dominant=aligned;
  }
  if (dominant.length<Math.max(8,samples.length*.74)) return null;
  const [{dx,dz,center}]=dominant;
  const across=([x,z])=>-dz*x+dx*z, along=([x,z])=>dx*x+dz*z;
  const gaps=[];
  for (const row of dominant) {
    const span=dominant.reduce((near,other)=>{
      const gap=Math.abs(across(other.center)-across(row.center));
      return gap>=2.25 && gap<=3.1 && Math.abs(along(other.center)-along(row.center))<1.1?Math.min(near,gap):near;
    },Infinity);
    if (span!==Infinity) gaps.push(span);
  }
  if (gaps.length<6) return null;
  gaps.sort((a,b)=>a-b);
  return {sides:[center,[center[0]-dz,center[1]+dx]],bay:[gaps[Math.floor(gaps.length/2)],LOT_CAR_BAY[1]]};
}

export function planParkingLayout(lot,features,bounds,evidence=null) {
  const empty={lines:[],islands:[],lamps:[],imageryAligned:false};
  const box=lot.box ?? extent(lot.outer), [west,north,east,south]=box;
  if (lot.outer.length<3 || Math.abs(signedArea(lot.outer))<140 ||
      Math.max(east-west,south-north)>1600 || !overlaps(box,bounds) ||
      /grass|grass_paver|dirt|ground|sand|gravel|unpaved|mulch/i.test(lot.surface ?? '')) return empty;

  const outline=signedArea(lot.outer)>0?lot.outer:[...lot.outer].reverse();
  const sides=edges(outline), boundary=[...sides,...(lot.holes ?? []).flatMap(edges)];
  const obstructions=[...(features.buildings ?? []),...(features.water ?? []),...(features.courts ?? []),...(evidence?.islands ?? [])]
    .filter(polygon=>overlaps(polygon.box,box,.18))
    .map(polygon=>({polygon,edges:[...edges(polygon.outer),...(polygon.holes ?? []).flatMap(edges)]}));
  const gates=[], roads=[];
  for (const road of features.roads ?? []) {
    if (road.bridge) continue;
    const width=road.width*.5+.35;
    if (!overlaps(road.box,box,width)) continue;
    for (let i=1;i<road.points.length;i++) {
      const c=road.points[i-1],d=road.points[i],segmentBox=extent([c,d]);
      if (!overlaps(segmentBox,box,width)) continue;
      roads.push({c,d,width,box:segmentBox});
      if (road.walk) continue;
      for (const [a,b] of sides) {
        for (const t of segmentIntersections(c,d,a,b)) {
          const point=between(c,d,t);
          if (!gates.some(gate=>Math.hypot(point[0]-gate[0],point[1]-gate[1])<1)) gates.push(point);
        }
      }
    }
  }
  const acceptBay=outer=>{
    if (!outer.every(point=>insidePolygon(...point,lot)) ||
      !edges(outer).every(([a,b])=>validLine(a,b,boundary,obstructions,roads))) return false;
    const bay={outer,holes:[],box:extent(outer)};
    return !(lot.holes ?? []).some(ring=>ring.some(point=>insidePolygon(...point,bay))) &&
      !obstructions.some(({polygon})=>overlaps(bay.box,polygon.box) && polygon.outer.some(point=>insidePolygon(...point,bay))) &&
      !roads.some(({c,d,box})=>overlaps(bay.box,box,.1) && (insidePolygon(...c,bay) || insidePolygon(...d,bay)));
  };
  // Aerial paint observations are chunk-local. A lot that crosses a tile
  // edge keeps the same map-oriented grid on both sides of that edge.
  const completeLot=west>=bounds[0] && north>=bounds[1] && east<=bounds[2] && south<=bounds[3];
  const frame=completeLot && observedRowFrame(lot,evidence?.lines ?? []);
  const fitted=frame?layoutLot(outline,{bay:frame.bay,acceptBay},gates,frame.sides):null;
  const imageryAligned=Boolean(fitted?.bays.length>=6);
  const plan=imageryAligned?fitted:layoutLot(outline,{acceptBay},gates);
  const lines=plan.lines.filter(([a,b])=>segmentLimits(a,b,bounds))
    .map(([a,b])=>[...a,...b]);
  const islands=plan.islands.map(outer=>({outer,holes:[],box:extent(outer),finish:'turf',representative:true}))
    .filter(island=>overlaps(island.box,bounds) && island.outer.every(point=>insidePolygon(...point,lot)) &&
      edges(island.outer).every(([a,b])=>validLine(a,b,boundary,obstructions,roads)) &&
      !(lot.holes ?? []).some(ring=>ring.some(point=>insidePolygon(...point,island))) &&
      !obstructions.some(({polygon})=>polygon.outer.some(point=>insidePolygon(...point,island))));
  const mappedLights=(features.landmarks ?? []).filter(feature=>feature.kind==='street_lamp' || feature.kind==='floodlight');
  const lamps=plan.lamps.filter(({at})=>contains(bounds,...at) && islands.some(island=>insidePolygon(...at,island)) &&
    !mappedLights.some(feature=>feature.point && Math.hypot(at[0]-feature.point[0],at[1]-feature.point[1])<9));
  return {lines,islands,lamps,imageryAligned};
}

export function hasParkingEvidence(lot,{lines,islands}) {
  return lines.some(([a,b,c,d])=>insidePolygon((a+c)*.5,(b+d)*.5,lot)) ||
    islands.some(island=>island.outer.some(point=>insidePolygon(...point,lot)));
}
