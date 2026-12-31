// Where the lamps of side streets stand: one at each corner, then evenly between the corners. Pure.
// Read off the towns' own open lamp lists: nearly half the lamps of side streets stand within 16 m of a corner. On 1,704 side streets of 36
// towns not looked at when this was written, it puts 33 in 100 lamps within 12 m of a real one and finds 47 in 100 of the real ones; even steps
// along each block did 20 and 29, no better than chance. 32 of the towns came out nearer, 1 farther.
import {pointAt} from '../../core/line.js';
import {hashString} from '../../core/rng.js';
import {isMinor} from '../roads/network.js';
import {cornersOf,legsOf,streets} from './pole-lines.js';

/** Metres between lamps along a side street, about. */
export const GAP=60;
const drives=e=>!e.freeway && !e.link && !e.tunnel && !isMinor(e);
export const sideStreet=e=>drives(e) && !e.bridge && e.rank<5;

/** -> [{edge,d,p,side,corner}]: d metres along the edge, p the point there, side 1 to the right of the edge's own direction.
 *  Every junction of streets has one lamp, on the street that passes through it, else on the one whose name sorts first. */
export function sideLamps(edges) {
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
  for (const line of lines) {
    if (!sideStreet(line.pieces[0].edge)) continue;
    const side=hashString(line.name)%2?1:-1,corners=at.get(line);
    const put=(s,corner)=>{
      let k=line.pieces.length-1;
      while (k && line.pieces[k].s>s) k--;
      const {edge,turned,s:from}=line.pieces[k],d=turned?edge.length-(s-from):s-from;
      if (sideStreet(edge) && d>=0 && d<=edge.length) out.push({edge,d,p:pointAt(edge.points,d),side:turned?-side:side,corner});
    };
    for (const c of corners) {
      if (taken.get(c.node).line===line) put(c.at,true);
    }
    // Between: a corner at either end is lit already; where a street just ends, half a step is left dark.
    const stops=[{s:0,open:true},...corners,{s:line.length,open:true}].filter((c,i,all)=>!c.open || !corners.some(q=>Math.abs(q.s-c.s)<1));
    for (let i=1;i<stops.length;i++) {
      const a=stops[i-1],b=stops[i],l=b.s-a.s,n=Math.floor(Math.round(l/GAP)-(a.open && b.open?0:a.open || b.open?.5:1));
      for (let j=1;j<=n;j++) put(a.s+l*j/(n+1),false);
    }
  }
  return out;
}
