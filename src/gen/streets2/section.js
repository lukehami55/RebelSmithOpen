// One street, one cross-section: the engine's lane list (from the survey's tags alone) at the widths of American streets. The width is
// decided once for the mapped piece: the survey's carriageway width, else the old kit's one reading of the piece (inventory widths, the
// photograph of its middle stretch, walls and medians); it only adds or takes room at the kerbs and in the lanes' widths: no lane comes
// or goes with what a picture shows.
import {centreLine,isDivided} from '../roads/marking-rules.js';
import {isLoose} from '../roads/surface.js';
import {packed} from '../ground/parking-demand.js';

const RANK={motorway:9,trunk:8,primary:7,secondary:6,tertiary:5,unclassified:4,residential:4,living_street:3,unknown:2,service:1};
// Kerb-out depth of a bay: parallel 2.4 m (2.1 at the least); angled stalls 5.0-5.8 m at 45-60 degrees, perpendicular 5.5 m (US practice).
const PARK={parallel:2.4,diagonal:5.2,perpendicular:5.5},LEAST={parallel:2.1,diagonal:5.0,perpendicular:5.3};
const angled=l=>l.kind==='parking' && (l.stand==='diagonal' || l.stand==='perpendicular');

/** Lane width of a street: the inventory's measure, else by kind. */
export function laneWidthOf(road,freeway) {
  const w=road.facts?.hpms?.laneWidth;
  if (w>=2.7 && w<=4.1) return w;
  if (freeway) return 3.65;
  if (road.link) return 3.6;
  const r=RANK[road.cls] ?? 1;
  return r>=6?3.35:r===5?3.3:road.cls==='living_street'?2.9:road.service==='alley'?2.7:road.cls==='service' || road.cls==='unknown'?3:road.oneway?3.4:3.1;
}

const parkingOf=lt=>{const p=lt?.Parking;return /Diag/.test(p ?? '')?'diagonal':/Perp/.test(p ?? '')?'perpendicular':'parallel';};
/** Engine lanes (left to right along the mapped line) -> ours, along the edge (reversed for a way drawn against its traffic). */
export function laneList(lanes,flip) {
  const out=[];
  for (const l of lanes) {
    if (l.kind==='walk' || l.kind==='curb') continue;
    out.push({kind:l.kind==='rail'?'buffer':l.kind,dir:flip?-l.dir:l.dir,width:l.width,...(l.kind==='parking'?{stand:parkingOf(l.lt),mapped:true}:{})});
  }
  return flip?out.reverse():out;
}

const sum=list=>list.reduce((n,l)=>n+l.width,0);
/** Room put at the kerbs, one side: parking where cars may stand, else a shoulder. */
function room(list,side,width,parks) {
  if (width<.05) return;
  const at=side>0?list.length:0,outer=list[side>0?list.length-1:0];
  if (outer && (outer.kind==='shoulder' || outer.kind==='parking' && !outer.fixed)) {outer.width+=width;return;}
  // Beyond a surveyed parking lane: the bays a little wider, then plain pavement to the kerb (never a second row of cars).
  if (outer?.kind==='parking') {const g=Math.min(width,.6);outer.width+=g;width-=g;if (width<.05) return;parks=false;}
  list.splice(at,0,{kind:parks && width>=2.1?'parking':'shoulder',dir:side,width,stand:'parallel'});
}

/**
 * road: a map piece (facts, cls, oneway...); base: the old kit's section of it (density, curbed, rural, freeway, measuredHalf, survey, room);
 * lanes: the engine's lane list. Returns the edge's section with `laneSpec` [{kind,dir,from,to}] (metres right of the line), or null.
 */
export function plannedSection(road,base,lanes) {
  // Between two walls both directions share the middle (the old kit's single lane): that stands.
  if (base.single) return null;
  // Service roads (alleys, lot and garage roads) are the old kit's: it keeps their lanes off the walls and decks they squeeze between.
  if (road.cls==='service') return null;
  const list=laneList(lanes,road.oneway===-1).map(l=>({...l}));
  if (!list.some(l=>l.kind==='lane')) return null;
  // A centre turn lane the old kit's reading found (roads/centre-lane.js: the inventory, or a pavement a lane wider than the count).
  if (base.addCentre && !road.oneway && !list.some(l=>l.kind==='centre')) {
    const k=list.findIndex((l,i)=>l.kind==='lane' && list[i+1]?.kind==='lane' && l.dir!==list[i+1].dir);
    if (k>=0) list.splice(k+1,0,{kind:'centre',dir:0,width:3.5});
  }
  const freeway=base.freeway,rank=RANK[road.cls] ?? 1,W=laneWidthOf(road,freeway),h=road.facts?.hpms,tags=road.facts?.tags ?? {};
  const told=Boolean(road.facts?.lanes || road.facts?.fwd || road.facts?.back || road.facts?.turns);
  // An inventory count (no survey of lanes) on a curbed town street carrying fewer cars than its lanes hold: the kerb lanes park, as
  // American streets with that much room and that little traffic do (peak hour a tenth of the day, 55% one way, 800 an hour a lane).
  // Only where the inventory or the survey says cars park at its kerbs (HPMS PARKING, OSM parking:*): with no word of parking a counted
  // lane is a lane.
  const parkTold=h?.parking===1 || h?.parking===2 || base.survey?.parking?.some(v=>v && v!=='no');
  if (!told && parkTold && h?.lanes && h.aadt>0 && !road.oneway && !freeway && !road.link && rank<=6 && base.curbed && !base.rural) {
    const need=Math.max(1,Math.ceil(h.aadt*.1*.55/800));
    for (const [dir,side] of [[1,1],[-1,0]]) {
      if (base.survey?.parking?.[side]==='no') continue;
      const mine=list.filter(l=>l.kind==='lane' && l.dir===dir);
      if (mine.length-1<need) continue;
      Object.assign(dir>0?mine.at(-1):mine[0],{kind:'parking',stand:'parallel'});
    }
  }
  let row=0;
  // Two lanes nobody surveyed on a one-way street where homes stand shoulder to shoulder are the lane and a row of parked cars.
  if (!told && road.oneway && road.cls==='residential' && base.curbed && !base.gap && packed(base.density)>.5 && list.filter(l=>l.kind==='lane').length===2
    && !((road.facts?.width ?? road.width ?? 0)>=10.4)) {
    const right=base.survey?.parking?.[1]!=='no',l=right?list.findLast(l=>l.kind==='lane'):list.find(l=>l.kind==='lane');
    if ((right || base.survey?.parking?.[0]!=='no') && l===(right?list.at(-1):list[0])) {Object.assign(l,{kind:'parking',stand:'parallel'});row=right?1:-1;}
  }
  for (const l of list) {
    if (l.kind==='lane') l.width=W;
    else if (l.kind==='centre') l.width=Math.min(4.2,Math.max(3,W+.25));
    else if (l.kind==='bus') l.width=Math.max(3.3,W);
    else if (l.kind==='bike') l.width=Math.max(1.5,Math.min(2.4,l.width));
    else if (l.kind==='parking') {l.width=PARK[l.stand];l.fixed=true;}
    else if (l.kind==='buffer') l.width=Math.max(.3,Math.min(1.6,l.width));
  }
  // Kerbs from the survey: the inventory's shoulder type (2-6 paved, gravel or earth shoulders: no kerb; 7 barrier kerb) or OSM shoulder tags.
  // A rural road the survey is silent on keeps the old kit's reading; one with shoulders gets no kerb. Where the edge itself was read
  // (roads/edge.js) the inventory's shoulder type does not overrule it: half the town streets it gives paved shoulders have a kerb behind them.
  const st=h?.shoulderType,shouldered=base.survey?.shoulders?.some(v=>v && v!=='no');
  // A street the inventory counts parking on (HPMS PARKING 1 one side, 2 both) parks at kerbs, whatever its shoulder type says: a town's main street.
  const parked=h?.parking===1 || h?.parking===2;
  const curbed=isLoose(road) || !base.edging && st>=2 && st<=6 && !parked || shouldered?false:st===7?!freeway:base.curbed || parked && !freeway;
  // Shoulders: a freeway carriageway's from the inventory (right, left), a rural highway's both sides.
  const shoulders=list.some(l=>l.kind==='shoulder');
  if (!shoulders && freeway && road.oneway) {
    list.push({kind:'shoulder',dir:1,width:Math.max(1,Math.min(4,h?.shoulderR ?? 3))});
    list.unshift({kind:'shoulder',dir:-1,width:Math.max(.6,Math.min(3.6,h?.shoulderL ?? 1.2))});
  } else if (!shoulders && (freeway || !curbed && (base.rural || st>=2 && st<=6) && rank>=4 && !road.link)) {
    const s=Math.max(.6,Math.min(3,h?.shoulderR ?? (freeway?2.4:1.2)));
    list.push({kind:'shoulder',dir:1,width:s});list.unshift({kind:'shoulder',dir:-1,width:road.oneway?Math.min(s,1.2):s});
  } else if (!shoulders && road.link) list.push({kind:'shoulder',dir:1,width:base.rural?1.8:1.2});
  // A median the inventory knows on a street mapped as one line.
  const middle=!road.oneway && base.median && !list.some(l=>l.kind==='centre')?base.median:null;
  if (middle) {
    const k=list.findIndex((l,i)=>l.kind==='lane' && list[i+1]?.kind==='lane' && l.dir!==list[i+1].dir);
    if (k>=0) list.splice(k+1,0,{kind:'median',dir:0,width:middle.width});
  }
  let total=sum(list);
  // Cars stand at a kerb the survey allows, never outside a bike or bus lane at that kerb.
  const kerbLane=side=>{const l=(side>0?list.toReversed():list).find(q=>q.kind!=='shoulder');return l?.kind;};
  const parks=side=>{const v=base.survey?.parking?.[side>0?1:0];return v==='no' || /bike|bus/.test(kerbLane(side) ?? '')?false:v?true:curbed && rank<7 && !freeway;};
  // The width the street is: surveyed, else the old kit's one reading of the whole mapped piece (its middle stretch, which every tile
  // holds: the photograph's kerb to kerb, the inventory's widths, kept off walls and medians). Lanes never change with it: room is added
  // at the kerbs, or taken from shoulders, then parking and bike lanes, then the lanes themselves (to 2.75 m).
  const surveyed=road.facts?.width ?? road.width;
  let want=surveyed>=total*.7 && surveyed<=total*1.8?surveyed:base.half>0?base.half*2:null;
  // Angled bays need their depth: the street grows to hold them as far as the walls allow; where the width was surveyed, or the walls stop
  // it, and the bays and lanes of 3 m do not fit, the bays turn parallel. A photograph's kerb-to-kerb reading is no limit here: parked cars
  // hide the pavement's edges, so it reads narrow on exactly these streets.
  if (list.some(angled)) {
    const sure=surveyed>0,cap=Math.min(sure?want ?? Infinity:Infinity,Number.isFinite(base.room)?(base.room-2.4)*2:Infinity);
    const least=list.reduce((n,l)=>n+(l.kind==='lane'?3:l.kind==='centre'?3:angled(l)?LEAST[l.stand]:l.kind==='parking'?LEAST.parallel:l.kind==='bike'?1.2:l.kind==='shoulder' || l.kind==='buffer'?.3:l.width),0);
    if (least>cap+.05) for (const l of list) {if (angled(l)) Object.assign(l,{stand:'parallel',width:PARK.parallel});}
    else if (!sure) want=Math.max(want ?? 0,Math.min(total,cap));
    total=sum(list);
  }
  // Nor on a street packed with homes, whose cars stand at both kerbs all day: it is wide enough for them, as far as walls and walks allow.
  if (want!=null && !(surveyed>0) && !road.oneway && road.cls==='residential' && curbed && packed(base.density)>.5 && parks(1) && parks(-1))
    want=Math.max(want,Math.min(total+4.4,Number.isFinite(base.room)?(base.room-2.4)*2:Infinity));
  if (want!=null && want>total+.05) {
    // What the lanes leave of a width read off the photograph is bounded: up to two rows of parked cars on a local street or where the
    // survey says cars stand, else a little shoulder (the photograph also sees islands, turn bays and slip lanes). A carriageway beside a
    // median keeps its left edge at the median: its room goes to the right. Outside bike lanes there is a row of cars at the most.
    const told=base.survey?.parking?.some(v=>v && v!=='no') || h?.parking===1 || h?.parking===2,cap=surveyed>0?8:base.wideRead && !list.some(l=>l.kind==='bike')?6.8:base.wideRead || rank<=4 || told?4.4:base.kerbRead?3.2:1.2;
    const extra=Math.min(want-total,cap),two=!road.oneway || curbed && !isDivided({...road,...base,oneway:road.oneway});
    // Room for one row of cars but not two: it parks on one side (the one the survey names, else the right), the other kerb is tight.
    // A street with a centre line keeps it on its middle: room for one row it shares out evenly unless the survey names the side.
    const named=base.survey?.parking?.some(v=>v && v!=='no'),lanesW=list.filter(l=>l.kind==='lane').reduce((n,l)=>n+l.width,0);
    const marked=!road.oneway && !named && centreLine({...road,...base,oneway:false},lanesW,Math.max(1,list.filter(l=>l.kind==='lane' && l.dir>0).length));
    const one=row && parks(-row)?-row:two && !marked && extra>=2.2 && extra<4.4 && parks(1)+parks(-1)>=1?(!parks(1) || base.survey?.parking?.[0] && base.survey.parking[0]!=='no' && !base.survey.parking[1]?-1:1):0;
    // A two-way street's room goes first to the side with less, so its centre line stays near the middle of the street.
    const sideSum=k=>list.filter(l=>(k>0?l.dir>0:l.dir<0) && l.kind!=='shoulder').reduce((n,l)=>n+l.width,0),lean=road.oneway?0:sideSum(1)-sideSum(-1);
    const toLeft=Math.max(0,Math.min(extra,(extra+lean)/2));
    if (one) {room(list,one,extra-.3,true);room(list,-one,.3,false);}
    else if (two) {room(list,-1,toLeft,parks(-1));room(list,1,extra-toLeft,parks(1));}
    else room(list,1,extra,parks(1));
  } else if (want!=null && want<total-.05) {
    let short=total-want;
    // Each kind gives way evenly on both sides (a road keeps its lanes in the middle of its shoulders).
    const give=(kind,least)=>{
      const all=list.filter(l=>l.kind===kind);
      for (let k=0;k<4 && short>1e-6;k++) {const left=all.filter(l=>l.width>least+1e-6);if (!left.length) break;const each=short/left.length;for (const l of left) {const t=Math.min(each,l.width-least);l.width-=t;short-=t;}}
    };
    give('shoulder',.3);give('buffer',.3);give('bike',1.2);
    for (const l of list) if (l.kind==='parking' && short>0) {const t=Math.min(short,Math.max(0,l.width-LEAST[l.stand ?? 'parallel']));l.width-=t;short-=t;}
    // Lanes keep their width from piece to piece unless the street's width was seen or surveyed: a guess from a lane count is no reason to narrow them.
    const driving=list.filter(l=>l.kind==='lane' || l.kind==='centre');
    if (short>0 && driving.length && (base.measured || surveyed>0)) {const each=Math.min(short/driving.length,Math.max(0,driving[0].width-2.75));for (const l of driving) l.width-=each;}
  }
  // A carriageway of a divided street keeps off the middle of its median: its shoulders give way.
  total=sum(list);
  if (road.oneway && base.gap>0 && total/2>base.gap/2-.4) {
    let short=total-(base.gap-.8);
    for (const l of list) if (l.kind==='shoulder' && short>0) {const t=Math.min(short/2,l.width-.3);if (t>0) {l.width-=t;short-=t;}}
  }
  // Between walls a street is what fits (2.75 m a lane at the least).
  total=sum(list);
  if (base.room<total/2) {
    let short=total-base.room*2;
    for (const l of list) if (l.kind!=='lane' && l.kind!=='centre' && short>0) {const t=Math.min(short,Math.max(0,l.width-(l.kind==='bike'?1.2:angled(l)?LEAST[l.stand]:0)));l.width-=t;short-=t;}
    const driving=list.filter(l=>l.kind==='lane' || l.kind==='centre');
    if (short>0) {const each=Math.min(short/driving.length,Math.max(0,driving[0].width-2.75));for (const l of driving) l.width-=each;}
  }
  // Where the survey or the inventory says cars stand at a kerb, a shoulder there wide enough for them is their parking lane.
  for (const side of [1,-1]) {
    const v=base.survey?.parking?.[side>0?1:0],o=list[side>0?list.length-1:0];
    if (v && v!=='no' && curbed && !freeway && o?.kind==='shoulder' && o.width>=2.1) Object.assign(o,{kind:'parking',stand:PARK[v]?v:'parallel'});
    // Parking the survey or the inventory names is the kerb's (stalls made on any block, not only walled ones).
    if (v && v!=='no' && o?.kind==='parking') o.mapped=true;
  }
  // Where walls or a median leave less room than the surveyed lanes need even at 2.75 m, the old kit's count that fits stands.
  if (want!=null && base.measured && !(surveyed>0) && !list.some(l=>l.mapped) && sum(list)>want+.4) return null;
  const kept=list.filter(l=>l.width>.05);
  total=sum(kept);
  let at=-total/2;
  const laneSpec=kept.map(l=>{const q={kind:l.kind,dir:l.dir,from:at,to:at+l.width,...(l.stand && l.kind==='parking'?{stand:l.stand,...(l.mapped?{mapped:true}:{})}:{})};at+=l.width;return q;});
  const lanesF=laneSpec.filter(l=>l.kind==='lane' && l.dir>0).length,lanesB=laneSpec.filter(l=>l.kind==='lane' && l.dir<0).length;
  const centre=laneSpec.find(l=>l.kind==='centre'),counted=told?'osm':h?.lanes?'hpms':'class';
  const half=total/2;
  laneSpec.half=half;
  return {...base,curbed,half,lanes:[lanesF,lanesB],centre:centre?centre.to-centre.from:0,laneWidth:W,laneSpec,planned:true,
    sure:told?1:h?.lanes?.8:.5,counted,median:middle ?? undefined,single:undefined};
}

/** Left to right offsets of an edge's lanes (as offsets.js): forward lanes' middles right of the line, backward lanes' middles left of it. */
export function specOffsets(spec) {
  const mid=l=>(l.from+l.to)/2,lanes=spec.filter(l=>l.kind==='lane'),f=lanes.filter(l=>l.dir>0),b=lanes.filter(l=>l.dir<0);
  const width=lanes.reduce((n,l)=>n+l.to-l.from,0)/(lanes.length || 1);
  return {width,forward:f.map(mid).sort((p,q)=>p-q),backward:b.map(l=>-mid(l)).sort((p,q)=>p-q)};
}

/** Does an edge still stand as planned (nothing changed its width or lanes since)? */
export const asPlanned=edge=>{
  const s=edge.laneSpec;
  return Boolean(s) && Math.abs(s.half-edge.half)<1e-6 && s.filter(l=>l.kind==='lane' && l.dir>0).length===edge.lanes[0] && s.filter(l=>l.kind==='lane' && l.dir<0).length===edge.lanes[1];
};
