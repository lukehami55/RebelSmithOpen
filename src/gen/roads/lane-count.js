// How many lanes a mapped piece of street has, and how sure that is. Surveyors' counts first (OpenStreetMap by way: every
// lane between the kerbs, turn lanes included), then the federal inventory (through lanes only), then nothing: the width
// read from the photograph decides, as before. Pure: reads road.facts, see data/road-facts.js.

/** {lanes:[forward,backward], centre (a shared or turning lane in the middle), turns:{forward,backward} (per lane, left to right), sure: 0..1, source} or null. */
export function surveyedLanes(road) {
  const f=road.facts;
  if (!f) return null;
  const flip=road.oneway===-1,t=f.turns ?? {},tf=flip?t.backward:t.forward,tb=flip?t.forward:t.backward;
  const turns=tf || tb?{forward:tf ?? null,backward:tb ?? null}:null;
  if (f.lanes || f.fwd || f.back || tf || tb) {
    if (road.oneway) {
      const n=f.lanes ?? (flip?f.back:f.fwd) ?? tf?.length ?? 1;
      return {lanes:[Math.max(1,Math.min(8,n)),0],centre:false,sure:1,source:'osm',...(turns && tf?.length===n?{turns}:{})};
    }
    let fwd=(flip?f.back:f.fwd) ?? tf?.length,back=(flip?f.fwd:f.back) ?? tb?.length;
    // A lane both ways (lanes:both_ways) is the shared turning lane in the middle, counted in lanes.
    const both=f.both ?? (t.both?1:0),total=f.lanes ?? (fwd ?? 0)+(back ?? 0)+both;
    if (fwd && !back) back=Math.max(1,total-both-fwd);
    if (back && !fwd) fwd=Math.max(1,total-both-back);
    if (!fwd) {
      // An odd count on a two-way street: the one in the middle turns.
      if (total<=1) return {lanes:[1,1],centre:false,sure:.6,source:'osm',single:true};
      fwd=back=Math.max(1,Math.floor((total-both)/2));
    }
    const lanes=[Math.min(5,fwd),Math.min(5,back)];
    return {lanes,centre:both>=1 || total-fwd-back>=1,sure:1,source:'osm',...(turns?{turns:{forward:tf?.length===lanes[0]?tf:null,backward:tb?.length===lanes[1]?tb:null}}:{})};
  }
  const h=f.hpms;
  if (h?.lanes) {
    if (road.link || h.ft===4) return {lanes:[Math.min(3,h.lanes),0],centre:false,sure:.8,source:'hpms'};
    if (road.oneway) return {lanes:[Math.max(1,Math.min(6,h.ft===2?h.dirLanes ?? Math.ceil(h.lanes/2):h.lanes)),0],centre:false,sure:.8,source:'hpms'};
    if (h.ft===1) return null; // the street is two-way, the record is not about it
    const each=Math.max(1,Math.min(4,Math.floor(h.lanes/2)));
    // Continuous left-turn lanes (TURN_LANES_L 3) are the shared lane in the middle, here or on another run of the way with none
    // saying otherwise (data/road-facts.js wayTurnOf); a known other answer rules it out.
    const centre=h.turnL===3 || !h.turnL && f.wayTurn==='centre';
    return {lanes:[each,each],centre,centreKnown:h.turnL>0 || centre,sure:.75,source:'hpms'};
  }
  return null;
}

/** What HPMS says lies in the middle of an undivided street: {kind:'painted'|'raised'|'barrier', width} or null. MEDIAN_TYPE 1 none, 2 painted, 3 curbed, 4-7 barriers. */
export function medianOf(h,divider) {
  // The surveyor's divider (OSM) first: a barrier or a kerb down the middle; painted lines are no median.
  if (/barrier|guard_rail/.test(divider ?? '')) return {kind:'barrier',width:Math.max(.8,Math.min(4,h?.medianWidth ?? .8))};
  if (/kerb|curb|grass|median/.test(divider ?? '')) return {kind:'raised',width:Math.max(1.2,Math.min(12,h?.medianWidth ?? 1.8))};
  if (divider) return null;
  if (!h?.median || h.median<2) return null;
  const width=h.medianWidth ?? (h.median===2?1.2:h.median===3?2.4:.8);
  return {kind:h.median===2?'painted':h.median===3?'raised':'barrier',width:Math.max(.6,Math.min(12,width))};
}

// Shoulders a cross-section keeps beside its lanes, right and left, by kind of street.
export function shoulders({freeway,link,rural,curbed,oneway,rank}) {
  if (freeway) return oneway?[3,1.2]:[2.4,2.4];
  if (link) return [rural?1.8:1.2,.9];
  if (curbed) return [.45,oneway?.45:0];
  return rank>=5?[1.5,oneway?.6:0]:[.6,oneway?.3:0];
}
