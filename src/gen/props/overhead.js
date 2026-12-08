// Overhead distribution: which streets carry poles and wire. Pure.
// Lines run along one side of streets and roads in rural places, small towns and older suburbs, and down the alley where
// a block has one; dense cores have them in vaults under the street, and most subdivisions built after about 1970 bury them.
import {isMinor} from '../roads/network.js';

/** Tallest a mapped building stands, its parts included; unknown is unknown (null). */
export const tallOf=q=>{
  const of=r=>Math.max(r.height || 0,(r.levels || 0)*3.3);
  const t=Math.max(of(q),...(q.parts ?? []).map(of));
  return t>0?t:null;
};
const BIOME={northeast:.75,south:.75,southeast:.75,texas:.75,plains:.75,midwest:.5,california:.35,northwest:.45};

/** 0..1: the share of streets like this one that carry an overhead line on their own verge.
 *  e: {freeway,bridge,link,cls,service,rural,density (buildings near it per 100 m)}; year: median year the homes about it were built, or null;
 *  tall: mapped buildings over 20 m within 40 m of it; farm: fields beside it; alley: an alley runs behind it (the line is there); cover: share of the frontage (5-20 m back, both sides) under a roof. */
export function overheadShare(e,{biome,year=null,tall=0,alley=false,cover=0,farm=false}) {
  if (e.freeway || e.bridge || e.link || e.cls==='track' || e.service==='driveway' || e.service==='parking_aisle') return 0;
  const lane=e.service==='alley';
  if (isMinor(e) && !lane) return 0;
  // A core: towers or a solid street wall. Distribution is in vaults under the walks.
  if (tall>=2 || cover>.55) return 0;
  let p=BIOME[biome] ?? .3;
  // Country roads, farmsteads strung along them, carry their line whatever year the houses were built: burying is a subdivision's.
  // Rural electrification ran poles down every road with homes on it, and outside subdivisions they still stand: a country road
  // (not a residential street) with buildings along it has its line. One through empty country may not.
  const street=/^(residential|living_street)$/.test(e.cls);
  if (e.rural || farm && !street && e.density!=null && e.density<1.5) return !street && e.density>=.3?1:Math.max(p,.6);
  if (year!==null) {
    if (year>=1978) p*=.08;
    else if (year>=1968) p*=.35;
    else if (year<1950) p=Math.min(.9,p+.3);
  }
  if (lane) return year!==null && year>=1968?p:Math.min(.95,p+.35);
  // The block's line is in its alley, not on the street.
  if (alley) return p*.1;
  // Main streets of a busy centre bury theirs more often than side streets.
  if (cover>.4) p*=.45;
  return p;
}
