// The drivable lanes of a tile from the street map alone, seconds before the tile itself: no heights, no photograph. They say where
// the player will start and which way they will look (game/core/road-start.js), and with that which tiles the first view shows. Nothing is
// built of them: a photograph may still move a lane by a foot, so the start itself is read from the finished ground.
import {buildNetwork} from './network.js';
import {planner} from '../streets2/block.js';
import {planControls} from './control.js';
import {fitToBuildings} from './indoors.js';
import {edgeReader} from './edge.js';
import {buildLanes} from './lanes.js';
import {fitKerbs} from '../streets/kerbs.js';
import {crossingLines} from '../streetscape/crossings.js';
import {offTurf} from '../ranges/read.js';

/** tile: {bounds, padded, origin, vectors, housing, region} (data/tile-source.js streets()). Returns {lanes, walks}: walks as tile.crossingAxes, unfitted. */
export function firstLanes(tile) {
  const {bounds,padded,origin,vectors}=tile;
  vectors.roads=offTurf(tile,vectors.roads);
  const network=tile.network=buildNetwork(vectors.roads,null,vectors.built,padded,origin,planner(tile),vectors.farmland ?? [],edgeReader({roads:vectors.roads,paths:vectors.paths,imagery:null,housing:tile.housing}));
  fitToBuildings(network,tile);
  fitKerbs(network,tile);
  const controls=planControls(network,vectors,origin,null),[x0,z0,x1,z1]=bounds;
  return {lanes:buildLanes(network,controls,bounds,{}).lanes,walks:crossingLines(controls,vectors.crossings ?? []).filter(({x,z})=>x>=x0 && x<x1 && z>=z0 && z<z1)
    .map(({x,z,dx,dz,left,right,k=0})=>({x,z,dx,dz,left,right,k}))};
}
