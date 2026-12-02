// Buildings of one tile. Pure and worker-safe. planBuildings(tile) needs no heights
// and may run before the ground stage; generateBuildings(tile) reuses tile.buildingPlan.
import {Sink} from './mesh.js';
import {createContext} from './context.js';
import {planBuildings} from './plan.js';
import {buildBlock} from './blocks.js';
import {generateFarBuildings} from './far.js';

export {planBuildings,generateFarBuildings};
export {houseFloor} from './site.js';

export function generateBuildings(tile) {
  const plan=tile.buildingPlan ?? planBuildings(tile),sink=new Sink(),ctx=createContext(tile),classes={},errors=[];
  for (const p of plan.buildings) {
    if (!p.owned) continue;
    const before=sink.counts();
    try {
      buildBlock(sink,p,tile,ctx,plan);
    } catch (error) {errors.push(`${p.id} ${p.kind}: ${error.stack ?? error}`);}
    const after=sink.counts(),c=classes[p.kind] ??= {count:0,all:0,near:0};
    c.count++;c.all+=after.all-before.all;c.near+=after.near-before.near;
  }
  const out=sink.output();
  // near packets hold only additive detail that dithers out in the shader over packet.fade; nothing is ever swapped.
  return {...out,meta:{frontage:plan.frontage,classes,errors,lod:{near:'additive',fade:'shader dither over packet.fade [start,end]'}}};
}
