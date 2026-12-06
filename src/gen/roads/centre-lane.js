// A shared centre turn lane the survey's count left out. OSM `lanes` should count a two-way left-turn lane, but mappers often give
// only the through lanes (2+2 on a five-lane arterial). The federal inventory says so where it was surveyed (TURN_LANES_L 3); where it
// is silent the pavement must be a lane wider than the count and its gutters, as the old kit's one reading of the piece measured it.
const RANKED=/^(trunk|primary|secondary|tertiary)$/;
// What a mapper writes when the middle is accounted for, or the count was surveyed lane by lane.
const TOLD=/^(lanes:both_ways|turn:lanes(:both_ways|:forward|:backward)?|centre_turn_lane|center_turn_lane|lanes:(forward|backward))$/;
const SIDE=/^(parking|cycleway|shoulder)/;

/** Which centre-lane question a two-way piece asks: 'hpms' (the inventory says it turns there), 'read' (the inventory is silent, the width decides), or null. */
export function centreQuestion(edge,surveyed,middle) {
  if (edge.oneway || edge.link || !RANKED.test(edge.cls) || !surveyed || surveyed.source!=='osm' || surveyed.centre || surveyed.single) return null;
  const [f,b]=surveyed.lanes;
  if (f!==b || f<1 || f>3 || middle || edge.facts?.divider) return null;
  const tags=edge.facts?.tags ?? {},h=edge.facts?.hpms;
  if (Object.keys(tags).some(k=>TOLD.test(k))) return null;
  if (h?.turnL===3 && (h.median ?? 1)<=2) return 'hpms';
  // A known other answer (no turn lanes, or bays only) rules it out; so does a median or kerb parking the inventory knows.
  if (h?.turnL>0 || h?.median>=2 || h?.parking===1 || h?.parking===2) return null;
  // Room a mapper explains another way (parking, bike lanes, shoulders) is not a lane.
  if (Object.keys(tags).some(k=>SIDE.test(k) && tags[k]!=='no')) return null;
  if (h?.shoulderType>=2 && h.shoulderType<=6) return null;
  return 'read';
}

/** Does the read width hold a centre lane beside `n` lanes each way? Lanes of at least 3.5 m, a 3 m centre, gutters. */
export const holdsCentre=(width,n)=>width!=null && width>=n*2*3.5+3+.6+(n===1?1.4:0) && width<=n*2*4.2+4.5+3;
