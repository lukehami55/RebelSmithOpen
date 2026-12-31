// Overhead distribution: which streets carry poles and wire. Pure.
// Lines run along one side of streets and roads in rural places, small towns and older suburbs, and down the alley where
// a block has one; dense cores have them in vaults under the street, and most subdivisions built after about 1970 bury them.
import {isMinor} from '../roads/network.js';
import {pointAt,project,samples} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {insideRing} from '../../world/clearance.js';
import {groundsOf} from '../ground/tended.js';

/** Tallest a mapped building stands, its parts included; unknown is unknown (null). */
export const tallOf=q=>{
  const of=r=>Math.max(r.height || 0,(r.levels || 0)*3.3);
  const t=Math.max(of(q),...(q.parts ?? []).map(of));
  return t>0?t:null;
};
/** Where a side street's line mostly runs along the back of the lots: the Midwest since the seventies, the plains and California. The Northeast, the South
 *  and the Northwest set it along the street in front. */
const BEHIND=new Set(['midwest','plains','california']);

/** 0..1: how likely a street like this one carries an overhead line on its own verge. Fitted by eye to street photos of random places all
 *  over the country (r2-poles, December 2026): whether there is a line depends first on the kind of road, then on when the homes were built.
 *  e: {freeway,bridge,link,cls,rank,service,rural,oneway,divided,aadt,density (buildings near it per 100 m)}; year: median year the homes
 *  about it were built, or null; tall: mapped buildings over 20 m within 40 m of it; farm: fields beside it; alley: an alley runs behind it
 *  (the line is there); cover: share of the frontage (5-20 m back, both sides) under a roof; campus: share of what lies
 *  beside it that is a college's own ground. */
export function overheadShare(e,o) {
  const share=streetShare(e,o),{campus=0}=o;
  // A college buries its own: 3 of 46 streets with it on both sides had a line, 3 of 13 along its edge (ten campuses).
  return campus>.7?Math.min(share,.07):campus>.4?Math.min(share,.25):share;
}
function streetShare(e,{biome,year=null,tall=0,alley=false,cover=0,farm=false}) {
  if (e.freeway || e.bridge || e.link || e.cls==='track' || e.service==='driveway' || e.service==='parking_aisle') return 0;
  const lane=e.service==='alley',main=(e.rank ?? 0)>=5,density=e.density ?? 1,aadt=e.aadt ?? e.facts?.hpms?.aadt ?? 0;
  if (isMinor(e) && !lane) return 0;
  // A core: towers or a solid street wall. Distribution is in vaults under the walks.
  if (tall>=3 || cover>.64) return 0;
  if (lane) return year===null || year<1960?.9:year<1970?.6:.1;
  // The block's line is in its alley, not on the street.
  if (alley) return .1;
  if (main) {
    // A bypass or the open stretch of a divided highway has nobody to serve and nothing on its right of way.
    if (density<.3 && (e.oneway || e.divided || e.rank>=7 && aadt>=9000)) return .15;
    if (e.rank>=8 && (e.oneway || e.divided) && density<1) return .35;
    // Whatever age the homes behind it, a main road keeps the line that came with it, but not in the middle of a town: of 59 such streets with
    // a third of the frontage or 30 buildings in 100 m, 4 had one.
    return cover>.3 || density>30 || tall>=2?.07:biome==='plains'?.6:.9;
  }
  // Rural electrification ran poles down every road with homes on it; a lane that leads past none may have none.
  const street=/^(residential|living_street)$/.test(e.cls);
  if (e.rural || farm && !street && density<1.5) return density>=.12 || farm?.85:.55;
  // The Midwest's older streets have theirs in front like everyone's: of 1,142 side streets from before 1974 in 27 towns whose pole lists are
  // open 779 had one, where this rule said .32 to .42; 20 of the towns were nearer without it, 6 farther.
  if (BEHIND.has(biome) && !(biome==='midwest' && year!==null && year<1974)) return year>=1980?.05:density<4?.6:year===null || year<1950?.42:.32;
  if (year===null) return .5;
  if (year<1974) return year<1950?.9:year<1960?.82:.72;
  // Homes of the years that buried their wires: a loosely built or counted street is likely the older road between them, and has kept its own.
  return density<10 || aadt?.62:.2;
}

/** -> edge => what the street runs past: towers, the homes' age, an alley behind, the share of its frontage under a roof, fields. */
export function streetSettings(tile) {
  const {vectors,network,region}=tile,roofs=vectors.nearBuildings ?? vectors.buildings ?? [];
  const towers=roofs.filter(q=>(tallOf(q) ?? 0)>20),alleys=network.edges.filter(q=>q.service==='alley');
  const ground=groundsOf(vectors);
  const nearLine=(points,x,z,r)=>project(points,x,z).distance<r;
  const fields=[...(vectors.farmland ?? []),...(tile.ruralFarmland ?? []),...(tile.cropBoundaries ?? [])];
  return edge=>{
    const mid=pointAt(edge.points,edge.length/2),group=tile.housing?.at?.(mid.x,mid.z) ?? null,year=group?.year ?? null;
    const tall=towers.filter(q=>overlaps(q.box,edge.box,40) && nearLine(edge.points,(q.box[0]+q.box[2])/2,(q.box[1]+q.box[3])/2,40+Math.max(q.box[2]-q.box[0],q.box[3]-q.box[1])/2)).length;
    const alley=edge.service!=='alley' && [.25,.5,.75].some(f=>{
      const p=pointAt(edge.points,edge.length*f);
      return alleys.some(q=>{if (!overlaps(q.box,[p.x-70,p.z-70,p.x+70,p.z+70])) return false;const h=project(q.points,p.x,p.z),l=samples(q.points,4).find(s=>Math.hypot(s.x-h.x,s.z-h.z)<4.5);
        return h.distance>12 && h.distance<70 && l && Math.abs(l.dx*p.dx+l.dz*p.dz)>.85;});
    });
    // How much of the frontage, 5 to 20 m back from the kerb on both sides, is under a roof: a street wall is a core.
    const beside=roofs.filter(q=>overlaps(q.box,edge.box,edge.half+22));
    let n=0,hit=0;
    for (const p of samples(edge.points,8)) for (const side of [1,-1]) for (const o of [5,12,20]) {
      const d=(edge.half+o)*side,x=p.x-p.dz*d,z=p.z+p.dx*d;
      n++;
      if (beside.some(q=>x>q.box[0] && x<q.box[2] && z>q.box[1] && z<q.box[3] && insideRing(q.outer,x,z))) hit++;
    }
    let campus=0;
    for (const f of [.2,.5,.8]) for (const d of [30,-30]) {const p=pointAt(edge.points,edge.length*f);if (ground(p.x-p.dz*d,p.z+p.dx*d)?.kind==='college') campus+=1/6;}
    // Fields beside it (mapped farmland, or the crop survey's whole fields, bare or sown): a country road, its farmsteads strung along it.
    const farm=fields.some(q=>q.box && overlaps(q.box,edge.box,60));
    return {biome:region.biome,state:group?.state ?? null,year,tall,alley,farm,campus,cover:n?hit/n:0};
  };
}
