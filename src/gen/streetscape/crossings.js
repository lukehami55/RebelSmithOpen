// Where people cross a street: one line from kerb to kerb, the same line the crosswalk is painted on, the ramps stand at and
// a median is cut through on, at grade.
import {pointAt,project} from '../../core/line.js';
import {kerbAt} from './sides.js';
import * as clip from '../ground/clip.js';

/** A planned crosswalk's middle: s metres along the edge from the arm's node. arm: from planControls. */
export function crossingOf(arm,crossings=[]) {
  const {edge}=arm,points=arm.out?edge.points:edge.points.toReversed();
  let s=Math.min(edge.length,arm.trim+2.5);
  // A mapped crossing near the planned one says where it is.
  const mid=pointAt(points,s);
  for (const c of crossings) {
    const p=c.point ?? c;
    if (Math.hypot(p[0]-mid.x,p[1]-mid.z)>Math.min(11,edge.half+4)) continue;
    const q=project(points,p[0],p[1]);
    if (q.distance<edge.half && q.s>1) {s=Math.max(1.4,q.s);break;}
  }
  const p=pointAt(points,s),at=arm.out?s:edge.length-s,sign=arm.out?1:-1;
  // Right and left of the edge's own direction.
  return {x:p.x,z:p.z,dx:p.dx,dz:p.dz,s,right:kerbAt(edge,at,sign),left:kerbAt(edge,at,-sign),edge};
}

/** Every crossing line of a tile's plan: [{x,z,dx,dz (along the street, away from the node),left,right,edge}]. */
export function crossingLines(controls,crossings) {
  const out=[];
  for (const {arms} of controls.values()) for (const arm of arms) if (arm.crosswalk && !arm.inner && !arm.edge.bridge) out.push(crossingOf(arm,crossings));
  return out;
}

/** Where crossings pass through medians: the strips to open, at grade. */
export function medianCuts(lines,paths,whole,width=2.6) {
  if (!whole.length) return [];
  const strips=[];
  for (const c of lines) {
    const nx=-c.dz,nz=c.dx,far=c.right+30,near=c.left+30;
    strips.push(clip.corridor([[c.x-nx*near,c.z-nz*near],[c.x+nx*far,c.z+nz*far]],width/2));
  }
  for (const p of paths) if (p.crosswalk && p.points.length>1) strips.push(clip.corridor(p.points,Math.max(1.2,(p.width ?? width)/2),{cap:'square'}));
  return strips.length?clip.intersect(clip.union(...strips),whole):[];
}
