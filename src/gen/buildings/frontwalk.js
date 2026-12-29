// Where a row stands on the street, the walk runs from its wall to the curb.
import {SCALE} from '../ground/clip.js';
import {overlaps} from '../../data/geography.js';

/** Strips of paving before fronts that have no yard, as rings. Streets and lots are cut out of them by the ground stage. */
export function frontWalks(tile) {
  const out=[];
  for (const p of tile.buildingPlan?.buildings ?? []) if (p.apron && overlaps(p.b.box,tile.padded,12)) for (const ring of p.apron) if (level(tile,ring)) out.push([ring.map(([x,z])=>({X:Math.round(x*SCALE),Y:Math.round(z*SCALE)}))]);
  // An arena's doors have paving out to the street.
  for (const p of tile.buildingPlan?.buildings ?? []) if (p.parts?.hall?.walks?.length && overlaps(p.b.box,tile.padded,40)) for (const ring of p.parts.hall.walks) if (level(tile,ring)) out.push([ring.map(([x,z])=>({X:Math.round(x*SCALE),Y:Math.round(z*SCALE)}))]);
  return out;
}
// A bank is no walk.
function level(tile,ring) {
  const h=ring.map(([x,z])=>tile.rawHeight(x,z)),side=Math.hypot(ring[1][0]-ring[0][0],ring[1][1]-ring[0][1]),other=Math.hypot(ring[2][0]-ring[1][0],ring[2][1]-ring[1][1]);
  return Math.max(...h)-Math.min(...h)<.6+.11*Math.hypot(side,other);
}
/** p: plan of one building; side: {d} of its street wall. */
export function apronOf(p,front,depth) {
  const [u0,v0,u1,v1]=p.reg.box,f=p.reg.frame,o=.5,side=1.2,d=Math.min(9.5,depth),q=[[u1-o,v0-side,u1+d,v1+side],[u0-side,v1-o,u1+side,v1+d],[u0-d,v0-side,u0+o,v1+side],[u0-side,v0-d,u1+side,v0+o]][front];
  return [[q[0],q[1]],[q[2],q[1]],[q[2],q[3]],[q[0],q[3]]].map(([u,v])=>f.world(u,v));
}
