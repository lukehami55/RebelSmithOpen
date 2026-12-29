// Recreation kit: courts, diamonds, fields, tracks, playgrounds, pools, golf, docks and park furniture.
//
//   recreationRegions(tile)   flat surfaces the ground stage owns, a partition: [{kind, outer, holes, finish}]
//                             kind 'pool' is a hole: the kit draws water, walls and coping there itself
//   recreationPads(tile)      [{outline, plane, ease}] for grade.applyPads, so built surfaces are level
//   generateRecreation(tile)  {meshes, instances, colliders, meta}, after the ground stage
import {overlaps} from '../../data/geography.js';
import {boundsOf,circleRing,insideRing} from './geometry.js';
import {readRecreation,readSteps} from './read.js';
import {planFurniture,planRecreation} from './plan.js';
import {marketRecipes} from './markets.js';
import {ridingMeshes} from './skate.js';
import {mergePackets} from '../ground/mesh.js';
import {assemble} from './assemble.js';
import {rinkSheet} from './rink-build.js';
import {mastsOf} from './aim.js';
import {planeOf,turfPad} from './grade.js';
export {playAsks} from './read-play-survey.js';

const cache=new WeakMap();
export function recreationPlan(tile) {
  if (!cache.has(tile)) cache.set(tile,planRecreation(readRecreation(tile),tile));
  return cache.get(tile);
}

/** Reads the plan in pieces, for the ground stage (world/turns.js); recreationPlan then has it. */
export function* recreationSteps(tile) {
  if (cache.has(tile)) return;
  const read=yield* readSteps(tile);
  yield;
  cache.set(tile,planRecreation(read,tile));
}

export function recreationRegions(tile) {
  return recreationPlan(tile).recipes.flatMap(r=>r.regions).filter(g=>overlaps(boundsOf(g.outer),tile.padded));
}

/** (x,z) => inside a ballpark whose soil is all drawn by the kit; null without one. */
export function ballparks(tile) {
  const list=recreationPlan(tile).recipes.filter(r=>r.lawn && overlaps(r.lawn.box,tile.padded)).map(r=>r.lawn);
  return list.length?(x,z)=>list.some(({outer,box})=>x>box[0] && x<box[2] && z>box[1] && z<box[3] && insideRing(x,z,outer)):null;
}

export function recreationPads(tile) {
  const own=recreationPlan(tile).recipes.flatMap(r=>(r.pads ?? []).map(p=>{const plane=planeOf(tile.rawHeight,p.outline.outer,p.maxSlope);return {outline:p.outline,plane:{...plane,y:plane.y+p.lift},ease:p.ease};}));
  return own.concat(recreationPlan(tile).recipes.filter(r=>r.level).flatMap(r=>{
    if (r.kind==='field') return r.regions.length===1?turfPad(tile,r.regions[0]):[];
    if (r.kind==='pool') return [{outline:r.outline,plane:planeOf(tile.rawHeight,r.outline.outer,0),ease:3.5}];
    if (r.kind==='playground') return [{outline:r.outline,plane:planeOf(tile.rawHeight,r.outline.outer,.03),ease:4}];
    // A pad's regions share one outline: the largest.
    const g=r.regions.reduce((a,b)=>!a || size(b)>size(a)?b:a,null);
    return g?[{outline:{outer:g.outer,holes:[]},plane:planeOf(tile.rawHeight,g.outer,.015),ease:3.5}]:[];
  }));
}
const size=g=>{const b=boundsOf(g.outer);return (b[2]-b[0])*(b[3]-b[1]);};

export function generateRecreation(tile) {
  const plan=recreationPlan(tile),furniture=planFurniture(tile,plan),near=plan.recipes.filter(r=>touches(r,tile.bounds)).map(r=>offPavement(r,tile));
  // Where later kits must not plant: playing surfaces, mapped or found.
  tile.playOutlines=plan.recipes.filter(r=>/field|golf|diamond|track|rink|court|pool/.test(r.kind)).flatMap(r=>[...(r.clearance?[r.clearance]:[]),...(r.kind==='field' && r.outline?[r.outline]:[]),...r.regions.map(g=>({outer:g.outer,holes:g.holes ?? []}))])
    .concat(plan.recipes.filter(r=>r.kind==='disc').flatMap(r=>r.pieces.map(p=>({outer:circleRing(p.x,p.z,p.kind==='golf.discTee'?4.4:3.8,14),holes:[]})))).map(p=>({...p,box:boundsOf(p.outer)})).concat(tile.kitOutlines ?? []);
  const recipes=[...near,furniture];
  if (tile.vectors.marketSites?.length) recipes.push(...marketRecipes(tile,furniture));
  const out=assemble(recipes,tile);
  const riding=near.flatMap(r=>ridingMeshes(r,tile));
  if (riding.length) out.meshes.push(mergePackets(riding));
  out.meshes.push(...near.map(r=>r.rink && rinkSheet(r.rink,tile)).filter(Boolean));
  out.meta.masts=mastsOf([...near,furniture],tile,(x,z)=>x>=tile.bounds[0] && x<tile.bounds[2] && z>=tile.bounds[1] && z<tile.bounds[3]);
  out.meta.rinks=near.filter(r=>r.rink?.ice).map(r=>({ring:r.rink.ring,y:tile.height(r.rink.x,r.rink.z)}));
  out.meta.observedLapLanes=near.flatMap(r=>r.pools ?? []).reduce((n,p)=>n+(p.observed?.count ?? 0),0);
  out.meta.bowls=near.reduce((n,r)=>n+(r.bowls?.length ?? 0),0);
  out.meta.pitches=auditPitches(tile,plan);
  return out;
}
/** The finished ground decides last: no fence of ours stands in a street, a lot or a drive. */
function offPavement(r,tile) {
  if (!tile.surfaceAt || !r.fences.length || r.kind==='fence') return r;
  const fences=r.fences.map(run=>{
    const spans=run.spans.map((s,k)=>({...s,k})).filter(({a,b})=>[0,.5,1].every(t=>!/road|parking|driveway|water|pool/.test(tile.surfaceAt(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))));
    const on=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.02;
    return spans.length===run.spans.length?run:{...run,spans,posts:run.posts.filter(p=>spans.some(s=>on(s.a,p) || on(s.b,p)))};
  }).filter(run=>run.spans.length);
  return {...r,fences};
}

/** Every mapped pitch whose middle this tile owns, and whether something was built on it. For tools/look. */
export function auditPitches(tile,plan) {
  const [w,n,e,s]=tile.bounds,built=plan.recipes.filter(r=>/court|diamond|track|field|rink|skate|cage|lawn|lane|range|arena|tables|pad/.test(r.kind)).flatMap(r=>[...r.regions.map(g=>boundsOf(g.outer)),...r.paint.filter(p=>p.points).map(p=>boundsOf(p.points)),...r.fences.flatMap(f=>f.spans.map(q=>boundsOf([q.a,q.b])))]);
  const seen=new Set(),out=[];
  for (const p of tile.vectors.pitches) {
    const x=(p.box[0]+p.box[2])/2,z=(p.box[1]+p.box[3])/2;
    if (x<w || x>=e || z<n || z>=s || seen.has(p.id)) continue;
    seen.add(p.id);
    out.push({x,z,sport:p.sport || p.kind,source:p.source ?? 'map',built:built.some(b=>overlaps(b,[x-3,z-3,x+3,z+3],Math.min(p.box[2]-p.box[0],p.box[3]-p.box[1])*.3))});
  }
  return out;
}
function touches(r,bounds) {
  if (r.dock || r.pools || r.build || r.solids) return true;
  const points=[...r.regions.flatMap(g=>g.outer),...r.pieces.map(p=>[p.x,p.z]),...r.paint.flatMap(p=>p.points ?? p.shape ?? [[p.worn.x,p.worn.z]]),...r.fences.flatMap(f=>f.posts)];
  return points.length>0 && overlaps(boundsOf(points),bounds,2);
}
