// Water kit. The ground stage calls, in this order:
//   waterRegion(tile, streets)      region cut out of pavement and ground (regions.js)
//   planWater(tile)                 -> plan or null; plan.carve shapes banks and beds (field.js)
//   waterMeshes(tile, plan, field)  surface and bed packets
//   shoreCover(read, plan), shoreCode(plan, bounds, size)   what lies on the bank, and how wet it is
//   waterMeta(tile, plan)           tile.meta.waterBodies, read by world/water-query.js
// generateWater(tile) then adds seawalls, docks, reeds, stones and moored boats.
export {waterRegion,waterRegions} from './region.js';
export {planWater} from './plan.js';
export {waterMeshes,waterMeta} from './surface.js';
export {cragsOf} from './falls.js';
export {shoreCover,shoreCode} from './cover.js';
