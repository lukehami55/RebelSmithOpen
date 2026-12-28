// Buildings of one tile. Pure and worker-safe. planBuildings(tile) needs no heights
// and may run before the ground stage; generateBuildings(tile) reuses tile.buildingPlan.
import {Sink} from './mesh.js';
import {createContext} from './context.js';
import {planBuildings} from './plan.js';
import {buildBlock} from './blocks.js';
import {bindPorchLamps} from './porch-light.js';
import {generateFarBuildings} from './far.js';
import {structureOf,materialOf} from './structure.js';
import {buildLandmarks} from '../landmarks/index.js';
import {placeSiteSigns} from '../brands/site-sign.js';
import {buildSkyways,skywayJoins} from './skyways.js';
import {pierTop} from '../water/docks.js';
import {buildVenues} from '../venues/build.js';
import {claimedByRanges} from '../ranges/read.js';
import {spaceOf} from '../../world/clearance.js';
import {groundClaims} from './claims.js';
import {underfoot} from './underfoot.js';

export {planBuildings,generateFarBuildings};
export {houseFloor} from './site.js';

/** What is built on a pier stands on its deck, not on the bed under it. */
export function generateBuildings(tile) {
  const {height}=tile;
  if (!height || pierTop(tile,0,0)===undefined || !tile.pierTops?.length) return generate(tile);
  tile.height=(x,z)=>pierTop(tile,x,z) ?? height(x,z);
  try {return generate(tile);} finally {tile.height=height;}
}
function generate(tile) {
  const {height}=tile,plan=tile.buildingPlan ?? planBuildings(tile),sink=new Sink(),ctx=createContext(tile),classes={},errors=[],structures=[];
  sink.ground=(x,z)=>tile.surfaceAt?.(x,z);
  try {sink.keepOff=skywayJoins(tile,plan);} catch (error) {errors.push(`skyway joins: ${error.stack ?? error}`);}
  for (const p of plan.buildings) {
    // A golf venue's bay building is the ranges kit's (gen/ranges).
    if (!p.owned || claimedByRanges(tile,p.id)) continue;
    const before=sink.counts(),first=sink.colliders.length,id=`b:${p.id}`,material=materialOf(p);
    // Apartment and civic stairs define a raised landing of their own.
    sink.grade=p.kind==='apartment' || p.parts?.approach?null:tile.height;
    sink.own(id,material);
    sink.soil={at:height,top:Math.max(...p.reg.ring.map(q=>height(...q)))+.5};
    const from=sink.colliders.length;
    try {
      buildBlock(sink,p,tile,ctx,plan);
      sink.claims.solid=sink.colliders.slice(from);
      underfoot(sink,p,tile,ctx);
    } catch (error) {errors.push(`${p.id} ${p.kind}: ${error.stack ?? error}`);}
    const panes=sink.panes;
    if (tile.stage!==3 && tile.surfaceAt) try {groundClaims(spaceOf(tile),sink.claims,id,tile.height);} catch (error) {errors.push(`${p.id} ground: ${error.stack ?? error}`);}
    sink.own('');sink.soil=null;
    const structure=structureOf(p,id,material,sink.colliders.slice(first),panes);
    if (structure) structures.push(structure);
    const after=sink.counts(),c=classes[p.kind] ??= {count:0,all:0,near:0};
    c.count++;c.all+=after.all-before.all;c.near+=after.near-before.near;
  }
  try {structures.push(...buildVenues(sink,tile));} catch (error) {errors.push(`venue: ${error.stack ?? error}`);}
  try {placeSiteSigns(sink,plan,tile,ctx);} catch (error) {errors.push(`signs: ${error.stack ?? error}`);}
  try {structures.push(...buildSkyways(sink,tile,plan));} catch (error) {errors.push(`skyways: ${error.stack ?? error}`);}
  let landmarks=[];
  try {landmarks=buildLandmarks(sink,tile,structures);} catch (error) {errors.push(`landmarks: ${error.stack ?? error}`);}
  const {signs,fuel,...out}=sink.output();
  bindPorchLamps(out.meshes,out.instances);
  // A tile built in stages (world/worker.js): stage 2 sends no close detail, stage 3 only it. Both build all of it: the trim reads
  // back its own pieces (gutters for the downspouts, the near budget), so leaving it unbuilt changed the houses (perfaudit A).
  if (tile.stage===3) return {meshes:out.meshes.filter(p=>p.lod==='near'),instances:[],colliders:[],meta:{}};
  if (tile.stage===2) out.meshes=out.meshes.filter(p=>p.lod!=='near');
  // near packets hold only additive detail that dithers out in the shader over packet.fade; nothing is ever swapped.
  return {...out,meta:{frontage:plan.frontage,covers:plan.covers,signs:signs ?? [],fuel:fuel ?? [],structures,landmarks,classes,errors,lod:{near:'additive',fade:'shader dither over packet.fade [start,end]'}}};
}
