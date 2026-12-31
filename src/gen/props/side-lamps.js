// Where the lamps of side streets stand: at most corners, in a long block between them, at the end of a court. Pure.
// Read off the open lamp lists of 79 towns whose list looks whole (2,001 corners, 11.3 lamps a km of side street). Where four ways meet 85 in 100
// corners are lit; where three meet among older homes 74, among homes since 1970 59, and with another corner within 60 m 39. Which town
// lights its streets well no map tells: 3 lamps a km in one, 29 in another.
import {pointAt} from '../../core/line.js';
import {hashString} from '../../core/rng.js';
import {isMinor} from '../roads/network.js';
import {cornersOf,legsOf,streets} from './pole-lines.js';

/** Metres between two lamps along a long block, about: along most streets, and where homes stand close (this many about 100 m of street) or are new. */
export const GAP=140,CLOSE_GAP=90,CLOSE_HOMES=22,LATEST=1990;
/** The shortest stretch between two lit corners that has a lamp of its own, m. */
export const LONG=90;
/** A corner of three ways is dark where fewer homes than this stand about 100 m of its streets, and where homes are of this year or later and
 *  another corner is this near, m. */
const SPARSE=8,NEWER=1970,NEAR=80;
/** A court this long has a lamp at its end, this far before it, m. */
const COURT=50,INSET=10;
/** Metres from a lit corner to the next lamp where the far end is dark. */
const ONWARD=80;
/** A stretch with no lit corner at either end has a lamp about every so many metres. */
const LONE=200;
const drives=e=>!e.freeway && !e.link && !e.tunnel && !isMinor(e);
export const sideStreet=e=>drives(e) && !e.bridge && e.rank<5;

/** yearAt(x,z): when the homes there were built, or null. -> [{edge,d,p,side,corner}]: d metres along the edge, p the point there, side 1 to the
 *  right of the edge's own direction. A lit corner has one lamp, on the street that passes through it, else on the one whose name sorts first. */
export function sideLamps(edges,yearAt=()=>null) {
  const list=edges.filter(drives),legs=legsOf(list),lines=streets(list.filter(e=>!e.bridge)),out=[],taken=new Map(),at=new Map();
  for (const line of lines) {
    const {pieces}=line,corners=cornersOf(line,legs);
    at.set(line,corners);
    if (!sideStreet(pieces[0].edge)) continue;
    for (const c of corners) {
      const old=taken.get(c.node),key=(c.through?'0':'1')+line.name+pieces[0].edge.id;
      if (!old || key<old.key) taken.set(c.node,{key,line});
    }
  }
  const nodes=[...taken.keys()],alone=n=>!nodes.some(m=>m!==n && Math.hypot(m.x-n.x,m.z-n.z)<NEAR);
  const isLit=n=>{
    const meet=[...legs.get(n)];
    return meet.length>3 || meet.some(e=>e.density>=SPARSE) && ((yearAt(n.x,n.z) ?? 0)<NEWER || alone(n));
  };
  const lit=new Set(nodes.filter(isLit));
  for (const line of lines) {
    if (!sideStreet(line.pieces[0].edge)) continue;
    const side=hashString(line.name)%2?1:-1,corners=at.get(line);
    const pieceAt=s=>{let k=line.pieces.length-1;while (k && line.pieces[k].s>s) k--;return line.pieces[k];};
    const put=(s,corner=false)=>{
      const {edge,turned,s:from}=pieceAt(s),d=turned?edge.length-(s-from):s-from;
      if (sideStreet(edge) && d>=0 && d<=edge.length) out.push({edge,d,p:pointAt(edge.points,d),side:turned?-side:side,corner});
    };
    for (const c of corners) if (lit.has(c.node) && taken.get(c.node).line===line) put(c.at,true);
    // Between: a dark corner on the way is no stop. dark: no lamp at that end; court: nothing meets the street there.
    const stops=corners.filter(c=>lit.has(c.node) || c.s<1 || c.s>line.length-1).map(c=>({s:c.s,dark:!lit.has(c.node)}));
    if (!(stops[0]?.s<1)) stops.unshift({s:0,dark:true,court:true});
    if (!(stops.at(-1).s>line.length-1)) stops.push({s:line.length,dark:true,court:true});
    for (let i=1;i<stops.length;i++) {
      const a=stops[i-1],b=stops[i],l=b.s-a.s,from=(d)=>a.dark?b.s-d:a.s+d;
      if (a.dark && b.dark) {const n=Math.round(l/LONE);for (let j=0;j<n;j++) put(a.s+l*(j+.5)/n);continue;}
      const court=(a.court || b.court) && l>=COURT,to=court?l-INSET:l;
      if (court) put(from(to));
      if (a.dark!==b.dark && !court) {const n=Math.floor(l/ONWARD+.2);for (let j=1;j<=n;j++) put(from(l*j/(n+.5)));continue;}
      const m=pointAt(line.points,(a.s+b.s)/2),close=pieceAt((a.s+b.s)/2).edge.density>=CLOSE_HOMES || (yearAt(m.x,m.z) ?? 0)>=LATEST,n=to<LONG?0:Math.max(1,Math.round(to/(close?CLOSE_GAP:GAP)));
      for (let j=1;j<=n;j++) put(from(to*j/(n+1)));
    }
  }
  return out;
}
