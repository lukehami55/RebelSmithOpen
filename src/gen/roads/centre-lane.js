// A shared centre turn lane the survey's count left out. OSM `lanes` should count a two-way left-turn lane, but mappers often give
// only the through lanes (2+2 on a five-lane arterial). A centre lane is drawn only on evidence: the federal inventory says the middle
// turns (TURN_LANES_L 3) on this piece, or on the same street straight on (the inventory surveys turn lanes on sample sections only, so a
// silent record between two that turn is a gap, not a no), the map counts it there, or the photograph shows it (centre-read.js: no pixel
// does, the street added up along its length does). Extra pavement alone is not evidence: kerb parking, shoulders and bridge decks take
// room too.
import {lengthOf} from '../../core/line.js';
import {medianOf,surveyedLanes} from './lane-count.js';

const RANKED=/^(trunk|primary|secondary|tertiary)$/;
// What a mapper writes when the middle is accounted for, or the count was surveyed lane by lane.
const TOLD=/^(lanes:both_ways|turn:lanes(:both_ways|:forward|:backward)?|centre_turn_lane|center_turn_lane|lanes:(forward|backward))$/;
const SIDE=/^(parking|cycleway|shoulder)/;

/** Which centre-lane question a two-way piece asks: 'hpms' (the inventory says it turns there), 'read' (the inventory is silent: other evidence decides), or null. */
export function centreQuestion(edge,surveyed,middle) {
  if (edge.oneway || edge.link || !RANKED.test(edge.cls) || !surveyed || surveyed.source!=='osm' || surveyed.centre || surveyed.single) return null;
  const [f,b]=surveyed.lanes;
  if (f!==b || f<1 || f>3 || middle || edge.facts?.divider) return null;
  const tags=edge.facts?.tags ?? {},h=edge.facts?.hpms;
  if (Object.keys(tags).some(k=>TOLD.test(k))) return null;
  if (h?.turnL===3 && (h.median ?? 1)<=2 || !h?.turnL && edge.facts?.wayTurn==='centre' && (h?.median ?? 1)<=2) return 'hpms';
  // A known other answer (no turn lanes, or bays only) rules it out; so does a median or kerb parking the inventory knows.
  if (h?.turnL>0 || h?.median>=2 || h?.parking===1 || h?.parking===2) return null;
  // Room a mapper explains another way (parking, bike lanes, shoulders) is not a lane.
  if (Object.keys(tags).some(k=>SIDE.test(k) && tags[k]!=='no')) return null;
  if (h?.shoulderType>=2 && h.shoulderType<=6) return null;
  return 'read';
}

/** What a two-way piece's own facts say of a shared centre lane: true (mapped, or the inventory's TURN_LANES_L 3), false (a known other answer, a median), null (silent). */
export function centreFact(road) {
  const s=surveyedLanes(road),h=road.facts?.hpms,tags=road.facts?.tags ?? {};
  if (!s || road.oneway || road.link) return false;
  if (s.centre) return true;
  if (medianOf(h,road.facts?.divider)) return false;
  if (h?.turnL===3) return true;
  if (h?.turnL>0) return false;
  if (road.facts?.wayTurn==='centre') return true;
  // A mapper who counted lane by lane and left out the middle has said there is none.
  if (Object.keys(tags).some(k=>TOLD.test(k))) return false;
  return null;
}

// How sure the photograph must be (centre-read.js): of 1100 plain streets one in 120 passes, of those with a centre lane two in three.
// A mapper who counted each direction's lanes and none between is seldom wrong, so more is asked there.
const SURE=.8,SURER=.95,LIKELY=.45,HINT=.15,SHORT=100;
/** What the photograph is asked of a piece whose record has no lane in the middle: {lanes (each way), sure}, or null (not asked). */
export function centreAsked(road) {
  if (road.oneway || road.link || road.tunnel || !RANKED.test(road.cls) || road.facts?.unmarked || road.facts?.divider) return null;
  const s=surveyedLanes(road),tags=road.facts?.tags ?? {},h=road.facts?.hpms;
  if (s && (s.centre || s.single || s.lanes[0]!==s.lanes[1]) || medianOf(h,null) || Object.keys(tags).some(k=>/^(turn:lanes|lanes:both_ways)/.test(k))) return null;
  return {lanes:s?.lanes[0] ?? 1,sure:tags['lanes:forward'] || tags['lanes:backward']?SURER:SURE};
}
/**
 * Pieces the photograph shows a centre lane on. odds(road,lanes) -> 0..1 or null. A short piece shows little: up to SHORT metres (every tile
 * that builds it reads both its neighbours too) one that is likely takes the word of a sure neighbour straight on, and one hidden by trees
 * or cars, or a bridge, that of two.
 */
export function centreShown(roads,odds) {
  const asked=new Map(),sure=new Set();
  for (const r of roads) {
    const q=r.points?.length>1 && centreAsked(r);
    if (!q) continue;
    const p=r.bridge?null:odds(r,q.lanes);
    asked.set(r,p);
    if (p>=q.sure) sure.add(r);
  }
  if (!sure.size) return sure;
  const next=straightOn(roads),out=new Set(sure);
  for (const [r,p] of asked) {
    if (sure.has(r) || p!=null && p<HINT || lengthOf(r.read ?? r.points)>SHORT) continue;
    const sides=[0,1].filter(end=>{const n=next(r,end)?.o;return n && (sure.has(n) || centreFact(n)===true);}).length;
    if (sides===2 || sides && p>=LIKELY) out.add(r);
  }
  return out;
}

// How far along its street a piece looks for the inventory's answer, its own length included. A tile holds every map piece within
// 484 m of it (data/roads.js) and reads sections for those within 104 m: so every tile that reads a piece holds the whole walk.
export const NEAR_REACH=380;
const lanesOf=r=>String(surveyedLanes(r)?.lanes ?? '');
const endOf=(r,end)=>{const p=r.points,n=p.length-1,[a,b]=end?[p[n-1],p[n]]:[p[1],p[0]],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;return {key:r.joints?.find(j=>j.i===(end?n:0))?.key,dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l};};

/** (piece, end 0|1) -> the piece of the same street that carries it straight on there: {o, end (it leaves by)} or null. */
function straightOn(roads) {
  const at=new Map();
  for (const r of roads) for (const j of r.joints ?? []) {let l=at.get(j.key);if (!l) at.set(j.key,l=[]);l.push(r);}
  const kin=(r,o)=>o!==r && o.cls===r.cls && !o.link && !o.oneway && (!r.name || !o.name || o.name===r.name) && lanesOf(o)===lanesOf(r);
  // From piece r out of its `end`, the straightest kin piece leaving that joint: [piece, the end it leaves by] or null.
  return (r,end)=>{
    const e=endOf(r,end);
    if (!e.key) return null;
    let best=null;
    for (const o of at.get(e.key) ?? []) {
      if (!kin(r,o) || o.points.length<2) continue;
      for (const oe of [0,1]) {
        const f=endOf(o,oe);
        if (f.key!==e.key) continue;
        // o leaves the joint against its own outward direction at that end.
        const dot=-(f.dx*e.dx+f.dz*e.dz);
        if (dot>.94 && (!best || dot>best.dot+1e-9 || Math.abs(dot-best.dot)<=1e-9 && String(o.id)<String(best.o.id))) best={o,end:1-oe,dot};
      }
    }
    return best;
  };
}

/**
 * Pieces whose own facts are silent on a centre lane but whose street, straight on within NEAR_REACH, is surveyed with one (and with no
 * known other answer between). roads: map pieces with facts and joints. Returns a Set. Pure: the answer follows from the facts alone.
 */
export function centreAlong(roads,reach=NEAR_REACH) {
  const next=straightOn(roads),out=new Set();
  for (const r of roads) {
    if (r.oneway || r.link || !RANKED.test(r.cls) || !r.points || r.points.length<2 || centreFact(r)!==null) continue;
    let used=lengthOf(r.points);
    if (used>reach) continue;
    const start=used;
    for (const end of [0,1]) {
      let at0=r,e=end,seen=new Set([r]);
      used=start;
      for (;;) {
        const n=next(at0,e);
        if (!n || seen.has(n.o)) break;
        const fact=centreFact(n.o);
        if (fact===true) {out.add(r);break;}
        if (fact===false) break;
        used+=lengthOf(n.o.points);
        if (used>reach) break;
        seen.add(n.o);at0=n.o;e=n.end;
      }
      if (out.has(r)) break;
    }
  }
  return out;
}
