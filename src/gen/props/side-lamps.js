// Where the lamps of side streets stand: at most corners, in a long block between them, at the end of a court. Pure.
// Read off the open lamp lists of 79 towns whose list looks whole (2,001 corners, 11.3 lamps a km of side street). Where four ways meet 85 in 100
// corners are lit; where three meet among older homes 74, among homes since 1970 59, and with another corner within 60 m 39. Which town
// lights its streets well no map tells: 3 lamps a km in one, 29 in another.
//
// Each tile asks for itself, so a lamp may depend only on what every tile near it knows: the streets as far as SEEN about it, the year of the homes
// anywhere, how built up a street is only for the street it stands on. A longer stretch is lit from each end without asking for the other.
import {pointAt,slice} from '../../core/line.js';
import {hashString} from '../../core/rng.js';
import {densityAlong,isMinor} from '../roads/network.js';
import {cornersOf,legsOf,streets,usual} from './pole-lines.js';

/** Metres between two lamps along a long block, about: where hardly a home stands, along most streets, and where homes stand close or are new. */
export const LONE=200,GAP=140,CLOSE_GAP=90;
/** Homes about 100 m of street: hardly any below the first, close from the second. Homes are new from this year on. */
export const SPARSE=8,CLOSE_HOMES=22,LATEST=1990;
/** The shortest stretch between two lit corners that has a lamp of its own, m. */
export const LONG=90;
/** Among homes of this year or later a corner of three ways is dark where another corner is this near, m. */
const NEWER=1970,NEAR=80;
/** A court this long has a lamp at its end, this far before it, m. */
const COURT=50,INSET=10;
/** Metres from a lit corner to the next lamp where the far end is dark. */
const ONWARD=80;
/** Every tile that has a say about a lamp knows all streets this far about it, m (roads are read 484 m past a tile, lamps judged 40 m past it). */
export const SEEN=444;
/** Homes are known this far about a lamp, m, the 60 beside a street taken off. A street's own count (network.js) is read at the middle of the
 *  mapped piece: where that lies further off, the homes this far to both sides along the street are counted instead. */
const HOMES=200,BESIDE=60;
/** A stretch up to WHOLE is divided evenly; a longer one is lit from each end as far as FAR, and one up to MIDDLE at its middle too, m. */
const WHOLE=350,FAR=280,MIDDLE=700;
/** Two lamps never stand closer, m. */
const APART=30;
/** A street and a junction as mapped: smoothed, they may lie a little differently in a tile that knows less of the street. */
const mappedLength=e=>e.length*(e.phase?.scale ?? 1),spotOf=n=>n.mapped ?? [n.x,n.z];
const drives=e=>!e.freeway && !e.link && !e.tunnel && !isMinor(e);
export const sideStreet=e=>drives(e) && !e.bridge && e.rank<5;

/** Metres from its start to the lamps along a stretch between two stops {dark,court}, with one about every gap metres. */
export function along(l,a,b,gap) {
  const out=[],put=(d,back)=>out.push(back?l-d:d);
  if (l>WHOLE) {
    for (const [end,back] of [[a,false],[b,true]]) {
      const first=end.court?INSET:end.dark?LONE/2:gap;
      for (let d=first;d<=FAR && l-2*d>=gap/2;d+=gap) put(d,back);
    }
    let reach=0;
    while (reach+gap<=FAR && l-2*(reach+gap)>=gap/2) reach+=gap;
    if (l<=MIDDLE && l-2*reach>=gap*1.4) put(l/2);
    return out;
  }
  if (a.dark && b.dark) {const n=Math.round(l/LONE);for (let j=0;j<n;j++) put(l*(j+.5)/n);return out;}
  // Measured from the lit end.
  const back=a.dark,court=(a.court || b.court) && l>=COURT,to=court?l-INSET:l;
  if (court) put(to,back);
  else if (a.dark || b.dark) {const n=Math.floor(l/ONWARD+.2);for (let j=1;j<=n;j++) put(l*j/(n+.5),back);return out;}
  const n=to<LONG?0:Math.max(1,Math.round(to/gap));
  for (let j=1;j<=n;j++) put(to*j/(n+1),back);
  return out;
}

const pieceAt=(line,s)=>{let k=line.pieces.length-1;while (k && line.pieces[k].s>s) k--;return line.pieces[k];};
/** Homes about 100 m of an edge, asked at d metres along it: the same from every tile near there. */
function homesBy(edge,d,built) {
  const p=pointAt(edge.points,d);
  if (!built || (edge.reading ?? edge.points).every(([x,z])=>Math.abs(x-p.x)<HOMES && Math.abs(z-p.z)<HOMES)) return edge.density;
  return densityAlong(slice(edge.points,Math.max(0,d-BESIDE),Math.min(edge.length,d+BESIDE)),built);
}
/** yearAt(x,z): when the homes there were built, or null; built: the buildings the tile knows (vectors.built).
 *  -> [{edge,d,p,side,corner}]: d metres along the edge, p the point there, side 1 to the right of the edge's own direction. A lit corner has
 *  one lamp, on the street that passes through it, else on the one whose name sorts first. */
export function sideLamps(edges,yearAt=()=>null,built=null) {
  const list=edges.filter(drives),legs=legsOf(list),lines=streets(list.filter(e=>!e.bridge)),wants=[],taken=new Map(),at=new Map();
  for (const line of lines) {
    const corners=cornersOf(line,legs);
    at.set(line,corners);
    for (const c of corners) {
      // Where only a name changes is no corner. Further on a street may be of another class: what counts is the piece the lamp would stand on.
      if (legs.get(c.node).size<3 || !sideStreet(pieceAt(line,c.at).edge)) continue;
      // Told by the street's own piece at the corner: how far the line is known, and where it starts, is another matter in every tile.
      const own=line.pieces.filter(({edge})=>edge.a===c.node || edge.b===c.node).map(q=>q.edge.id).sort()[0],key=(c.through?'0':'1')+line.name+own;
      if (!(taken.get(c.node)?.key<=key)) taken.set(c.node,{key,c});
    }
  }
  const nodes=[...taken.keys()].map(n=>[n,...spotOf(n)]);
  const lit=new Set(nodes.filter(([n,x,z])=>legs.get(n).size>3 || (yearAt(x,z) ?? 0)<NEWER || !nodes.some(([m,u,v])=>m!==n && Math.hypot(u-x,v-z)<NEAR)).map(q=>q[0]));
  // How close homes stand is known near the tile, not further off: asked only at the lamp itself.
  const gapAt=({edge,d,p})=>{const homes=homesBy(edge,d,built);return homes<SPARSE?LONE:homes>=CLOSE_HOMES || (yearAt(p.x,p.z) ?? 0)>=LATEST?CLOSE_GAP:GAP;};
  const bare=n=>legs.get(n).size<4 && ![...legs.get(n)].some(e=>homesBy(e,e.a===n?0:e.length,built)>=SPARSE);
  for (const line of lines) {
    const h=hashString(line.name),corners=at.get(line);
    const want=(s,rank)=>{
      const {edge,turned,s:from}=pieceAt(line,s),d=turned?edge.length-(s-from):s-from;
      if (!sideStreet(edge) || d<0 || d>edge.length) return null;
      const p=pointAt(edge.points,d);
      return {edge,d,p,side:usual(p,h),corner:rank===0,rank};
    };
    for (const c of corners) if (lit.has(c.node) && taken.get(c.node).c===c && !bare(c.node)) wants.push(want(c.at,0));
    // Between: a dark corner on the way is no stop. dark: no lamp at that end; court: nothing meets the street there.
    const stops=corners.filter(c=>lit.has(c.node) || c.s<1 || c.s>line.length-1).map(c=>({s:c.s,dark:!lit.has(c.node)}));
    if (!(stops[0]?.s<1)) stops.unshift({s:0,dark:true,court:true});
    if (!(stops.at(-1).s>line.length-1)) stops.push({s:line.length,dark:true,court:true});
    for (let i=1;i<stops.length;i++) {
      const a=stops[i-1],b=stops[i],between=line.pieces.filter(({edge,s})=>s>a.s-.5 && s+edge.length<b.s+.5);
      // Metres as mapped, then on the piece itself from its nearer end: a junction far off that lies a little differently moves no lamp.
      const sOf=d=>{
        for (const {edge,s} of between) {const l=mappedLength(edge);if (d<=l || edge===between.at(-1).edge) return d<l/2?s+Math.min(d,edge.length):s+edge.length-Math.min(l-d,edge.length);d-=l;}
      };
      for (const gap of [LONE,GAP,CLOSE_GAP]) for (const d of along(between.reduce((n,{edge})=>n+mappedLength(edge),0),a,b,gap)) {
        const q=want(sOf(d),gap===LONE?1:gap===GAP?2:3);
        if (q && gapAt(q)===gap) wants.push(q);
      }
    }
  }
  // Of two that come too close the corner's stays, then the one of the wider gaps; which of them another lamp pushed out does not count.
  const all=wants.filter(Boolean),before=(a,b)=>a.rank-b.rank || (Math.abs(a.p.x-b.p.x)>.5?a.p.x-b.p.x:a.p.z-b.p.z);
  return all.filter(q=>!all.some(o=>o!==q && Math.abs(o.p.x-q.p.x)<APART && Math.hypot(o.p.x-q.p.x,o.p.z-q.p.z)<APART && before(o,q)<0)).map(({rank,...q})=>q);
}
