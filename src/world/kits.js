// Worker-side kits in build order. A kit may gather evidence (async), plan
// before the ground exists, and generate packets after it.
import {LidarSource} from '../data/lidar/index.js';
import {planBuildings,generateBuildings} from '../gen/buildings/index.js';
import {uprights,landmarkEarly,landmarkEvidence} from '../gen/landmarks/index.js';
import {driveHints} from '../gen/ground/drives/hints.js';
import {generateProps} from '../gen/props/index.js';
import {generateRecreation} from '../gen/recreation/index.js';
import {generateYards} from '../gen/yards/index.js';
import {generateVegetation} from '../gen/vegetation/index.js';
import {generateWater} from '../gen/water/generate.js';
import {spaceOf} from './clearance.js';

let lidar=null;
const list=[
  {name:'lidar',
    reset(assetBase) {lidar=new LidarSource({assetBase});},
    early:(tile,signal)=>lidar.load(tile.bounds,tile.origin,{signal:AbortSignal.any([signal,AbortSignal.timeout(45000)]),
      buildings:tile.vectors.nearBuildings,upright:uprights(tile.vectors.landmarks),groundHeight:tile.rawHeight}),
    async evidence(tile,signal,started) {tile.lidar=await (started ?? this.early(tile,signal));}},
  // Where drives arrive, read from the picture before any garage is planned.
  {name:'drives',plan(tile) {tile.driveHints=driveHints(tile);}},
  {name:'buildings',early:landmarkEarly,evidence:landmarkEvidence,plan(tile) {tile.buildingPlan=planBuildings(tile);},generate:generateBuildings},
  // Grounds and lot lines before what lines the street, plants last: see RANK in clearance.js.
  {name:'recreation',generate:generateRecreation},
  {name:'yards',generate:generateYards},
  {name:'water',generate:generateWater},
  {name:'props',generate:generateProps},
  {name:'vegetation',generate:generateVegetation},
];
// Whatever a kit makes solid is on record for the kits after it, whether or not it asked first.
export const kits=list.map(kit=>kit.generate?{...kit,generate(tile) {
  const out=kit.generate(tile);
  spaceOf(tile).solids(out.colliders);
  return out;
}}:kit);
