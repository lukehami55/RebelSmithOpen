// Marks of one-way cycle tracks laid beside a street (streetscape/walks.js plans where they lie). A track is its own pavement, so
// only its symbols are painted, and green only where it crosses a drive or a street and the photograph shows green there.
// Shared paths carry nothing; lanes inside the kerbs are the street's bands (read-road.js).
import {overlaps} from '../../data/geography.js';
import {lengthOf,pointAt} from '../../core/line.js';
import {bikeSymbol} from './paint.js';
import {paintArrow} from '../ground/lots/lettering.js';

const white=[.86,.86,.83],GREEN=[.125,.41,.225],PITCH=36;
const greenAt=(im,x,z)=>{
  const c=im?.color(x,z);
  if (!c) return false;
  const light=(c[0]+c[1]+c[2])/3+20;
  return (im.ndvi(x,z) ?? 1)<.12 && (c[1]-c[0])/light>.07 && c[2]>c[0]*.88;
};

export function cycleTracks(tile) {
  const out=[];
  for (const {path,points,half,kind} of tile.walkPlan?.lines ?? []) {
    if (kind!=='track' || !overlaps(path.box,tile.bounds,20)) continue;
    const length=lengthOf(points),sign=Math.sign(path.oneway) || 1,marks=[],conflicts=[];
    // Where it crosses what cars use, in runs.
    let from=null;
    for (let s=0;s<=length;s+=.8) {
      const p=pointAt(points,s),hit=/^(road|driveway|parking)$/.test(tile.surfaceAt(p.x,p.z));
      if (hit && from===null) from=s;
      if ((!hit || s+.8>length) && from!==null) {
        const mid=pointAt(points,(from+s)/2),seen=[-.4,0,.4].filter(f=>greenAt(tile.imagery,mid.x-mid.dz*f*half,mid.z+mid.dx*f*half)).length;
        if (s-from>1.5 && seen>=2) conflicts.push([from,s]);
        from=null;
      }
    }
    for (let s=Math.min(9,length/2);s<length-3;s+=PITCH) {
      const q=pointAt(points,s);
      if (tile.surfaceAt(q.x,q.z)!=='path') continue;
      marks.push({...q,dx:q.dx*sign,dz:q.dz*sign});
    }
    out.push({points,width:half*2,marks,conflicts});
  }
  return out;
}
export function paintTracks(paint,tracks,tile) {
  paint.over=tile.height;
  for (const t of tracks) {
    paint.lift=.004;
    for (const [a,b] of t.conflicts) paint.ribbon(t.points,0,t.width-.2,GREEN,a,b);
    paint.lift=.015;
    for (const p of t.marks) {
      if (!paint.inside(p.x,p.z)) continue;
      bikeSymbol(paint,p);
      paintArrow(paint,{...p,x:p.x+p.dx*2.15,z:p.z+p.dz*2.15},white);
    }
  }
  paint.lift=0;paint.over=null;
}
