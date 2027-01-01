// Turns mapped centrelines into a connected street network: nodes, edges with a
// cross-section, and junction trims. Purely local: an edge depends on its own
// vertices, the roads touching it and the pixels beside it.
import {dist,lengthOf,pointAt,project,samples,slice} from '../../core/line.js';
import {smoothPieces} from './curves.js';
import {fixedOf} from '../../core/fixed.js';

import {fitRoundabouts} from '../streetscape/roundabouts.js';
import {alignGores,planTapers} from './gores.js';
import {wallRoom} from './walls.js';
import {evenLaneTags,medianOf,surveyedLanes} from './lane-count.js';
import {centreAlong,centreQuestion,centreShown} from './centre-lane.js';
import {centreOdds} from './centre-read.js';
import {alignRuns,placeLines} from './runs.js';
import {fitDividedEntries} from './divided-entry.js';
import {fitSlipTurns} from './slip-turn.js';
import {fitApproaches} from './approaches.js';
import {readBayHeads} from './sections.js';
import {pairedYellow} from './marking-rules.js';
import {insideRing} from '../../world/clearance.js';
import {isLoose,likelySurfaces} from './surface.js';
import {pavementHalf} from './pavement-width.js';
import {streetKerbs} from './street-kerbs.js';
import {packed} from '../ground/parking-demand.js';

const RANK={motorway:9,trunk:8,primary:7,secondary:6,tertiary:5,unclassified:4,residential:4,living_street:3,unknown:2,service:1,track:0};
// Names of junctions are read on the Earth (core/fixed.js): one street has one name, and one order, from any start.
const key=([x,z],origin=null)=>{const [a,b]=fixedOf(x,z,origin);return `${Math.round(a*4)},${Math.round(b*4)}`;};
const median=list=>{const s=list.toSorted((a,b)=>a-b);return s[Math.floor(s.length/2)];};
export const isMinor=edge=>edge.cls==='service' || edge.cls==='unknown' || edge.cls==='track';

// Some providers add a second, unclassified copy of a street or parking aisle.
function dropShadows(roads) {
  const strong=roads.filter(r=>r.cls!=='unknown');
  return roads.filter(road=>{
    if (road.cls!=='unknown') return true;
    const pts=samples(road.points,6);
    const close=pts.filter(p=>strong.some(o=>p.x>o.box[0]-5 && p.x<o.box[2]+5 && p.z>o.box[1]-5 && p.z<o.box[3]+5 &&
      o.points.some((a,i)=>i && segmentDistance(p.x,p.z,o.points[i-1],a)<4.5))).length;
    return close<pts.length*.6;
  });
}
function segmentDistance(x,z,[ax,az],[bx,bz]) {
  const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
  return Math.hypot(x-ax-dx*t,z-az-dz*t);
}

/**
 * Half width to the visible pavement edge, from infrared contrast. Null when unclear. The reading leaves out what lies about a street
 * but is not its carriageway: the first and last 12 m (junction mouths and corners), pavement past a neighbouring road (`blocked`:
 * slip lanes, the twin carriageway), and a walk or island poured against the kerb (concrete is brighter than asphalt: a bright band
 * reaching the edge wider than a gutter pan ends the street at the gutter). The infrared edge lies about half a metre out from the kerb's
 * face (the kerb's top, and the photograph's blur over the grass beyond): readings are taken that much in.
 */
export function measureHalfWidth(points,imagery,min,max,blocked=null) {
  const [a,b]=measureSides(points,imagery,min,max,blocked) ?? [null,null];
  if (a==null && b==null) return null;
  const value=a!=null && b!=null?(a+b)/2:a ?? b;
  return value<min-.6 || value>max+1?null:Math.max(min,Math.min(max,value));
}
/** The same reading each side, [left, right] of the drawn line (metres to the kerb's face), each null when unclear; null without a photograph. */
export function measureSides(points,imagery,min,max,blocked=null) {
  if (!imagery) return null;
  const reach=[[],[]],total=lengthOf(points),lum=(x,z)=>{const c=imagery.color?.(x,z);return c?(c[0]+c[1]+c[2])/(c[0]>1 || c[1]>1 || c[2]>1?3:3/255):null;};
  for (const p of samples(points,7).slice(1,-1)) {
    if (total>40 && (p.s<12 || p.s>total-12)) continue;
    const centre=[-1,0,1].map(o=>imagery.ndvi(p.x-p.dz*o,p.z+p.dx*o));
    if (centre.some(v=>v==null) || Math.min(...centre)>.08) continue;
    const base=Math.min(.06,median(centre)),bright=lum(p.x,p.z);
    for (const [side,list] of [[-1,reach[0]],[1,reach[1]]]) {
      // Pavement that belongs to a neighbouring road says nothing about this one.
      const limit=blocked?blocked(p,side):Infinity;
      let lit=null;
      for (let d=Math.max(1.5,min-.8);d<=Math.min(limit,max+1.5);d+=.25) {
        const x=p.x-p.dz*d*side,z=p.z+p.dx*d*side,v=imagery.ndvi(x,z);
        if (v==null) break;
        if (bright!=null) {const l=lum(x,z);if (l!=null && l-bright>38) lit??=d;else lit=null;}
        if (v-base>.13) {list.push(lit!=null && d-lit>1.2?lit+.45:d-.45);break;}
      }
    }
  }
  // Crowns overhang the curb and shorten readings, so use the upper half of them.
  const settle=list=>list.length<3?null:list.toSorted((a,b)=>a-b)[Math.floor(list.length*.7)];
  return reach.map(settle);
}

const KERBABLE=/^(trunk|primary|secondary|tertiary|unclassified|residential|living_street)$/;
const DEFAULTS={
  // half width, min, max, speed m/s
  motorway:[7.6,5.2,15,29],trunk:[6.2,4.4,11,24],primary:[6.6,4.4,11,18],secondary:[6,4.2,10.5,18],tertiary:[5.4,4,8.5,15],
  unclassified:[4.2,3,6,14],residential:[4.5,3.2,5.25,11],living_street:[3.6,2.6,4.6,7],unknown:[2.6,1.8,4.5,7],
  service:[3,2,5.5,6],track:[1.7,1.3,3,6],
};

// What lies beside the counted lanes of a local street, metres a side. Of 349 such streets the photograph makes nearly all 9 m wide; with
// room for parked cars on top (2.2) one whose photograph had not come was laid 11.5 m wide and shrank when it did.
const LOCAL_ASIDE=.9;

function crossSection(edge,imagery,density,beside,room=Infinity) {
  const {cls,service,link,oneway}=edge;
  let [half,min,max,speed]=DEFAULTS[cls] ?? DEFAULTS.service;
  if (link) {half=3.6;min=2.8;max=6.5;speed=Math.min(speed,16);}
  if (service==='driveway') {half=1.9;min=1.5;max=3.4;}
  else if (service==='parking_aisle') {half=3.3;min=2.8;max=3.9;}
  else if (service==='alley') {half=2.4;min=1.9;max=3.4;}
  if (oneway && cls==='residential') half=3.4;
  // The photograph has not come. Out of town a collector is two lanes and little else (AASHTO table 6-5: 24 to 26 ft in all).
  const unseen=!imagery || edge.points.every(p=>imagery.ndvi(p[0],p[1])==null);
  if (unseen && cls==='tertiary' && !link && !oneway && density<.6) half=4;
  let measured=service==='parking_aisle'?null:measureHalfWidth(edge.points,imagery,min,max,beside?.blocked);
  // A one-way carriageway's outer kerb, read on its own (toward its median the photograph may see a painted median and its twin).
  const sides2=oneway && service!=='parking_aisle'?measureSides(edge.points,imagery,min,max+3,beside?.blocked):null;
  let kerbRead=false,wideRead=false,lanesHalf=null;
  // A local street is built to its town's standard width: a reading within the photograph's noise of it (0.75 m a side: crowns, cars,
  // driveways) is that standard, so one street keeps one width from piece to piece; only a plainly different street keeps its reading.
  if (measured!=null && !link && !service && (cls==='residential' || cls==='living_street' || cls==='unclassified') && Math.abs(measured-half)<=.75) measured=half;
  const freewayish=cls==='motorway' || cls==='trunk' && !link && (edge.facts?.hpms?.fsys ?? 9)<=2;
  let surveyed=isMinor(edge) || cls==='living_street'?null:surveyedLanes(edge);
  const sides=sidesOfEdge(edge),h=edge.facts?.hpms,mapped=edge.width ?? edge.facts?.width;
  // A median the inventory knows on a street mapped as one line (a divided street is mapped as two).
  const middle=!oneway && !beside?.gap && !surveyed?.centre?medianOf(h,edge.facts?.divider):null;
  // A centre turn lane the survey's count left out, on evidence only (centre-lane.js): the inventory says so here, or on the street straight
  // on with nothing between saying otherwise, or the photograph shows it. A wider pavement alone is not evidence.
  const question=centreQuestion(edge,surveyed,middle),evidence=question==='hpms'?'hpms':edge.centreSeen && !middle && !beside?.gap?'photo':question==='read' && edge.centreNear?'near':null;
  if (evidence) surveyed={...surveyed ?? {lanes:[1,1],sure:.6,source:'photo'},centre:true};
  if (surveyed) {
    // The survey says how many lanes; the photograph only how much lies beside them.
    const [f,b]=surveyed.lanes,W=laneOf(edge,freewayish),bike=sides.bikes.some(v=>/lane|track/.test(v ?? ''))?1.8:0;
    const shoulder=freewayish && h?.shoulderR!=null?Math.max(1,Math.min(6,(h.shoulderR ?? 0)+(h.shoulderL ?? 0))):3.4;
    let need=oneway?(f*W+(freewayish?shoulder:1.1))/2+bike/2:Math.max(f,b)*W+(surveyed.centre?1.8:0)+(middle?.width ?? 0)/2+.35+bike;
    const read=mapped?mapped/2:measured?Math.round(measured*2)/2:null,parked=sides.parking.some(v=>v && v!=='no');
    // The inventory counts through lanes only: an arterial a lane wider than them, with no parking, keeps that room in its middle (unless it
    // says what turns). The street engine plans these streets from their tags, so this sets their width, never a turn band (addCentre).
    if (surveyed.source==='hpms' && !surveyed.centreKnown && !oneway && RANK[cls]>=5 && read!=null && read-need>=1.6 && !parked) {surveyed={...surveyed,centre:true};need+=1.8;}
    else if (surveyed.centre && surveyed.source==='hpms' && evidence!=='photo') need+=1.8;
    // The lanes set the width; the photograph only adjusts it within what may lie beside them: parking where the survey says cars stand
    // or on a local street (US local streets park), else half a metre each side (it also sees islands, turn bays and slip lanes).
    // A road with shoulders (the inventory's paved or gravel shoulder types, or out of town) keeps them: as wide as the inventory says.
    const local=RANK[cls]<=4,st=h?.shoulderType,open=st>=2 && st<=6 || density<(cls==='residential' || cls==='living_street'?.35:.6);
    const shoulders=open?Math.max(.6,Math.min(3,h?.shoulderR ?? 1.8)):0;
    const aside=oneway?(parked?2.4:Math.max(.3,shoulders)):parked || local && !sides.parking.every(v=>v==='no')?2.2:Math.max(.5,shoulders);
    half=read!=null?Math.max(need,Math.min(read,need+aside)):need+(oneway?0:parked?2.4:sides.parking.every(v=>v==='no')?.6:RANK[cls]>=5?.6:cls==='residential' && !unseen?2.2:LOCAL_ASIDE);
    // A one-way street (no twin beside it) is as wide as it reads kerb to kerb: its lanes and whatever lies beside them (parking, bike
    // lanes, room to turn), up to 3.2 m more than the lanes (W 12th in Kansas City: two lanes between two rows of cars, int2 audit).
    // A divided street's carriageway keeps the width its lanes and shoulder give it (as deployed): the wider reading moved slip gores and
    // merges off their deployed paint at Bass Lake/Northwest and Zachary (int audit).
    if (oneway && !freewayish && !mapped && !beside?.gap && sides2?.[0]!=null && sides2[1]!=null) {half=Math.max(need,Math.min(need+1.6,(sides2[0]+sides2[1])/2));kerbRead=true;}
    lanesHalf=need;max=Math.max(max,half);
  } else if (mapped) half=Math.max(min,Math.min(max,mapped/2));
  // Snap to half metres so one street keeps one width from block to block.
  else if (measured) half=Math.max(min,Math.min(max,Math.round(measured*2)/2));
  // A two-way street of the busier classes is as wide as two readings agree it is (pavement-width.js), its lanes at the least: many a
  // town's main road has two lanes on pavement for four, and cut to its lanes it would leave a strip of paving behind the kerb.
  if (!oneway && !link && !freewayish && !mapped && !middle && RANK[cls]>=5 && !edge.bridge && !edge.tunnel && !isLoose(edge) && imagery) {
    const seen=pavementHalf(edge.points,imagery,measured,beside?.blocked),least=lanesHalf ?? 3.7,wide=seen==null?0:Math.min(Math.round(seen*2)/2,least+(least>6?1:3.8));   // two lanes each way are cut to fit already
    if (wide>=least+.5) {half=lanesHalf==null?wide:Math.max(half,wide);wideRead=true;max=Math.max(max,half);}
  }
  // Where cars stand along both kerbs all day the photograph shows only the strip between them: such a street has room for its cars.
  if (cls==='residential' && !oneway && !link && !isLoose(edge) && packed(density)>.5) half=Math.max(half,4.25);
  // A carriageway never reaches past the middle of its median.
  if (beside?.gap) half=Math.max(min*.8,Math.min(half,beside.gap/2-.6));
  // Nor into the walls along it.
  const squeezed=Boolean(surveyed) && room<half-.5;
  if (room<half) half=Math.max(min*.7,room);
  const pavement=half*2,rural=density<(cls==='residential' || cls==='living_street'?.35:.6);
  const major=RANK[cls]>=5 && !link;
  // A trunk the inventory counts kerb parking on (HPMS PARKING 1, 2) is a town's street, never a freeway.
  const freeway=cls==='motorway' || (cls==='trunk' && rural || freewayish) && !(edge.facts?.hpms?.parking===1 || edge.facts?.hpms?.parking===2);
  const curbed=!freeway && !(link && rural) && cls!=='track' && (cls==='service'?false:!rural && cls!=='unknown') && !isLoose(edge);
  let lanes,centre=0;
  const laneWidth=freeway?3.65:major?3.45:3.2;
  if (oneway) lanes=[Math.max(1,Math.min(6,Math.round((pavement-(freeway?3.6:major?1.2:1.2))/laneWidth))),0];
  else {
    // Three, five or seven lanes: the odd one in the middle is shared by left turns.
    const fit=major?Math.max(2,Math.min(7,Math.round((pavement-.9)/laneWidth-.12))):2,turning=fit>2 && fit%2===1 && (fit>3 || RANK[cls]>=6);
    if (turning) centre=Math.min(4.2,pavement-.9-(fit-1)*Math.min(laneWidth,(pavement-4.4)/(fit-1)));
    const each=major?Math.max(1,fit>>1):1;
    lanes=[each,each];
  }
  if (isMinor(edge) || cls==='living_street' || oneway && RANK[cls]<=4 && half<(cls==='residential'?5.6:4.4)) lanes=oneway?[1,0]:[1,1];
  let width=laneWidth;
  if (surveyed) {
    lanes=surveyed.lanes.slice();
    const W=laneOf(edge,freewayish);
    // Where walls or a median leave less room than the count needs, as many lanes as a car fits in (2.75 m) are kept.
    const gap=(middle?.width ?? 0)/2;
    // A freeway's shoulders give way (to 1 m) before a surveyed lane does.
    if (oneway) {
      lanes[0]=Math.min(lanes[0],Math.max(1,Math.floor((half*2-(freeway?1:1.1))/2.9)));
      // Two lanes counted on a one-way street where homes stand shoulder to shoulder are the lane and its row of parked cars, unless there is
      // room for two and for cars at both kerbs.
      if (cls==='residential' && lanes[0]===2 && half<5.2 && !surveyed.turns && packed(density)>.5) lanes[0]=1;
    } else {
      const fit=Math.max(1,Math.floor((half-.35-gap-(surveyed.centre?1.4:0))/3.05));
      lanes=lanes.map(n=>Math.min(n,fit));
    }
    if (oneway) {width=Math.min(W,(half*2-(freeway?shoulderOf(half,lanes[0],W):1.1))/lanes[0])-.15;centre=0;}
    else {
      centre=surveyed.centre?Math.min(3.6,Math.max(2.8,(half-.35-gap-Math.max(...lanes)*W)*2)):0;
      width=Math.min(W,(half-.35-gap-centre/2)/Math.max(...lanes))-.3;
    }
  }
  return {half,density,measured:Boolean(measured),divided:Boolean(beside?.gap),curbed,rural,freeway,lanes,centre,laneWidth:width,speed,rank:RANK[cls] ?? 1,
    sure:surveyed?.sure ?? (measured?.45:.2),counted:surveyed?.source ?? (measured?'photo':'class'),...(surveyed?.single?{single:true}:{}),...(squeezed?{squeezed}:{}),
    ...(surveyed?.turns?{turns:surveyed.turns}:{}),...(middle && !centre && lanes[0] && lanes[1]?{median:middle}:{}),...(evidence?{addCentre:evidence}:{}),survey:sides,measuredHalf:measured ?? null,room,gap:beside?.gap ?? 0,...(kerbRead?{kerbRead}:{}),...(wideRead?{wideRead}:{}),
    // The photograph's outer kerb of a one-way carriageway, metres right of travel from its mapped line (roads/splits.js pairCarriageways).
    ...(sides2?.[oneway<0?0:1]!=null?{outerRead:sides2[oneway<0?0:1]}:{})};
}

/** What the survey says of each side, [left,right] in the edge's direction: walks, bike lanes, parking ('no' or how cars stand), shoulders. */
export function sidesOfEdge(edge) {
  const f=edge.facts ?? {},flip=edge.oneway===-1,turn=v=>flip?[v[1],v[0]]:v,none=[undefined,undefined];
  const pk=edge.facts?.hpms?.parking,fed=pk===2?['parallel','parallel']:pk===3?['no','no']:none;
  return {walks:turn(f.walks ?? none),bikes:turn(f.bikes ?? none),parking:f.parking?turn(f.parking):fed,shoulders:turn(f.shoulders ?? none)};
}

/** Shoulders (both, metres) of a one-way freeway carriageway: 3.4 where there is room, never under 1. */
export const shoulderOf=(half,n,w)=>Math.max(1,Math.min(3.4,half*2-n*w));

// Lane widths by kind of street: freeways 12 ft, arterials 11 ft, the rest 10 ft and a little.
const laneOf=(edge,freeway)=>{
  // The inventory's measured lane width, where it gives one.
  const w=edge.facts?.hpms?.laneWidth;
  if (w>=2.7 && w<=4.1) return w;
  return freeway?3.65:edge.link?3.7:RANK[edge.cls]>=5?3.4:3.2;
};

export function densityAlong(points,buildings) {
  let near=0;
  const box=boxOf(points);
  for (const {area,box:b} of buildings) {
    if (area<45) continue;
    const x=(b[0]+b[2])/2,z=(b[1]+b[3])/2;
    if (x<box[0]-60 || x>box[2]+60 || z<box[1]-60 || z>box[3]+60) continue;
    if (points.some((p,i)=>i && segmentDistance(x,z,points[i-1],p)<60)) near+=Math.min(5,Math.max(1,area/260));
  }
  return near/Math.max(.6,lengthOf(points)/100);
}

/**
 * The lanes of streets whose survey did not come (data/road-facts.js), from their class and how built up it is about them, as the survey
 * has them over twelve towns: a two-way primary among houses has four in nine cases of ten, a secondary three or four, a tertiary two; a
 * carriageway of one direction has two at the least. Told as a count, so that all who read lanes agree. Country roads are left to
 * the photograph, and the count goes when the tile is made again with its survey.
 */
export function assumeLanes(roads,buildings) {
  for (const r of roads) {
    if (r.facts?.known || r.facts?.hpms || r.link || !(RANK[r.cls]>=6)) continue;
    const built=densityAlong(readingStretch(r.read ?? r.points),buildings),lanes=r.oneway?2:built>=(r.cls==='secondary'?3:.6)?4:0;
    if (lanes) r.facts={...r.facts,hpms:{lanes,ft:r.oneway?1:2,assumed:true}};
  }
}

/** The middle stretch of a mapped segment: the only part its cross-section is read from. */
export function readingStretch(points) {
  const total=lengthOf(points);
  return total<240?points:slice(points,total/2-120,total/2+120);
}

/** A street the map calls under construction: is there pavement along it to be seen? */
function pavedAlong(road,imagery) {
  let paved=0,n=0;
  for (const p of samples(readingStretch(road.read ?? road.points),9)) for (const o of [-2.2,0,2.2]) {
    const v=imagery.ndvi(p.x-p.dz*o,p.z+p.dx*o);
    if (v==null) continue;
    n++;
    // Broken ground counts: it is grass that says no street lies here.
    if (v<.19) paved++;
  }
  return !n || paved>n*.55;
}

// A segment's cross-section depends on the segment alone, so tiles built by
// different workers, in any order, agree about it.
function sectionFor(road,imagery,buildings,roads=[]) {
  const stretch=readingStretch(road.read ?? road.points);
  return crossSection({...road,points:stretch},imagery,densityAlong(stretch,buildings),besides(road,stretch,roads),RANK[road.cls]>=3 && !road.bridge && !(road.level>0) && known(road)?wallRoom(stretch,buildings):Infinity);
}

// Every tile that meets a short street holds all the walls along it; of a long one each may know a different stretch.
const known=road=>(!road.read || road.read===road.points) && lengthOf(road.points)<=200;

const READ=40; // m past the window: streets this near are read
/** Roads a window reads widths for: those over it, and those a deck over it carries on from. */
export function readRoads(roads,box) {
  if (!box) return new Set(roads);
  const near=r=>r.box[0]<box[2]+READ && r.box[2]>box[0]-READ && r.box[1]<box[3]+READ && r.box[3]>box[1]-READ,out=new Set(roads.filter(near)),spans=new Set();
  const queue=[...out].filter(r=>r.bridge),at=new Map();
  for (const r of roads) for (const j of r.joints ?? []) {if (!at.has(j.key)) at.set(j.key,[]);at.get(j.key).push(r);}
  // A short piece takes the section of the street it continues (evenWidths): that one is read too, or this tile would copy a guess where the next copies a reading.
  for (const r of [...out]) if (RANK[r.cls]>=3 && !r.bridge) for (let k=1;k<(r.joints?.length ?? 0);k++) {
    const a=r.joints[k-1],b=r.joints[k],piece=r.points.slice(a.i,b.i+1);
    if (piece.length>1 && near({box:boxOf(piece)}) && lengthOf(piece)<=SHORT) for (const end of [a,b]) for (const o of at.get(end.key)) if (o.cls===r.cls && o.link===r.link && o.oneway===r.oneway && !o.bridge) out.add(o);
  }
  if (!queue.length) return out;
  // A deck mapped in several pieces is followed to the streets at both its ends.
  while (queue.length) {
    const e=queue.pop();
    for (const j of e.joints ?? []) for (const r of at.get(j.key)) {
      if (out.has(r)) {if (r.bridge && !spans.has(r)) {spans.add(r);if (r!==e) queue.push(r);}continue;}
      if (r.cls!==e.cls && r.bridge) continue;
      out.add(r);
      if (r.bridge) {spans.add(r);queue.push(r);}
    }
  }
  return out;
}

/** What runs beside a road: where its reading must stop, and how far off its twin carriageway is. */
function besides(road,stretch,roads) {
  const box=boxOf(stretch),near=roads.filter(o=>o.box[0]<box[2]+34 && o.box[2]>box[0]-34 && o.box[1]<box[3]+34 && o.box[3]>box[1]-34 && o.id!==road.id && !(o.bridge && !road.bridge) &&
    (o.service!=='driveway' && o.cls!=='track'));
  if (!near.length) return null;
  const DH=o=>(DEFAULTS[o.cls] ?? DEFAULTS.service)[0]*(o.link?.55:1);
  const look=(p,side)=>{
    let limit=Infinity,twin=Infinity;
    for (const o of near) {
      if (p.x<o.box[0]-30 || p.x>o.box[2]+30 || p.z<o.box[1]-30 || p.z>o.box[3]+30) continue;
      const q=project(o.points,p.x,p.z);
      if (!q || q.distance>30 || q.distance<1) continue;
      const lateral=((q.x-p.x)*-p.dz+(q.z-p.z)*p.dx)*side,ahead=Math.abs((q.x-p.x)*p.dx+(q.z-p.z)*p.dz);
      if (lateral<=0 || ahead>lateral) continue;
      limit=Math.min(limit,lateral-DH(o)*.8);
      const dot=q.dx*p.dx+q.dz*p.dz;
      if (road.oneway && o.oneway && o.cls===road.cls && !o.link && !road.link && lateral<26 && dot*Math.sign(road.oneway)*Math.sign(o.oneway)<-.9) twin=Math.min(twin,lateral);
    }
    return {limit,twin};
  };
  const gaps=[];
  for (const p of samples(stretch,14)) {const g=Math.min(look(p,-1).twin,look(p,1).twin);if (g<Infinity) gaps.push(g);}
  gaps.sort((a,b)=>a-b);
  return {blocked:(p,side)=>look(p,side).limit,gap:gaps.length>2?gaps[Math.floor(gaps.length*.2)]:0};
}

// The name of a meeting place: a mapped connector where there is one. Ways without
// connectors (tests, other providers) meet where their vertices coincide.
const nameAt=(road,i,origin)=>road.joints?.find(j=>j.i===i)?.key ?? (road.joints?.length?`${key(road.points[i],origin)}:${road.segment ?? road.id}`:key(road.points[i],origin));

const namesOf=(road,origin)=>road.points.map((p,i)=>road.joints?.length && i && i<road.points.length-1 && !road.joints.some(j=>j.i===i)?null:nameAt(road,i,origin));

const SHOULDER=.5,TILE=256,EDGE=48,KNOWN=180; // buildings are held to 240 m past the window (data/vectors.js) and count within 60 m of a street
/** Says of each street read here whether it has a kerb (section.curbed) and what stands at its edges (section.edging). */
function readKerbs(roads,read,buildings,edging,box) {
  const speaks=road=>KERBABLE.test(road.cls) && !road.section.freeway && !isLoose(road);
  // A street further off is asked only as a neighbour: its buildings are counted then, and one too far off to know them all says nothing.
  const one=road=>{
    const stretch=readingStretch(road.read ?? road.points),[w,n,e,s]=boxOf(stretch);
    if (!read.has(road) && box && (w<box[0]-KNOWN || n<box[1]-KNOWN || e>box[2]+KNOWN || s>box[3]+KNOWN)) return null;
    return edging(road,stretch,read.has(road)?road.section:{...road.section,density:densityAlong(stretch,buildings)},read.has(road));
  };
  // Tiles stand side by side: a street listens only to what every tile that draws it (its own 256 m and 16 round them) knows, or its kerb would end at the line between two.
  const reach=new Map(),common=road=>{
    if (!reach.has(road)) reach.set(road,[0,1].map(k=>[box[k]+TILE*Math.floor((road.box[k+2]-EDGE-box[k])/TILE)-KNOWN,box[k+2]+TILE*Math.ceil((road.box[k]+EDGE-box[k+2])/TILE)+KNOWN]));
    return reach.get(road);
  };
  const hears=(road,other)=>{
    if (!box) return true;
    const b=boxOf(readingStretch(other.read ?? other.points));
    return common(road).every(([from,to],k)=>b[k]>=from && b[k+2]<=to);
  };
  const found=new Map(),kept=road=>{if (!found.has(road)) found.set(road,one(road));return found.get(road);};
  const settled=streetKerbs(roads,{read:kept,names:road=>road.names,hears,may:road=>speaks(road) && !road.link});
  for (const road of roads) if (read.has(road) && speaks(road)) {
    const edge={...kept(road),...settled(road)};
    Object.assign(road.section,{edging:edge,curbed:edge.kerb>.5 && (!road.link || road.section.curbed)});
    // Without a kerb the worn shoulder beside the pavement reads as pavement too (crossSection's two readings): it is not.
    if (road.section.wideRead && !road.section.curbed) road.section.half-=SHOULDER;
  }
}

/** roads: loaded with a generous window. Returns {nodes:Map, edges:[]} */
/** plan(road,section) -> a planned section or null (gen/streets2: the street engine's lanes). */
/** edging(road,stretch,section) -> what stands at its edges (roads/edge.js), or null: then how built-up it is says whether it has a kerb. */
export function buildNetwork(roads,imagery,buildings=[],box=null,origin=null,plan=null,fields=[],edging=null) {
  let usable=dropShadows(roads).map(road=>({...road,section:null}));
  const read=readRoads(usable,box);
  if (imagery) usable=usable.filter(road=>!road.construction || !read.has(road) || pavedAlong(road,imagery));
  // Pieces whose street, straight on, is surveyed with a shared centre lane their own record is silent on (centre-lane.js).
  for (const road of centreAlong(usable)) road.centreNear=true;
  // Those the photograph shows one on. Judged like the widths, on the stretch of the whole mapped piece that every tile reads.
  if (imagery) for (const road of centreShown(usable.filter(r=>read.has(r)),(r,lanes)=>centreOdds(readingStretch(r.read ?? r.points),imagery,{lanes,cls:r.cls,aadt:r.facts?.hpms?.aadt}))) road.centreSeen=true;
  // A short piece tagged fewer lanes than its street on both sides and the inventory (lane-count.js evenLaneTags).
  for (const [road,lanes] of evenLaneTags(usable)) road.facts={...road.facts,lanes,lanesFrom:'street'};
  for (const road of usable) {
    // Widths are read where they can be seen from here; further roads only shape the network.
    const seen=read.has(road);
    road.section=sectionFor(road,seen?imagery:null,seen?buildings:[],seen?usable:[]);
    road.names=namesOf(road,origin);
  }
  if (edging && imagery) readKerbs(usable,read,buildings,edging,box);
  if (plan) for (const road of usable) road.section=plan(road,road.section) ?? road.section;
  const uses=new Map(),places=new Map();
  for (const road of usable) {
    const seen=new Set(),last=road.points.length-1;
    road.names.forEach((k,i)=>{
      if (!k || seen.has(k) && i!==last) return;
      seen.add(k);
      uses.set(k,(uses.get(k) ?? 0)+1);
      // Quantised tiles place one connector a little differently on each way: settle on one spot.
      const held=places.get(k);
      if (!held || road.id<held.id) places.set(k,{id:road.id,p:road.points[i]});
    });
  }
  const nodes=new Map();
  const node=k=>{
    const [x,z]=places.get(k).p;
    if (!nodes.has(k)) nodes.set(k,{key:k,x,z,mapped:mapped.get(k),edges:[]});
    return nodes.get(k);
  };
  // Split at every place another road also uses.
  let pieces=[];
  for (const road of usable) {
    const at=i=>road.names[i]?places.get(road.names[i]).p:road.points[i],last=road.points.length-1;
    let run=[at(0)],from=road.names[0],start=0;
    // Where each piece lies on its whole mapped segment.
    const span=(road.to ?? 1)-(road.from ?? 0) || 1,total=lengthOf(road.points)/span,first=(road.from ?? 0)*total;
    for (let i=1;i<=last;i++) {
      run.push(at(i));
      if (i===last || road.names[i] && uses.get(road.names[i])>1) {
        const mapped=lengthOf(run);
        if (mapped>.3) pieces.push({...road,points:run,from,to:road.names[i],phase:{at:first+start,mapped,total}});
        start+=mapped;
        run=[at(i)];from=road.names[i];
      }
    }
  }
  // Each street followed straight on through its pieces is one smooth curve (curves.js); nodes it passes move onto it.
  for (const piece of pieces) piece.asMapped=piece.points;
  // Far off, where a street is known to a different length, tiles may smooth it a little differently: what is counted asks for the mapped spot.
  const mapped=new Map([...places].map(([k,{p}])=>[k,p]));
  smoothPieces(pieces,places);
  const edges=[],named=new Set();
  for (const piece of pieces) {
    const flip=piece.oneway===-1;
    let points=flip?piece.points.toReversed():piece.points;
    if (piece.from===piece.to && lengthOf(points)<8) continue;
    const a=node(flip?piece.to:piece.from),b=node(flip?piece.from:piece.to);
    const edge={id:`${a.key}>${b.key}:${piece.cls}${piece.service ?? ''}${piece.bridge?'^':''}`+(named.has(`${a.key}>${b.key}`)?`~${piece.id}`:''),a,b,cls:piece.cls,service:piece.service ?? '',link:Boolean(piece.link),
      reading:readingStretch(piece.read ?? piece.asMapped),streetTags:withFacts(piece.streetTags ?? {},piece.facts),facts:piece.facts ?? null,aadt:piece.aadt,streetReverse:flip,cycleDesignated:piece.cycleDesignated,busDesignated:piece.busDesignated,name:piece.name,oneway:Boolean(piece.oneway),bridge:Boolean(piece.bridge),level:piece.level ?? 0,surface:piece.surface,width:piece.width,osm:piece.osm,
      points,length:lengthOf(points),box:boxOf(points)};
    if (piece.passage) edge.passage=true;
    if (piece.routes) Object.assign(edge,{routes:piece.routes,leads:piece.leads});
    Object.assign(edge,piece.section);
    edge.phase={at:piece.phase.at+(flip?piece.phase.mapped:0),dir:flip?-1:1,scale:piece.phase.mapped/(edge.length || 1),total:piece.phase.total};
    // The survey's own file first: it is whole or not there, while the map's tiles say the limit only where they hold the whole street.
    const limit=piece.facts?.speed ?? piece.speed ?? piece.facts?.hpms?.speed;
    // No sign gives a limit that is only guessed from the class while the survey has not come (props).
    edge.posted=Boolean(limit) || Boolean(piece.facts?.known);
    if (limit) edge.speed=Math.max(2.5,Math.min(34,limit));
    edges.push(edge);
    named.add(`${a.key}>${b.key}`);
    a.edges.push({edge,out:true});
    b.edges.push({edge,out:false});
  }
  // A deck carries the street that runs onto it: the wider of the two it joins.
  for (const edge of edges) {
    if (!edge.bridge) continue;
    const on=abutting(edge);
    if (!on.length) continue;
    const {half,lanes,centre,laneWidth,curbed,freeway,laneSpec}=on.reduce((p,q)=>q.half>p.half?q:p);
    Object.assign(edge,{half,lanes,centre,laneWidth,curbed,freeway,laneSpec});
  }
  const rings=fitRoundabouts(edges);
  restorePartingLanes(nodes);
  evenWidths(edges);
  fillDips(edges);
  openFrontage(edges,fields);
  pockets(edges);
  pairTwins(edges);
  alignRuns(edges,imagery);
  placeLines(edges);
  for (const edge of edges) if (edge.shift) edge.box=boxOf(edge.points);
  likelySurfaces(edges,isMinor);
  fitDividedEntries(nodes,imagery);
  alignGores(nodes);
  fitSlipTurns(edges,heading);
  fitApproaches(edges,nodes,imagery,box);
  planTapers(nodes);
  readBayHeads(edges,imagery,box);
  for (const edge of edges) {
    if (imagery?.color && edge.rural && pairedYellow(edge,imagery)) edge.pairedYellow=true;
    for (const end of ['a','b']) edge[end==='a'?'trimA':'trimB']=trim(edge,end);
  }
  return {nodes,edges,rings};
}

// A farmstead can raise the building count on one short section. Keep
// the open verges of the road on both sides where no walk or curb is
// mapped. The reads are simultaneous so a change never propagates.
export function openFrontage(edges,fields=[]) {
  const open=[];
  for (const e of edges) {
    if (e.rural || (e.planned && e.length<=150) || e.oneway || e.bridge || e.link || e.roundabout || e.roundApproach ||
        e.rank<5 || e.rank>7 || e.density>1.6 || e.centre || e.lanes[0]!==1 || e.lanes[1]!==1) continue;
    const tags=e.streetTags ?? {};
    if (Object.keys(tags).some(k=>/^(sidewalk|cycleway|kerb|parking)(:|$)/.test(k) && tags[k]!=='no')) continue;
    if (e.length>150) {
      // A single farmstead on a long link can promote the entire road
      // to urban. Require actual crop polygons along most of the link.
      if (!fields.length || e.length>1000) continue;
      // A planned section may know just the travel lane count. Keep
      // explicit kerbs, parking, medians and multimodal sections intact.
      const h=e.facts?.hpms;
      if (h?.shoulderType===7 || h?.parking===1 || h?.parking===2 || e.median ||
          e.laneSpec?.some(l=>l.kind!=='lane' && l.kind!=='shoulder')) continue;
      let hits=0;
      for (let i=0;i<7;i++) {
        const p=pointAt(e.points,e.length*(i+.5)/7);
        if ([-32,32].some(r=>{
          const x=p.x-r*p.dz,z=p.z+r*p.dx;
          return fields.some(({box:b,outer,holes})=>b && outer && x>=b[0] && x<=b[2] && z>=b[1] && z<=b[3] &&
            insideRing(outer,x,z) && !holes?.some(h=>insideRing(h,x,z)));
        })) hits++;
      }
      if (hits>=5) open.push(e);
      continue;
    }
    const ends=[e.a,e.b];
    if (ends.some(n=>n.edges.some(q=>q.edge.service==='driveway' || q.edge.cls==='residential'))) continue;
    if (ends.every(n=>n.edges.some(({edge:o})=>o!==e && o.rural && !o.curbed && !o.link && !o.oneway &&
        o.cls===e.cls && o.name===e.name && straight(e,o,n)))) open.push(e);
  }
  for (const e of open) {e.curbed=false;e.rural=true;}
}

// What the surveyor said of bicycles and walks, in the words the street readers know (streetscape/read-road.js).
const SIDE_TAGS=/^(cycleway|sidewalk|busway|bus:lanes|psv:lanes|lanes:bus|parking|shoulder)(:|$)/;
function withFacts(tags,facts) {
  if (!facts) return tags;
  const out={...tags},had=k=>Object.keys(tags).some(q=>q.split(':')[0]===k.split(':')[0]);
  // Every side-tag the surveyor gave (cycleway:right:buffer, sidewalk:left, busway:right...), where the map's own tags are silent.
  for (const [k,v] of Object.entries(facts.tags ?? {})) if (SIDE_TAGS.test(k) && !(k in tags) &&
    (!had(k) || /^cycleway:(?:(?:left|right|both):)?(?:buffer|width|separation|oneway)$/.test(k))) out[k]=v;
  // The summary may simply repeat the value of cycleway:left. Expanding
  // it to both sides reserves a second, nonexistent lane and removes parking.
  if (facts.cycleway && !Object.keys(out).some(k=>/^cycleway(:(left|right|both))?$/.test(k))) out.cycleway=facts.cycleway;
  if (facts.sidewalk) out.sidewalk??=facts.sidewalk;
  return out;
}

/** The streets that run onto a bridge at either end, past the other pieces it is mapped in. */
function abutting(edge) {
  const out=[],kin=o=>o.cls===edge.cls && o.link===edge.link && o.oneway===edge.oneway,seen=new Set([edge]),queue=[edge];
  while (queue.length && seen.size<24) {
    const e=queue.shift();
    for (const n of [e.a,e.b]) for (const {edge:o} of n.edges) {
      if (!kin(o) || seen.has(o)) continue;
      seen.add(o);
      if (o.bridge) queue.push(o);else out.push(o);
    }
  }
  return out;
}
const SECTION=['half','lanes','centre','laneWidth','curbed','freeway','rural'],SHORT=90,REACH=380;
// Where the seal ends the kerb ends with it: a piece takes its neighbour's kerb only from a neighbour made of the same.
const sectionOf=(from,to)=>({...Object.fromEntries(SECTION.map(k=>[k,from[k]])),curbed:isLoose(from)===isLoose(to)?from.curbed:to.curbed});
/** A short piece of a street is as wide as the longer piece it continues: it says too little about itself. */
function evenWidths(edges) {
  const takes=[];
  for (const edge of edges) {
    // A short surveyed piece that walls squeezed below its count says too little about itself too.
    const pinched=edge.squeezed && edge.length<=SHORT;
    if (isMinor(edge) || edge.planned || edge.bridge || edge.roundabout || edge.roundApproach || edge.sure>=.75 && !pinched || edge.length>(edge.width?0:SHORT) && edge.length>REACH) continue;
    let best=null;
    for (const node of [edge.a,edge.b]) {
      const on=node.edges.filter(q=>q.edge!==edge && !isMinor(q.edge) && q.edge.cls===edge.cls && q.edge.link===edge.link && q.edge.oneway===edge.oneway);
      // A surveyed neighbour is believed over any length; a guessed one only by a short piece that says too little itself.
      const rank=o=>(o.sure>=.75?1e6:0)+o.length;
      for (const {edge:o} of on) if ((o.sure>=.75 && !o.squeezed || !pinched && o.length>edge.length && edge.length<=SHORT && !edge.width) && (!edge.oneway || (o.a===node)!==(edge.a===node)) && straight(edge,o,node) && (!best || rank(o)>rank(best)+.01 || Math.abs(rank(o)-rank(best))<=.01 && o.id<best.id)) best=o;
    }
    if (!best) continue;
    // Sections are in travel order. Matching endpoints on two bidirectional
    // ways mean they were digitised in opposite directions.
    const lanes=!edge.oneway && (edge.a===best.a || edge.b===best.b)?best.lanes.toReversed():best.lanes;
    // From a surveyed neighbour a long piece takes the lanes, and keeps its own pavement if it holds them.
    if (best.sure>=.75 && edge.length>SHORT) {if (String(lanes)!==String(edge.lanes) || best.centre!==edge.centre) takes.push([edge,{lanes,centre:best.centre,laneWidth:best.laneWidth,half:Math.max(edge.half,best.half),sure:.7,counted:'neighbour'}]);}
    else if (best.half!==edge.half || String(lanes)!==String(edge.lanes)) takes.push([edge,{...sectionOf(best,edge),lanes,sure:Math.min(.7,best.sure),counted:'neighbour'}]);
  }
  // Read from what was measured, not from what was taken: an answer depends on neighbours alone.
  for (const [edge,section] of takes) Object.assign(edge,section);
}
/** A short piece with fewer lanes than the street on both sides of it (a survey's slip on one small way) takes the narrower side's section. */
function fillDips(edges) {
  const takes=[];
  for (const edge of edges) {
    if (isMinor(edge) || edge.planned || edge.link || edge.bridge || edge.roundabout || edge.roundApproach || edge.length>SHORT) continue;
    // The neighbour straight on at each end, its lanes turned to run this edge's way.
    const side=end=>{
      const node=edge[end];
      for (const {edge:o} of node.edges) {
        if (o===edge || isMinor(o) || o.cls!==edge.cls || o.link || o.oneway!==edge.oneway || edge.name && o.name!==edge.name || !straight(edge,o,node)) continue;
        const same=end==='b'?o.a===node:o.b===node;
        if (edge.oneway && !same) continue;
        return {o,lanes:same?o.lanes:[o.lanes[1],o.lanes[0]],same};
      }
      return null;
    };
    const a=side('a'),b=side('b');
    if (!a || !b || a.o===b.o) continue;
    if (!edge.lanes.every((n,i)=>n<a.lanes[i] && n<b.lanes[i] || n===a.lanes[i] && n===b.lanes[i] && n>0) || String(edge.lanes)===String(a.lanes)) continue;
    const k=a.lanes[0]+a.lanes[1]<=b.lanes[0]+b.lanes[1]?a:b;
    takes.push([edge,{...sectionOf(k.o,edge),lanes:k.lanes,sure:.7,counted:'neighbour'}]);
  }
  for (const [edge,section] of takes) Object.assign(edge,section);
}
/** A short two-way piece with more lanes than the street on both sides of it is that street with room to turn (a survey counts turn
 *  lanes): its through lanes are the street's, and what is left between them turns. */
const POCKET=170;
export function pockets(edges) {
  const takes=[];
  for (const edge of edges) {
    // Surveyed turn lanes settle it: a left-only lane nearest the middle is a pocket (and a longer one), none is no pocket.
    const left=edge.turns && ['forward','backward'].some(d=>edge.turns[d]?.[0]?.every(t=>/left|reverse/.test(t)));
    if (edge.oneway || edge.link || isMinor(edge) || edge.bridge || edge.roundabout || edge.roundApproach || edge.single || edge.length>(left?2*POCKET:POCKET) || edge.turns && !left) continue;
    const ends=[];
    for (const node of [edge.a,edge.b]) {
      const on=node.edges.filter(q=>q.edge!==edge && !isMinor(q.edge) && q.edge.cls===edge.cls && !q.edge.oneway && !q.edge.link && straight(edge,q.edge,node));
      if (on.length===1) ends.push(on[0].edge);
    }
    if (ends.length!==2) continue;
    const n=Math.max(...ends[0].lanes);
    if (n!==Math.max(...ends[1].lanes) || n>=Math.max(...edge.lanes)) continue;
    const W=Math.min(...ends.map(e=>e.laneWidth)),room=(edge.half-.35)*2-2*n*(W+.3);
    takes.push([edge,{lanes:[n,n],centre:room>=2.6?Math.min(3.6,room):0,laneWidth:W}]);
  }
  for (const [e,s] of takes) Object.assign(e,s);
}
/** The two carriageways of a divided street carry as many lanes each, unless a survey says otherwise. */
function pairTwins(edges) {
  const takes=[];
  for (const e of edges) {
    if (!e.oneway || e.link || isMinor(e) || e.planned || e.sure>=.75 || e.rank<5 || e.length<30) continue;
    const m=pointAt(e.points,e.length/2);
    let best=null;
    for (const o of edges) {
      if (o===e || !o.oneway || o.link || o.cls!==e.cls || o.box[0]>m.x+40 || o.box[2]<m.x-40 || o.box[1]>m.z+40 || o.box[3]<m.z-40) continue;
      if (o.level!==e.level || o.bridge!==e.bridge || o.name && e.name && o.name!==e.name) continue;
      const q=project(o.points,m.x,m.z);
      if (!q || q.distance>40 || q.distance<3 || q.dx*m.dx+q.dz*m.dz>-.9) continue;
      const score=(o.sure ?? 0)*1e4+o.lanes[0]*100+o.length/1e3;
      if (!best || score>best.score) best={o,score};
    }
    const o=best?.o;
    if (!o || o.lanes[0]===e.lanes[0] || (o.sure ?? 0)<(e.sure ?? 0) || (o.sure ?? 0)===(e.sure ?? 0) && o.lanes[0]<e.lanes[0]) continue;
    const W=e.laneWidth+.15,need=(o.lanes[0]*W+(e.freeway?3.4:1.1))/2;
    // Never grow a carriageway across its mapped median to match an
    // unmeasured class default on the other side of the image window.
    if (e.gap>0 && need>e.gap/2-.6 && o.sure<.75) continue;
    takes.push([e,{lanes:[o.lanes[0],0],half:Math.max(e.half,need),sure:Math.min(.7,o.sure ?? .4),counted:'twin'}]);
  }
  for (const [e,q] of takes) Object.assign(e,q);
}
function straight(a,b,node) {
  const u=heading(a,a.a===node?'a':'b'),v=heading(b,b.a===node?'a':'b');
  return u[0]*v[0]+u[1]*v[1]<-.8;
}

const boxOf=points=>points.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);

/** Unit direction leaving the node along an edge. */
export function heading(edge,end) {
  // Junction control and the crossing search use the surveyed incidence
  // angle. A fitted kerb meets the receiver tangentially by construction.
  if (end==='b' && edge.turnFit?.incidence) return edge.turnFit.incidence;
  const pts=end==='a'?edge.points:edge.points.toReversed();
  let i=1;
  while (i<pts.length-1 && dist(pts[0],pts[i])<9) i++;
  const l=dist(pts[0],pts[i]) || 1;
  return [(pts[i][0]-pts[0][0])/l,(pts[i][1]-pts[0][1])/l];
}

// Distance from the node at which this edge's own cross-section clears the junction.
function trim(edge,end) {
  const node=edge[end];
  if (node.edges.length<2 || node.gore || node.merge && !edge.link || partingAt(node)) return 0;
  if (node.edges.some(q=>q.edge.roundabout)) return edge.roundabout?0:Math.min(edge.length*.2,2.3);
  const [ux,uz]=heading(edge,end);
  let result=0;
  for (const {edge:other,out} of node.edges) {
    if (other===edge) continue;
    // Driveways and lot entrances do not interrupt a street.
    if (isMinor(other) && !isMinor(edge)) continue;
    const [vx,vz]=heading(other,out?'a':'b');
    const cos=ux*vx+uz*vz,sin=Math.abs(ux*vz-uz*vx);
    if (cos<-.93) continue;
    const reach=sin<.2?other.half+edge.half:(other.half+edge.half*Math.max(0,cos))/sin;
    result=Math.max(result,Math.min(26,reach));
  }
  return Math.min(result,edge.length*.45);
}

/** Where one two-way piece of a street parts into the two one-way carriageways of its divided stretch (or they meet again): the same
 *  street running on, no junction (int3 audit: Camelback's eastbound lines stopped 26 m short of where it parts, west of Central). Reads the
 *  node and its pieces only, as roads/splits.js splitsOf does. */
export function partingAt(node) {
  const streets=node.edges.filter(q=>!/^(service|unknown|track)$/.test(q.edge.cls) && !q.edge.link);
  if (streets.length!==3 || node.edges.some(q=>q.edge.roundabout || q.edge.bridge)) return null;
  const two=streets.filter(q=>!q.edge.oneway),one=streets.filter(q=>q.edge.oneway);
  if (two.length!==1 || one.length!==2 || one[0].out===one[1].out) return null;
  const w=two[0],name=e=>e.name ?? '';
  if (one.some(q=>name(q.edge)!==name(w.edge) || q.edge.cls!==w.edge.cls)) return null;
  const dirAt=(edge,out)=>{const p=pointAt(edge.points,out?Math.min(20,edge.length*.5):Math.max(0,edge.length-Math.min(20,edge.length*.5))),q=out?edge.points[0]:edge.points.at(-1),l=Math.hypot(p.x-q[0],p.z-q[1]) || 1;return [(p.x-q[0])/l,(p.z-q[1])/l];};
  const u=dirAt(w.edge,w.out);
  if (one.some(q=>{const v=dirAt(q.edge,q.out);return u[0]*v[0]+u[1]*v[1]>-.7;})) return null;
  return {way:w,twins:one};
}
// A V drawn to one routing node understates the separation of its two
// branches. Correct only a median-limited width, with matching street and
// federal counts on both branches and the same count on the undivided road.
// Keep any wall limit and explicit width. A drive can split a single survey
// stretch into several graph edges, all of which share the same reading.
function restorePartingLanes(nodes) {
  for (const node of nodes.values()) {
    if (node.edges.length<3) continue;
    const split=partingAt(node);
    if (!split) continue;
    const {way:{edge:w},twins}=split,n=w.lanes[0];
    if (n<2 || n!==w.lanes[1] || w.rank<5 || w.freeway || w.turns || !w.name ||
      twins.some(({edge:e})=>e.facts?.lanes!==n || e.facts?.hpms?.lanes!==2*n || e.turns || e.freeway)) continue;
    for (const {edge:first,out} of twins) {
      let e=first;
      while (e && e.lanes[0]<n && e.gap>0 && !e.planned && !e.squeezed && !e.width && !e.facts?.width &&
        e.facts?.lanes===n && e.facts?.hpms?.lanes===2*n && !e.turns && !e.bridge && !e.link && e.name===w.name) {
        const W=laneOf(e,false),half=(n*W+1.1)/2;
        if (e.room<half || e.gap/2-.6>=half || e.half<e.gap/2-.61) break;
        e.half=half;e.lanes=[n,0];e.laneWidth=W-.15;node.fullParting=true;
        const at=out?e.b:e.a;
        const next=at.edges.filter(q=>q.out===out && q.edge.oneway && q.edge.cls===e.cls && !q.edge.link);
        e=next.length===1 && next[0].edge.gap===first.gap?next[0].edge:null;
      }
    }
  }
}

/** True when the node interrupts markings and needs right-of-way rules. */
export function isJunction(node) {
  if (node.gore || partingAt(node)) return false;
  const streets=node.edges.filter(({edge})=>!isMinor(edge));
  return streets.length>=3;
}
