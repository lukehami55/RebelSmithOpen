// A town lays its kerbs street by street, not block by block: what stands at the edge of one piece of a street is best told by all of
// them together, and by the streets that meet it. roads/edge.js reads each piece by itself; here the readings are settled.
import {lengthOf,pointAt} from '../../core/line.js';

// Two pieces on, and no further than this between their middles: every tile that holds a street knows what lies so near it.
const HOPS=2,NEAR=200,LONG=300,NONE=[-6,16];
const odds=p=>{const q=Math.max(.001,Math.min(.999,p));return Math.log(q/(1-q));};
// Fitted to kerbs in street-level photographs of twenty places and tried on twenty others (see kerbOdds in roads/edge.js): on those
// others 16 kerbs of 114 were missed by single pieces' readings and 7 by the settled ones, with fewer invented too.
const FIT={one:-.43,alone:.15,about:1.62,band:.181};
/** How likely a street is kerbed (0..1): alone: by its own reading; own, meets: by those of its other pieces and of the streets it meets; band: score of its best pale band. */
export function settledOdds({alone,own=alone,meets=alone,band=0}) {
  return 1/(1+Math.exp(-(FIT.one+FIT.alone*odds(alone)+FIT.about*(odds(own)+odds(meets))/2+FIT.band*Math.max(NONE[0],Math.min(NONE[1],band)))));
}
const mean=list=>{
  let sum=0,all=0;
  for (const {kerb,long} of list) {sum+=kerb*long;all+=long;}
  return all?sum/all:undefined;
};
/**
 * settled(road) -> {kerb, alone, own, meets} for any of `roads`. read(road) -> {kerb, band} of one by itself, or null where it says nothing;
 * names(road): the places it touches; may(road): is it a street of the kind that has a say.
 */
export function streetKerbs(roads,{read,names,may}) {
  const at=new Map(),seen=new Map();
  for (const road of roads) if (may(road)) for (const k of names(road)) if (k) {if (!at.has(k)) at.set(k,[]);at.get(k).push(road);}
  const middle=road=>{
    let m=seen.get(road);
    if (!m) {const long=lengthOf(road.points),{x,z}=pointAt(road.points,long/2);seen.set(road,m={x,z,long:Math.min(LONG,long)});}
    return m;
  };
  // Asked for its reading only where it is near enough to count.
  const reading=(road,from)=>{
    const m=middle(road);
    if (Math.hypot(m.x-from.x,m.z-from.z)>NEAR) return null;
    if (m.said===undefined) {const r=read(road);m.said=r && {...r,long:m.long};}
    return m.said;
  };
  return road=>{
    const kin=new Set([road]),meets=new Set();
    let edge=[road];
    for (let hop=0;hop<=HOPS;hop++) {
      const next=[];
      for (const r of edge) for (const k of names(r)) for (const o of (k && at.get(k)) || []) {
        if (kin.has(o)) continue;
        if (o.name===r.name && o.cls===r.cls) {if (hop<HOPS) {kin.add(o);next.push(o);}}
        else meets.add(o);
      }
      edge=next;
    }
    kin.delete(road);
    const mid=middle(road),here=reading(road,mid),of=set=>mean([...set].map(r=>reading(r,mid)).filter(Boolean)),own=of(kin),about=of(meets);
    return {kerb:settledOdds({alone:here.kerb,own,meets:about,band:here.band}),alone:here.kerb,own,meets:about};
  };
}
