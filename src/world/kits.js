// Worker-side kits in build order. A kit may gather evidence (async), plan
// before the ground exists, and generate packets after it.
import {LidarSource} from '../data/lidar/index.js';
import {planBuildings,generateBuildings} from '../gen/buildings/index.js';
import {generateProps} from '../gen/props/index.js';
import {generateRecreation} from '../gen/recreation/index.js';
import {generateYards} from '../gen/yards/index.js';
import {generateVegetation} from '../gen/vegetation/index.js';

let lidar=null;
export const kits=[
  {name:'lidar',
    reset(assetBase) {lidar=new LidarSource({assetBase});},
    early:(tile,signal)=>lidar.load(tile.bounds,tile.origin,{signal:AbortSignal.any([signal,AbortSignal.timeout(15000)]),
      buildings:tile.vectors.nearBuildings,groundHeight:tile.rawHeight}),
    async evidence(tile,signal,started) {tile.lidar=await (started ?? this.early(tile,signal));}},
  {name:'buildings',plan(tile) {tile.buildingPlan=planBuildings(tile);},generate:generateBuildings},
  {name:'props',generate:generateProps},
  {name:'recreation',generate:generateRecreation},
  {name:'yards',generate:generateYards},
  {name:'vegetation',generate:generateVegetation},
];
