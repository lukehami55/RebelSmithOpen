// One street, one cross-section: the engine's lane list (from the survey's tags alone) at the widths of American streets. The width is
// decided once for the mapped piece: the survey's carriageway width, else the old kit's one reading of the piece (inventory widths, the
// photograph of its middle stretch, walls and medians); it only adds or takes room at the kerbs and in the lanes' widths: no lane comes
// or goes with what a picture shows.
const RANK={motorway:9,trunk:8,primary:7,secondary:6,tertiary:5,unclassified:4,residential:4,living_street:3,unknown:2,service:1};
const PARK={parallel:2.4,diagonal:4.8,perpendicular:5.2};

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
  list.splice(at,0,{kind:parks && width>=2.1?'parking':'shoulder',dir:side,width,stand:'parallel'});
}

/**
 * road: a map piece (facts, cls, oneway...); base: the old kit's section of it (density, curbed, rural, freeway, measuredHalf, survey, room);
 * lanes: the engine's lane list. Returns the edge's section with `laneSpec` [{kind,dir,from,to}] (metres right of the line), or null.
 */
export function plannedSection(road,base,lanes) {
  // Between two walls both directions share the middle (the old kit's single lane): that stands.
  if (base.single) return null;
  // Alleys and narrow lot roads: one shared lane down the middle, as the old kit has them (two would run along the walls).
  if (road.service==='alley' || road.cls==='service' && !road.oneway && base.half<3.2) return null;
  const list=laneList(lanes,road.oneway===-1).map(l=>({...l}));
  if (!list.some(l=>l.kind==='lane')) return null;
  const freeway=base.freeway,rank=RANK[road.cls] ?? 1,W=laneWidthOf(road,freeway),h=road.facts?.hpms,tags=road.facts?.tags ?? {};
  const told=Boolean(road.facts?.lanes || road.facts?.fwd || road.facts?.back || road.facts?.turns);
  for (const l of list) {
    if (l.kind==='lane') l.width=W;
    else if (l.kind==='centre') l.width=Math.min(4.2,Math.max(3,W+.25));
    else if (l.kind==='bus') l.width=Math.max(3.3,W);
    else if (l.kind==='bike') l.width=Math.max(1.5,Math.min(2.4,l.width));
    else if (l.kind==='parking') {l.width=PARK[l.stand];l.fixed=true;}
    else if (l.kind==='buffer') l.width=Math.max(.3,Math.min(1.6,l.width));
  }
  // Kerbs from the survey: the inventory's shoulder type (2-6 paved, gravel or earth shoulders: no kerb; 7 barrier kerb) or OSM shoulder tags.
  // A rural road the survey is silent on keeps the old kit's reading; one with shoulders gets no kerb.
  const st=h?.shoulderType,shouldered=base.survey?.shoulders?.some(v=>v && v!=='no');
  const curbed=st>=2 && st<=6 || shouldered?false:st===7?!freeway:base.curbed;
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
  const parks=side=>{const v=base.survey?.parking?.[side>0?1:0];return v==='no'?false:v?true:curbed && rank<7 && !freeway;};
  // The width the street is: surveyed, else the old kit's one reading of the whole mapped piece (its middle stretch, which every tile
  // holds: the photograph's kerb to kerb, the inventory's widths, kept off walls and medians). Lanes never change with it: room is added
  // at the kerbs, or taken from shoulders, then parking and bike lanes, then the lanes themselves (to 2.75 m).
  const surveyed=road.facts?.width ?? road.width;
  const want=surveyed>=total*.7 && surveyed<=total*1.8?surveyed:base.half>0?base.half*2:null;
  if (want!=null && want>total+.05) {
    const extra=Math.min(want-total,8),two=!road.oneway || curbed;
    if (two) {room(list,-1,extra/2,parks(-1));room(list,1,extra/2,parks(1));}
    else room(list,1,extra,parks(1));
  } else if (want!=null && want<total-.05) {
    let short=total-want;
    const give=(kind,least)=>{for (const l of list) if (l.kind===kind && short>0) {const t=Math.min(short,Math.max(0,l.width-least));l.width-=t;short-=t;}};
    give('shoulder',.3);give('buffer',.3);give('parking',2.1);give('bike',1.2);
    const driving=list.filter(l=>l.kind==='lane' || l.kind==='centre');
    if (short>0 && driving.length) {const each=Math.min(short/driving.length,Math.max(0,driving[0].width-2.75));for (const l of driving) l.width-=each;}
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
    for (const l of list) if (l.kind!=='lane' && l.kind!=='centre' && short>0) {const t=Math.min(short,Math.max(0,l.width-(l.kind==='bike'?1.2:0)));l.width-=t;short-=t;}
    const driving=list.filter(l=>l.kind==='lane' || l.kind==='centre');
    if (short>0) {const each=Math.min(short/driving.length,Math.max(0,driving[0].width-2.75));for (const l of driving) l.width-=each;}
  }
  // Where walls or a median leave less room than the surveyed lanes need even at 2.75 m, the old kit's count that fits stands.
  if (want!=null && !(surveyed>0) && !list.some(l=>l.mapped) && sum(list)>want+.4) return null;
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

/** Kerbside parking of a planned street (streets/kerbs.js): the survey's parking lanes always; parking room the width left only where walls
 *  line the block (`walled`). {right,left:'along'|'slant'|null,lanes,centre} or null. */
export function specKerb(edge,walled) {
  const s=edge.laneSpec,side=l=>l?.kind==='parking' && (l.mapped || walled)?(/diag|perp/.test(l.stand ?? '')?'slant':'along'):null;
  const right=side(s.at(-1)),left=side(s[0]);
  return right || left?{right,left,lanes:edge.lanes.slice(),centre:edge.centre ?? 0}:null;
}

/** A walled block with cars at its kerbs (streets/kerbs.js): parking lanes are added to a planned street, the width grown for them
 *  (up to `limit`, the half the walls and walks leave), never the lanes squeezed. Sides the survey says 'no' stay clear. Returns true if changed. */
export function addParking(edge,limit) {
  const s=edge.laneSpec,no=side=>edge.survey?.parking?.[side>0?1:0]==='no',outer=side=>(side>0?s.at(-1):s[0])?.kind;
  // One kerb, one use: none where it already parks, nor beside a bike or bus lane at the kerb.
  let sides=[1,-1].filter(k=>!no(k) && !/parking|bike|bus/.test(outer(k) ?? ''));
  if (!sides.length) return false;
  const W=2.4,grow=list=>edge.half+list.length*W/2;
  if (grow(sides)>limit) sides=sides.filter(k=>k>0 || grow([k])<=limit).slice(0,1);
  if (!sides.length) return false;
  const parts=s.map(l=>({...l}));
  if (grow(sides)>limit) {
    // No room to grow: an inventory count (through lanes at the peak, PEAK_PARKING) gives its kerb lane to parking, as the old kit did;
    // a surveyed count stands and the block has no bays.
    const k=sides[0],at=k>0?parts.length-1:0,l=parts[at]?.kind==='shoulder'?parts[at-k]:parts[at];
    if (edge.counted!=='hpms' || !l || l.kind!=='lane' || edge.lanes[0]+edge.lanes[1]<3 || parts.filter(q=>q.kind==='lane' && q.dir===l.dir).length<2) return false;
    Object.assign(l,{kind:'parking',stand:'parallel',mapped:true});
    edge.lanes=[parts.filter(q=>q.kind==='lane' && q.dir>0).length,parts.filter(q=>q.kind==='lane' && q.dir<0).length];
    parts.half=edge.half;edge.laneSpec=parts;
    return true;
  }
  for (const k of sides) {
    const outer=k>0?parts.at(-1):parts[0];
    // A shoulder at the kerb becomes the parking lane's own width.
    if (outer?.kind==='shoulder') {outer.kind='parking';outer.stand='parallel';outer.mapped=true;const need=W-(outer.to-outer.from);if (k>0) outer.to+=need;else outer.from-=need;}
    else if (k>0) parts.push({kind:'parking',dir:1,from:outer.to,to:outer.to+W,stand:'parallel',mapped:true});
    else parts.unshift({kind:'parking',dir:-1,from:outer.from-W,to:outer.from,stand:'parallel',mapped:true});
  }
  const total=parts.at(-1).to-parts[0].from,shift=-(parts[0].from+total/2);
  for (const l of parts) {l.from+=shift;l.to+=shift;}
  parts.half=total/2;
  edge.laneSpec=parts;edge.half=parts.half;
  return true;
}
