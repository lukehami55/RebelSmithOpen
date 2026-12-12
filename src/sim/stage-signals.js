import {createSignals} from '../game/traffic/signals.js';
import {updateLamps} from '../game/traffic/lamps.js';

// Use the driving phases without starting a vehicle simulation or building
// its spatial index. The controller owns its lane state, never the survey.
export function stageSignals(world) {
  const index={list:[],rebuilt:0},controller=createSignals(index);
  let version=-1;
  return {
    get count() {return controller.nodes.size;},
    reset() {
      version=-1;
      index.list.length=0;
      controller.clear();
    },
    update(time) {
      const network=world.network;
      if (network.version!==version) {
        version=network.version;
        index.list.length=0;
        for (const lane of network.lanes) {
          if (lane.signal && lane.control==='signal') index.list.push({...lane,cars:[]});
        }
        index.rebuilt++;
      }
      controller.update(time);
      updateLamps(controller);
    },
  };
}
