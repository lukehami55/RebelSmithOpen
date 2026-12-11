// Traffic signals where the map is silent. OpenStreetMap's signals are complete in some counties and missing in others; a junction the map
// says nothing about is judged the way a traffic engineer's volume warrant would (MUTCD 4C.02, eight-hour volumes, in daily terms): enough
// traffic on the major road, and enough on the minor road wanting to enter or cross it. Volumes are the FHWA HPMS AADT matched to each OSM way
// (data/road-facts.js); where the inventory is silent, an ordinary volume for the class. Thresholds were fitted where OSM's signals are
// mapped nearly completely (tools/roads/signal-fit, docs/ROAD-CONTROL.md) and favour precision: a missed signal is a stop sign, a wrong one
// stops a quiet street. Everything here reads only the junction's own arms, so every tile that sees a junction decides it alike.

// Daily volumes of a street of each class where the inventory has none (two-way), from HPMS medians by functional system.
const ORDINARY={motorway:20000,trunk:12000,primary:9000,secondary:4000,tertiary:2000,unclassified:700,residential:500,living_street:200,service:150,unknown:150,track:50};

/**
 * The roads meeting at a junction: arms joined by name, then arms running straight on across it (a street changes name at a junction,
 * a divided road's two carriageways leave side by side). arms: [{name,cls,rank,link,dir:[dx,dz],aadt}] (aadt: the inventory's two-way
 * volume of the way, or null). Returns [{arms,aadt,known,rank,link}], busiest first.
 */
export function roadsAt(arms) {
  const parent=arms.map((_,i)=>i),find=i=>{while (parent[i]!==i) i=parent[i]=parent[parent[i]];return i;},join=(i,j)=>{parent[find(i)]=find(j);};
  const key=a=>a.link?'#link':(a.name ?? '').trim().toLowerCase();
  for (let i=0;i<arms.length;i++) for (let j=i+1;j<arms.length;j++) if (key(arms[i]) && key(arms[i])===key(arms[j])) join(i,j);
  // Same way, side by side: a divided road's carriageways leave the junction within a few degrees of each other.
  const along=(a,b)=>a.dir[0]*b.dir[0]+a.dir[1]*b.dir[1];
  for (let i=0;i<arms.length;i++) for (let j=i+1;j<arms.length;j++) {
    const a=arms[i],b=arms[j];
    if (a.link || b.link || find(i)===find(j) || along(a,b)<.94 || key(a) && key(b) && key(a)!==key(b)) continue;
    join(i,j);
  }
  // Straight on: the most nearly opposite pair of groups that have no straight-on partner yet, while one is left.
  const opposite=g=>arms.some((a,i)=>find(i)===g && arms.some((b,j)=>find(j)===g && along(a,b)<-.8));
  for (;;) {
    let best=null;
    for (let i=0;i<arms.length;i++) for (let j=i+1;j<arms.length;j++) {
      const a=arms[i],b=arms[j],gi=find(i),gj=find(j),d=along(a,b);
      if (a.link || b.link || gi===gj || d>=-.85 || opposite(gi) || opposite(gj)) continue;
      if (!best || d<best.d || d===best.d && i+j<best.i+best.j) best={i,j,d};
    }
    if (!best) break;
    join(best.i,best.j);
  }
  const groups=new Map();
  arms.forEach((a,i)=>{const g=find(i);if (!groups.has(g)) groups.set(g,[]);groups.get(g).push(a);});
  return [...groups.values()].map(list=>{
    const told=list.map(a=>a.aadt).filter(v=>v>0),link=list.every(a=>a.link);
    return {arms:list,known:told.length>0,aadt:told.length?Math.max(...told):Math.max(...list.map(a=>ORDINARY[a.cls] ?? 150))*(link?.5:1),
      rank:Math.max(...list.map(a=>a.rank ?? 0)),link};
  }).sort((a,b)=>b.aadt-a.aadt || b.rank-a.rank);
}

/**
 * What a junction's arms say for a signal: {major, minor, divided, oneSide, enters}. arms as roadsAt, plus oneway, enters and ft (HPMS
 * facility type: 2 a carriageway of a two-way road).
 */
export function junctionTraffic(arms) {
  const roads=roadsAt(arms),[major,minor]=roads;
  // Where a freeway meets something, it merges: no signal stands on a motorway or a road with full control of access (HPMS 1).
  if (!minor || major.arms.some(a=>!a.link && (a.cls==='motorway' || a.access===1))) return null;
  const along=(a,b)=>a.dir[0]*b.dir[0]+a.dir[1]*b.dir[1];
  // A ramp and a mainline merging in the same direction have no crossing
  // movement. A one-way tee can have the same counts, but meets at an angle.
  if (arms.length===3 && arms.every(a=>a.oneway)) {
    const incoming=arms.filter(a=>a.enters),outgoing=arms.filter(a=>!a.enters);
    if ((incoming.length===1 || outgoing.length===1) && incoming.every(a=>outgoing.every(b=>along(a,b)<-.85))) return null;
  }
  // A divided road whose two carriageways meet here leaves it twice on each side; one carriageway alone is a right-in, right-out.
  const divided=major.arms.every(a=>a.oneway) && major.arms.some(a=>a.ft===2);
  const oneSide=divided && !major.arms.some((a,i)=>major.arms.some((b,j)=>j>i && along(a,b)>.9));
  // The minor road on both sides of the major (a crossing) or one (a tee).
  const sides=minor.arms.filter((a,i)=>!minor.arms.slice(0,i).some(b=>along(a,b)>.7)).length;
  return {roads,major,minor,divided,oneSide,crossing:sides>=2,enters:minor.arms.some(a=>a.enters)};
}

// The rule, as fitted (daily two-way volumes). Each case alone is enough:
export const WARRANT={
  // major and minor volume together, as MUTCD warrant 1 conditions A and B read in daily terms
  volume:[[6000,3000]],
  // a counted road (HPMS: a collector or more) crossing a busy arterial, on both sides of it, at any volume
  crossing:15000,
};
/**
 * Why a junction the map is silent on has a signal: 'volume' | 'crossing', or null for none. A motorway merge, a right-in right-out on one
 * carriageway of a divided road, and a minor road nobody enters from never do.
 */
export function signalCase(t,w=WARRANT) {
  if (!t || !t.enters || t.oneSide) return null;
  const maj=t.major.aadt,min=t.minor.aadt;
  if (w.volume.some(([M,m])=>maj>=M && min>=m)) return 'volume';
  if (maj>=w.crossing && t.minor.known && !t.minor.link && t.crossing) return 'crossing';
  return null;
}
