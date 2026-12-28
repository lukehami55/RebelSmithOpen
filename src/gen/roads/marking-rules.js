// Which lines a street carries: one rule for every planner (the street engine's lane lists, streets2/lines.js, and the old kit's
// cross-sections through roads/sections.js), so a street never changes its paint from piece to piece. Evidence first: the survey's
// lane_markings, divider and overtaking tags, then the inventory's traffic and function, then US practice (MUTCD 3B.01, 3B.04-3B.07):
//  - centre lines on arterials; on local streets only with the traffic MUTCD names for them (4,000 a day in towns, 3,000 out of them);
//    on collectors unless the inventory counts under half that (2,000 / 1,500: MUTCD leaves lighter roads to judgement, and a collector
//    that light is an ordinary unmarked street), but always on the map's secondary and greater roads and where the aerial shows one; never on a residential street only because the map counts its two lanes;
//  - a yellow left edge only where a carriageway runs beside a median (its twin, a mapped median) or on a freeway and its ramps;
//  - a slip lane (a link that is no ramp) carries a white edge on its right and nothing on its left;
//  - a short one-way piece crossing between the carriageways of a divided street lies inside a junction and carries no lines.
import {pointAt} from '../../core/line.js';
const RANK={motorway:9,trunk:8,primary:7,secondary:6,tertiary:5,unclassified:4,residential:4,living_street:3,unknown:2,service:1,track:0};
// MUTCD 3B.01 "should" volumes: urban 4,000, rural 3,000 vehicles a day. A travelled way under ~18 ft carries none.
const URBAN_ADT=4000,RURAL_ADT=3000,NARROW=5.4,NO_PASSING=17.8; // 40 mph
// A road out of town this busy and no faster than 45 mph is a town's edge: nobody passes there.
const BUSY=5000,SLOW=20.2,SLOW_LOCAL=12.3; // m/s: 45 mph, 27 mph

const tagsOf=edge=>edge.facts?.tags ?? {};
const hpmsOf=edge=>edge.facts?.hpms ?? null;
/** Vehicles a day on the piece (both ways on a two-way street), or undefined. */
export const trafficOf=edge=>edge.aadt ?? hpmsOf(edge)?.aadt;
/** The street's function: the inventory's functional system where it has one (1-4 arterials, 5-6 collectors, 7 local), else the map's class. */
export function roleOf(edge) {
  const f=hpmsOf(edge)?.fsys;
  if (f>=1 && f<=4) return 'arterial';
  if (f===5 || f===6) return 'collector';
  if (f===7) return 'local';
  const r=RANK[edge.cls] ?? 1;
  return r>=6?'arterial':r===5?'collector':'local';
}
/** The survey's word on the middle of a two-way street: 'dash', 'double', 'none' or null (silent). OSM divider=* and lane_markings=*. */
export function surveyedCentre(edge) {
  const t=tagsOf(edge),d=String(t.divider ?? '');
  if (edge.facts?.unmarked || d==='no') return 'none';
  if (/dashed|interrupted/.test(d)) return 'dash';
  if (/solid/.test(d)) return 'double';
  return null;
}
/** Out of town for marking: the network's rural reading (thin frontage: a suburban collector past a park reads as thin as a farm road, so
 *  frontage alone cannot tell them apart; an urban-area boundary would). */
export const openRoad=edge=>Boolean(edge.rural);
// Resolve only a silent rural passing rule. Require two distinct yellow
// peaks, with a neutral gap and neutral pavement on either side, along
// almost the entire run. A blurry stripe or an intermittent line abstains.
export function pairedYellow(edge,im) {
  if (edge.oneway || edge.bridge || edge.link || edge.length<45 || edge.length>240 ||
      edge.rank<5 || edge.centre || edge.roundabout || edge.lanes[0]!==1 || edge.lanes[1]!==1 ||
      surveyedCentre(edge) || centreLine(edge,edge.laneWidth*2)!=='dash') return false;
  const t=tagsOf(edge);
  if (t.overtaking || t['overtaking:forward'] || t['overtaking:backward'] || t.lane_markings==='no') return false;
  const rgb=[];
  let hits=0;
  for (let i=0;i<12;i++) {
    const p=pointAt(edge.points,edge.length*(.12+.76*i/11));
    const yellow=r=>{
      r+=edge.axis ?? 0;
      const c=im.color(p.x-p.dz*r,p.z+p.dx*r,rgb);
      return c?Math.min(c[0]-c[2],c[1]-c[2],c[0]-85):NaN;
    };
    const a=yellow(-.16),b=yellow(.16);
    if (a>19 && b>19 && Math.min(a,b)>Math.max(yellow(0),yellow(-.6),yellow(.6))+10) hits++;
    if (i-hits>=2) return false;
  }
  return hits>=10;
}
/** Does a street's broken line rest on nothing but its kind? Then how far a driver sees decides where it is solid (roads/passing.js). */
export function sightDecides(edge) {
  if (edge.oneway || edge.single || edge.centre || edge.link || edge.roundabout || edge.lanes?.[0]!==1 || edge.lanes?.[1]!==1) return false;
  const t=tagsOf(edge);
  return !surveyedCentre(edge) && !t.overtaking && !t['overtaking:forward'] && !t['overtaking:backward'] && !edge.pairedYellow && centreStyle(edge)==='dash';
}
/** Single broken (passing allowed) or double solid: overtaking tags, then lanes, then a rural road at 40 mph or more. */
export function centreStyle(edge,lanesEachWay=1) {
  const t=tagsOf(edge),told=surveyedCentre(edge);
  if (told==='dash' || told==='double') return told;
  if (lanesEachWay>=2) return 'double';
  const ov=[t.overtaking,t['overtaking:forward'],t['overtaking:backward']];
  if (ov.includes('no') || ov.includes('caution')) return 'double';
  if (ov.includes('yes') || t.overtaking==='both') return 'dash';
  if (edge.pairedYellow) return 'double';
  const v=edge.facts?.speed ?? hpmsOf(edge)?.speed;
  if (v<SLOW && trafficOf(edge)>=BUSY) return 'double';
  return openRoad(edge) && !(v<NO_PASSING)?'dash':'double';
}
/**
 * The centre line of a two-way street: null (none), 'dash' or 'double'. travelled: metres of lanes between the edges (MUTCD counts the
 * travelled way). A shared turn lane or a painted median is the survey's and is painted on its own (lines.js).
 */
export function centreLine(edge,travelled,lanesEachWay=1) {
  if (edge.oneway || edge.single) return null;
  const told=surveyedCentre(edge);
  if (told==='none') return null;
  if (told) return told;
  if (tagsOf(edge).lane_markings!=='yes') {
    if (travelled<NARROW) return null;
    const role=roleOf(edge),a=trafficOf(edge),least=openRoad(edge)?RURAL_ADT:URBAN_ADT;
    // Paint the aerial shows is paint (roads/edge.js). A highway of the map's upper classes is marked however few cars it counts.
    // So are its collectors: 38 of 40 in open street photographs, 9 of the 10 the inventory counts few cars on. Not a slow local street.
    const rank=RANK[edge.cls] ?? 1,shown=edge.edging?.line || rank>=6 || rank===5 && !(role==='local' && (edge.facts?.speed ?? hpmsOf(edge)?.speed ?? edge.speed)<SLOW_LOCAL);
    if (role==='local' && !shown && !(a>=least)) return null;
    if (role==='collector' && !shown && a>0 && a<least/2) return null;
  }
  return centreStyle(edge,lanesEachWay);
}
/** Is a link a ramp (an interchange's: a motorway's, or the inventory's ramp facility) rather than a slip lane at a junction? */
export const isRamp=edge=>Boolean(edge.link) && (edge.cls==='motorway' || hpmsOf(edge)?.ft===4);
/** Is a one-way carriageway one of the two of a divided street: its twin found beside it, the inventory's median or two-way facility. */
export function isDivided(edge) {
  if (!edge.oneway || edge.link) return false;
  if (edge.freeway || edge.gap>0 || edge.divided) return true;
  const h=hpmsOf(edge);
  return Boolean(h && (h.median>=2 || h.ft===2));
}
/** A yellow left edge: a divided street's carriageway beside its median (arterials and collectors), a freeway, a ramp. */
export const leftYellow=edge=>Boolean(edge.oneway) && (edge.freeway || isRamp(edge) || !edge.link && isDivided(edge) && (RANK[edge.cls] ?? 1)>=5);
/** A slip lane: a link at a junction (no ramp). */
export const isSlip=edge=>Boolean(edge.link) && !isRamp(edge);

const heading=(edge,end)=>{
  const pts=end==='a'?edge.points:edge.points.toReversed();
  let i=1;
  while (i<pts.length-1 && Math.hypot(pts[i][0]-pts[0][0],pts[i][1]-pts[0][1])<9) i++;
  const l=Math.hypot(pts[i][0]-pts[0][0],pts[i][1]-pts[0][1]) || 1;
  return [(pts[i][0]-pts[0][0])/l,(pts[i][1]-pts[0][1])/l];
};
const minor=e=>e.cls==='service' || e.cls==='unknown' || e.cls==='track';
/**
 * A short one-way piece that crosses between the carriageways of a divided street (a crossover inside the junction, which osm2streets
 * calls an internal junction road): at both its ends one-way carriageways run straight through, across it. Read from its two nodes only.
 */
export function crossesBetween(edge) {
  if (!edge.oneway || edge.link || edge.length>40 || !edge.a?.edges || !edge.b?.edges) return false;
  return ['a','b'].every(end=>{
    const node=edge[end],me=heading(edge,end),list=node.edges.filter(q=>q.edge!==edge && !minor(q.edge) && q.edge.oneway);
    for (let i=0;i<list.length;i++) for (let k=i+1;k<list.length;k++) {
      const u=heading(list[i].edge,list[i].out?'a':'b'),v=heading(list[k].edge,list[k].out?'a':'b');
      if (u[0]*v[0]+u[1]*v[1]<-.85 && Math.abs(me[0]*u[0]+me[1]*u[1])<.6) return true;
    }
    return false;
  });
}
