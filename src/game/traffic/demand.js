// How many vehicles a lane carries at an hour: daily volume by class and setting (or the surveyed AADT), the share of
// it in each hour (FHWA-style profiles), the speed that flow allows, and so the density. Pure.

import {memberOf} from '../vehicles/specs.js';
import {placeMix,stateMix} from './shares.js';
import {schoolShare} from './rounds.js';

// Per cent of the day's vehicles in each hour, 0..23.
const PROFILE={
  urban:[.9,.5,.4,.4,.7,1.9,4.4,7.0,6.6,5.0,4.9,5.3,5.7,5.8,6.4,7.3,8.0,8.2,6.1,4.4,3.5,2.9,2.2,1.5],
  freeway:[1.3,.9,.7,.7,1.0,2.2,4.5,6.4,6.3,5.2,5.0,5.2,5.4,5.5,5.9,6.6,7.1,7.2,5.9,4.6,3.8,3.2,2.6,1.9],
  rural:[.8,.5,.4,.4,.7,1.6,3.3,5.4,5.8,5.6,5.9,6.2,6.3,6.4,6.9,7.5,7.8,7.4,6.0,4.8,3.9,3.1,2.2,1.4],
  local:[.5,.3,.2,.2,.4,1.4,4.6,8.6,6.8,4.6,4.4,5.0,5.6,5.6,6.2,7.4,8.6,9.0,6.6,4.6,3.6,2.6,1.6,.9],
  weekend:[2.2,1.6,1.2,.8,.7,.9,1.5,2.4,3.6,5.0,6.3,7.2,7.6,7.6,7.4,7.2,7.0,6.6,6.0,5.1,4.3,3.6,2.9,2.3],
};
for (const k in PROFILE) {const s=PROFILE[k].reduce((a,b)=>a+b,0);PROFILE[k]=PROFILE[k].map(v=>v/s);}

// Vehicles a day in one lane of one direction (for local streets: the whole street), by setting: rural, suburb, urban, downtown.
const DAILY={
  motorway:[6500,15000,17500,16000],trunk:[4000,10000,11000,9000],primary:[2400,6200,7000,5600],secondary:[1300,4200,5000,4200],tertiary:[600,2300,3000,2800],
  unclassified:[160,600,1000,1400],residential:[60,170,420,900],living_street:[30,80,200,400],service:[10,40,90,160],link:[1400,4000,4500,4000],
};
const SETTINGS=['rural','suburb','urban','downtown'];

/** 0 rural .. 3 downtown, from how built up the street's sides are. */
export function settingOf(lane) {
  const d=lane.density ?? 1;
  if (lane.rural || d<.35) return 0;
  return d<18?1:d<36?2:3;
}

/** Share of the day in hour h (0..24, fractional), for a kind of road. */
export function hourShare(h,kind='urban',weekend=false) {
  const p=PROFILE[weekend?'weekend':kind] ?? PROFILE.urban,a=((Math.floor(h)%24)+24)%24,t=h-Math.floor(h);
  // Each value is the hour's middle: blend toward the next.
  const b=(a+(t<.5?23:1))%24,k=Math.abs(t-.5);
  return p[a]*(1-k)+p[b]*k;
}

/** Vehicles an hour in this lane at hour h. */
export function flowOf(lane,h,weekend=false) {
  const s=settingOf(lane),cls=lane.isLink || lane.link?'link':lane.cls,count=Math.max(1,lane.count ?? 1);
  const local=/residential|living_street|service|unclassified/.test(lane.cls),free=lane.freeway || lane.cls==='motorway';
  let daily;
  if (lane.aadt>0 && !lane.minor) daily=lane.aadt*(lane.oneway?1:.5)/count;
  else daily=(DAILY[cls] ?? DAILY.service)[s]*(local?.5:1);
  // Dead ends and drives serve the houses on them, no more.
  if (lane.minor && lane.service!=='parking_aisle') daily*=lane.service==='driveway'?.2:.6;
  if (lane.deadEnd) daily*=.4;
  const kind=free?'freeway':s===0?'rural':local?'local':'urban';
  // The left lane carries less unless it is busy.
  const pos=count>1?(lane.index ?? 0)/(count-1):1,lean=1+(pos-.5)*.3;
  return daily*hourShare(h,kind,weekend)*lean;
}

/** Speed a lane's flow allows (m/s): free speed falls as the flow nears capacity. */
export function speedOf(lane,q) {
  const cap=lane.freeway || lane.cls==='motorway'?2000:lane.control==='signal'?850:1300;
  const x=Math.min(1.2,q/cap);
  return Math.max(3,lane.speed*(1-.3*x*x*x));
}

/** What a lane lets through in an hour at most: its line (signal, stop sign) or its free flow. */
export function capacityOf(lane) {
  if (lane.freeway || lane.cls==='motorway') return 1900;
  if (lane.control==='signal') return lane.signalCapacity ?? 620;
  if (lane.control==='stop') return 420;
  return lane.minor?500:1300;
}

/** Vehicles per metre of lane. */
export function densityOf(lane,h,weekend=false) {
  const q=flowOf(lane,h,weekend),v=speedOf(lane,q);
  // Where a signal holds them, they bunch.
  return q/3600/v*(lane.control==='signal' && !lane.freeway?1.35:1);
}

// Heavy vehicles, per cent of all on such a road: single-unit trucks, tractors with a trailer (FHWA Highway Statistics 2022, tables VM-1 and VM-4: miles by kind
// of vehicle and road; the street of houses is a guess below the last of its rows).
const HEAVY={freeway:[[4.2,22.4],[3.6,8.9]],arterial:[[5,8.6],[4,2.4]],street:[[5.5,3.6],[3.7,1.2]],houses:[[3,.4],[1.6,0]]};
// Per cent of a day's trucks in each hour (Pennsylvania's Traffic Data 2023, table 360: interstates, main roads, streets): they work by day and leave the
// evening to the cars, and long hauls go through the night.
const HAUL={
  freeway:[1.7,1.4,1.33,1.49,1.89,2.71,3.89,4.78,5.11,5.36,5.68,5.94,6.1,6.22,6.4,6.57,6.52,6.05,5.14,4.3,3.65,3.09,2.58,2.1],
  arterial:[.93,.71,.69,.85,1.36,2.64,4.54,6.01,5.86,5.58,5.71,6.07,6.35,6.36,6.78,7.22,7.27,6.63,5.16,4.03,3.28,2.57,1.96,1.44],
  street:[.58,.5,.56,.82,1.45,2.96,5.23,6.63,6.62,6.62,6.88,7.08,7.03,6.98,7.29,7.62,6.99,5.64,3.95,2.9,2.22,1.58,1.08,.79],
};
/** Shares of single-unit trucks and of tractors among the vehicles on a lane at an hour. */
export function truckShare(lane,h,weekend=false) {
  const s=settingOf(lane),free=lane.freeway || lane.cls==='motorway',main=lane.cls==='trunk' || lane.cls==='primary' || s>0 && lane.cls==='secondary';
  const kind=free?'freeway':main?'arterial':/^(secondary|tertiary)$/.test(lane.cls) && !lane.minor?'street':'houses',[one,two]=HEAVY[kind][s?1:0];
  const a=((Math.floor(h)%24)+24)%24,k=HAUL[free?'freeway':main?'arterial':'street'][a]/100/hourShare(a+.5,free?'freeway':s===0?'rural':kind==='houses'?'local':'urban')*(weekend?.4:1);
  const yard=lane.localUse==='warehouse' && !free && kind!=='houses'?1.6:1;
  return [one*(kind==='houses'?Math.min(k,1.5):k)*yard/100,two*k*yard*yard/100];
}

// Light vehicles by share in the nation; shares.js says what a state and a setting have more or fewer of.
// (After Experian's vehicles in operation: SUVs and crossovers over two in five, pickups one in five.)
const LIGHT=[['sedan',20],['suv',40],['pickup',18],['hatch',5],['minivan',5],['coupe',3],['van',5]],GROUP=[0,1,2,0,3,0,3]; // which of its four columns each belongs to
const LOCAL={
  warehouse:[11,21,34,3,2,1,28],office:[31,38,10,8,5,5,3],
  arrivals:[36,31,5,3,17,1,7],service:[27,34,10,6,6,3,14],
  school:[16,41,11,4,20,2,6],launch:[9,42,34,3,7,1,4],
};
// Keep the sparse destination evidence with its tile. Most colliders are
// irrelevant and a single tile may supply hundreds of lanes across refreshes.
const evidence=new WeakMap();
function destinations(tile) {
  const frontage=tile.meta?.buildings?.frontage,old=evidence.get(tile);
  if (old && old.frontage===frontage && old.colliders===tile.colliders && old.n===tile.colliders?.length) return old;
  const doors=[],stops=[];
  for (const f of frontage ?? []) {
    const d=f.door ?? f.doors?.[0];
    if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.z)) continue;
    if (/^(office|tower|warehouse|industrial|hotel|school)$/.test(f.kind)) doors.push([d.x,d.z,f.kind]);
  }
  for (const c of tile.colliders ?? []) if (c.kind==='sign.bus') stops.push(c);
  const item={doors,stops,frontage,colliders:tile.colliders,n:tile.colliders?.length};
  evidence.set(tile,item);
  return item;
}
// Weight several neighbouring rows. A single small outlier should not
// determine a whole block's traffic. Through freeways keep the highway mix.
export function localUse(lane,tiles) {
  return laneContext(lane,tiles).kind;
}
export function laneContext(lane,tiles,index) {
  if (lane.freeway || lane.speed>21 || lane.isLink) return {kind:null,stops:0};
  const a=lane.points[(lane.points.length-1)>>1],b=lane.points[lane.points.length>>1];
  const x=(a[0]+b[0])/2,z=(a[2]+b[2])/2,weights=new Map();
  let best=0,kind=null;
  const weigh=([px,pz,use],door=false)=>{
    const d2=(px-x)**2+(pz-z)**2;
    if (d2>(door?45**2:90**2)) return;
    const k=use==='tower'?'office':use==='industrial'?'warehouse':use;
    const w=(weights.get(k) || 0)+(door?2:1)/(400+d2);
    weights.set(k,w);
    if (w>best) {best=w;kind=k;}
  };
  const transit=index && !lane.right && !lane.minor && /^(primary|secondary|tertiary)$/.test(lane.cls);
  const radius=transit?Math.max(90,lane.length+7):90,point={};
  let first=Infinity,last=-Infinity;
  for (const tile of tiles ?? []) {
    const box=tile.bounds;
    if (box && (box[0]>x+radius || box[2]<x-radius || box[1]>z+radius || box[3]<z-radius)) continue;
    const {doors,stops}=destinations(tile);
    for (const row of tile.meta?.props?.uses ?? []) weigh(row);
    for (const row of doors) weigh(row,true);
    if (transit) for (const c of stops) {
      if (c.gone) continue;
      // Same boarding side, deck and approach clearance as serviceStop.
      const s=index.project(lane,c.x,c.z,lane.length/2);
      if (s<12.6 || s>lane.length-2) continue;
      index.at(lane,s,point);
      const dx=c.x-point.x,dz=c.z-point.z,side=dz*point.dx-dx*point.dz;
      if (side>=1.275 && dx*dx+dz*dz<=49 && Math.abs(point.y-c.y0)<=2) {
        first=Math.min(first,s);last=Math.max(last,s);
      }
    }
  }
  return {kind,stops:last-first>=45?2:last>=first?1:0};
}
/** One of the light mix by u in 0..1: base weights, made to fit the state and, where the base does not know it, the setting. */
function lightOf(base,u,here,place) {
  const w=i=>(base?base[i]:LIGHT[i][1])*here[GROUP[i]]*(place?place[GROUP[i]]:1);
  let left=0;
  for (let i=0;i<LIGHT.length;i++) left+=w(i);
  left*=u;
  for (let i=0;i<LIGHT.length;i++) if ((left-=w(i))<=0) return memberOf(LIGHT[i][0],u*7919%1);
  return 'sedan';
}
/** A kind of vehicle for a lane: heavy, bus, police, or the light mix of a state (here: shares.js stateMix). */
export function pickType(lane,h,random,weekend=false,riding=true,here=stateMix('')) {
  const r=random(),[one,two]=truckShare(lane,h,weekend);
  if (r<two) return random()<.3?'rig':'semi'; // classic long hoods are about a third of the tractors on the road
  if (r<one+two) { // box trucks, the bigger delivery vans, and on a working day in town one in twenty-five hauls refuse
    const u=(r-two)/one;
    return u<.6 || lane.freeway?'truck':u<.64 && !weekend && h>=5.5 && h<16.5 && !lane.freeway?'garbage':u<.7?'truck':'van';
  }
  const s=settingOf(lane),q=random();
  if (!lane.freeway && !lane.right && !lane.minor && /^(primary|secondary|tertiary)$/.test(lane.cls) && h>5.5 && h<23) {
    // A line every ten minutes among some hundreds of cars an hour; all buses together are six in a thousand of a city's miles (VM-1).
    const chance=(lane.busStops===2?.016:lane.busStops?.01:s>=2?.004:0)*(s===3?1.5:1);
    if (q<chance) return 'bus';
    if (q<chance+schoolShare(h,weekend)*.35) return 'schoolbus'; // on its way to where the children live
  }
  if (q>.9994 && s>0) return 'ambulance';
  if (q>.997) return /primary|secondary|tertiary|motorway|trunk/.test(lane.cls)?'police':'sedan';
  // Substitute a small slice of the light fleet. Draw the normal body
  // sample either way, keeping demand and the next driver's seed intact.
  const body=random();
  if (riding && q>=.08 && q<(weekend?.099:.091) && h>=7 && h<20 && lane.length>=36 &&
      lane.width>=2.8 && lane.speed>=8 && lane.speed<=24 && !lane.isLink && !lane.link &&
      !lane.minor && !lane.freeway && !lane.deadEnd && /^(primary|secondary|tertiary)$/.test(lane.cls)) return 'motorcycle';
  let mix=LOCAL[lane.localUse];
  if (!lane.right && !lane.freeway && lane.speed<=17) {
    const hotel=lane.localUse==='hotel',office=lane.localUse==='office' && !weekend;
    if (hotel && (h>=7 && h<11 || h>=15 && h<22) || office && (h>=7 && h<9.5 || h>=16 && h<19)) mix=LOCAL.arrivals;
    else if ((hotel || office) && h>=9 && h<15) mix=LOCAL.service;
  }
  return lightOf(mix,body,here,mix?null:placeMix(s,lane.freeway || lane.cls==='motorway'));
}

/** Weekend by the player's own calendar: Saturday, Sunday. */
export const weekendNow=()=>{const d=new Date().getDay();return d===0 || d===6;};
export {SETTINGS};
