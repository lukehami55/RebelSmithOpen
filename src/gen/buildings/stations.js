// Filling stations whose pump roof the map has only as one more outline: no tag, no name. A sure record of the station, a slim outline
// or a drive right under it, and a second building beside it to be the shop tell which is which. Pure: map data only, the same from every tile.
import {isFuel,recipeFor} from '../brands/match.js';
import {unfit} from '../brands/names.js';
import {project} from '../../core/line.js';
import {extent} from '../../data/geography.js';
import {fromRing,offset,polygonRegion,subtract,toPolygons} from '../ground/clip.js';
import {area as ringArea,edgeDistance,frame as makeFrame,inside,orientedBox} from './poly.js';

const PLAIN=/^(|yes|building|unknown|commercial|retail|service|industrial)$/,NEAR=42,BESIDE=40;
const PUMPS=/^(gas_station|fueling_station|truck_stop)$/;

/** Does a drive run right through this outline, from one side to the other? */
function drivenUnder(r,o,roads) {
  const f=makeFrame(o.cx,o.cz,o.angle);
  return (roads ?? []).some(q=>q.cls==='service' && !q.tunnel && !q.bridge && q.points?.length>1 && (!q.box || q.box[0]<=r.b.box[2] && q.box[2]>=r.b.box[0] && q.box[1]<=r.b.box[3] && q.box[3]>=r.b.box[1]) &&
    [-.2,0,.2].filter(k=>{const hit=project(q.points,...f.world(k*o.w,0));return hit && hit.distance<o.d/2-.6 && inside(hit.x,hit.z,r.reg.ring);}).length>1);
}
/** How much an outline looks like a roof over pumps: 0 not at all, 3 and more surely. */
export function roofLikeness(r,roads) {
  const {b,f}=r;
  if (b.part || r.parts || b.holes?.length || !PLAIN.test(b.kind ?? '') || f.levels>1 || f.near.touching || f.area<55 || f.area>1300) return 0;
  const o=orientedBox(r.reg.ring);
  if (o.d<5 || o.d>20 || o.w<8 || o.w>110 || b.area<o.area*.84) return 0;
  // Trucks pass under it: it clears four metres and a half, and its edge is no storey more.
  // The map's own height only: the survey of a building is read in its own tile, and its neighbours must come to the same answer.
  const high=b.height || 0;
  if (high && (high<4 || high>8.4)) return 0;
  const slim=o.w/o.d,under=drivenUnder(r,o,roads);
  return (slim>=3.2?2.2:slim>=2.2?1.2:slim>=1.7?.5:0)+(o.d<=9.5?.5:0)+(under?2.5:0)+(high>=4.6 && high<=7.2?.5:0);
}
const station=place=>isFuel(place) && place.confidence>=.75 && !unfit(place) && (PUMPS.test(place.category ?? '') || recipeFor(place)?.fuel && recipeFor(place).match);
/** Where the laser survey is to look for pump roofs (data/lidar/pumps.js). */
export const pumpAsks=tile=>(tile.vectors.places ?? []).filter(station).map(p=>({id:p.id,x:p.x,z:p.z}));
/** Half the filling stations have their pump roof on no map: those the survey found join the buildings, each in the tile its middle lies in. */
export function foundPumpRoofs(tile) {
  const v=tile.vectors,[w,n,e,s]=tile.bounds,list=v.nearBuildings ?? v.buildings;
  for (const p of tile.lidar?.pumps ?? []) {
    const id=`pumps:${p.id}:${Math.round(p.long)}x${Math.round(p.short)}`,place=v.places.find(q=>q.id===p.id);
    if (!place || list.some(b=>b.id===id)) continue;
    // The map has the pumps this record means: another flat roof farther off is somebody's carport.
    if (list.some(b=>/^(roof|canopy)$/.test(b.kind) && b.source!=='survey' && b.area>=55 && (inside(place.x,place.z,b.outer) || edgeDistance(place.x,place.z,b.outer)<25))) continue;
    const outer=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[p.x+a*p.long/2*p.ux-b*p.short/2*p.uz,p.z+a*p.long/2*p.uz+b*p.short/2*p.ux]);
    // Mapped in one outline with the shop: that keeps the rest of it.
    const whole=p.within && list.find(b=>b.id===p.within && !b.parts && !b.part);
    if (p.within && !whole) continue;
    if (whole) {
      const left=toPolygons(subtract(polygonRegion([whole]),offset(polygonRegion([{outer,holes:[]}]),.15,{round:false}))).map(q=>{const o=fromRing(q.outer);return {outer:o,area:Math.abs(ringArea(o))};}).sort((a,b)=>b.area-a.area)[0];
      if (!left || left.area<45 || left.area<(whole.area-p.long*p.short)*.7) continue;
      Object.assign(whole,{outer:left.outer,holes:[],box:extent(left.outer),area:left.area});
    }
    const gap=b=>Math.min(...b.outer.map(q=>edgeDistance(...q,outer)),...outer.map(q=>edgeDistance(...q,b.outer)));
    let shop=inside(place.x,place.z,outer),mapped=false;
    for (const b of list) {
      if (b.part || b.box[0]>p.x+90 || b.box[2]<p.x-90 || b.box[1]>p.z+90 || b.box[3]<p.z-90) continue;
      const d=gap(b),roof=/^(roof|canopy)$/.test(b.kind);
      // A strip of the shop's own roof that its outline leaves out, or pumps the map does have.
      if (b!==whole && d<1.2 && !roof && !(Math.abs((tile.lidar.roofs?.[b.id]?.ridge ?? 0)-p.top)>.7) || roof && b.area>90 && d<9) mapped=true;
      if (!roof && b.area>=30 && b.area<2600 && d<BESIDE) shop=true;
    }
    if (mapped || !shop) continue;
    const b={id,source:'survey',kind:'roof',name:'',outer,holes:[],box:extent(outer),area:p.long*p.short,height:p.top+.25,minHeight:0,levels:0,part:false,hasParts:false};
    list.push(b);
    if (v.buildings!==list && p.x>=w && p.x<e && p.z>=n && p.z<s) v.buildings.push(b);
  }
}
const HOME=/^(house|detached|residential|apartments|garage)$/;
const gapOf=(a,b)=>Math.min(...a.reg.ring.map(p=>edgeDistance(...p,b.reg.ring)),...b.reg.ring.map(p=>edgeDistance(...p,a.reg.ring)));
/** Marks the pump roofs among records (kind 'canopy'). */
export function stationRoofs(records,places,roads) {
  for (const place of places) {
    if (!station(place)) continue;
    const near=[];
    for (const r of records) {
      const [w,n,e,s]=r.b.box;
      if (r.b.part || r.f.area<45 || place.x<w-NEAR || place.x>e+NEAR || place.z<n-NEAR || place.z>s+NEAR) continue;
      const d=inside(place.x,place.z,r.reg.ring)?0:edgeDistance(place.x,place.z,r.reg.ring);
      if (d<NEAR) near.push({r,d});
    }
    if (near.some(q=>q.r.kind==='canopy')) continue;
    let best=null;
    for (const {r,d} of near) {
      const k=roofLikeness(r,roads)-d*.02;
      if (k>1.6 && (!best || k>best.k || k===best.k && r.b.id<best.r.b.id)) best={r,k};
    }
    if (!best) {
      // The survey tells a shop with a sloping or a lower roof from the flat one high over the pumps beside it.
      const flat=near.filter(({r,d})=>d<26 && !r.f.near.touching && r.obs?.flat && r.obs.good!==false && r.obs.eave>=4.2 && r.obs.eave<=7 && r.obs.ridge-r.obs.eave<.45 && PLAIN.test(r.b.kind ?? '') && !r.b.name && !r.parts && r.f.area>=80 && r.f.area<=440 && r.b.area>r.f.len*r.f.wid*.93 && r.f.wid>=6);
      for (const {r} of flat) {
        const beside=near.find(q=>q.r!==r && q.r.obs && q.r.f.area>=70 && q.r.f.area<=700 && !q.r.parts && !HOME.test(q.r.b.kind ?? '') && q.r.obs.eave<r.obs.eave-.7 && gapOf(q.r,r)<22);
        if (!beside) continue;
        r.kind='canopy';
        if (/^(house|shed|garage|mainstreet)$/.test(beside.r.kind)) beside.r.kind='pad';
        break;
      }
      continue;
    }
    // The shop: something beside it that looks less like a roof. A slim outline by itself may be a shop with no pumps mapped.
    const gap=q=>gapOf(q,best.r);
    const shop=near.some(({r})=>r!==best.r && r.f.area<=1600 && !/^(house|garage)$/.test(r.kind) && roofLikeness(r,roads)<best.k-.8 && gap(r)<BESIDE);
    if (shop || best.k>3) best.r.kind='canopy';
  }
}
