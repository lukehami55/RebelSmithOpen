// A town lays its kerbs street by street, not block by block: what stands at the edge of one piece of a street is best told by all of
// them together, and by the streets that meet it. roads/edge.js reads each piece by itself; here the readings are settled.
import {lengthOf,pointAt} from '../../core/line.js';

// Two pieces on, and no further than this between their middles: every tile that holds a street knows what lies so near it.
const HOPS=2,NEAR=200,LONG=300,NONE=[-6,16];
const odds=p=>{const q=Math.max(.001,Math.min(.999,p));return Math.log(q/(1-q));};
const held=(v,[a,b])=>Math.max(a,Math.min(b,v));
// Fitted to 199 streets in street-level photographs of 51 places. Each place judged by the fit to the other fifty: 19 streets wrong (8 kerbs
// invented, 11 missed), where the rule without the ground's step and the green had 26 (9 and 17).
const FIT={one:.73,alone:.39,about:.82,band:.11,step:14.2,green:-9.57},STEP=[-.25,.15],GREEN=[-.1,.6],USUAL=.1;
// Without the ground: fitted to twenty places and tried on twenty others (114 kerbs, 7 missed). A kerb it gives stays unless the ground
// says otherwise: where that was not read, or stands more than STANDS above the pavement, lush grass alone does not take it away. (Of 22
// streets that lost theirs, 10 had one: 7 of those stood higher than that, none of the other 12 did.)
const BLIND={one:-.43,alone:.15,about:1.62,band:.181},STANDS=.02,share=v=>1/(1+Math.exp(-v));
/**
 * How likely a street is kerbed (0..1): alone: by its own reading; own, meets: by those of its other pieces and of the streets it meets;
 * band: score of its best pale band; step, green: what lies just past the pavement (roads/edge.js edgeStep). A verge under trees is lush behind a
 * kerb too, so green takes none away by itself.
 */
export function settledOdds({alone,own=alone,meets=alone,band=null,step=null,green=null}) {
  const about=(odds(own)+odds(meets))/2,blind=share(BLIND.one+BLIND.alone*odds(alone)+BLIND.about*about+BLIND.band*held(band ?? NONE[0],NONE));
  if (step===null) return blind;
  const seen=share(FIT.one+FIT.alone*odds(alone)+FIT.about*about+FIT.band*held(band ?? 0,NONE)+FIT.step*held(step,STEP)+FIT.green*held(green ?? USUAL,GREEN));
  return step>STANDS?Math.max(seen,blind):seen;
}
const mean=list=>{
  let sum=0,all=0;
  for (const {kerb,long} of list) {sum+=kerb*long;all+=long;}
  return all?sum/all:undefined;
};
/**
 * settled(road) -> {kerb, alone, own, meets} for any of `roads`. read(road) -> {kerb, band, step, green} of one by itself, or null where it says nothing;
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
    return {kerb:settledOdds({alone:here.kerb,own,meets:about,band:here.band,step:here.step,green:here.green}),alone:here.kerb,own,meets:about};
  };
}
