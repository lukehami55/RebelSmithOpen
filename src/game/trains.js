import {bindStops} from './trains/traffic.js';
import {dispatch,advance,length} from './trains/routes.js';
import {trainModels} from './trains/models.js';

/** Operate one local freight movement on the continuous, visible track.
 * Tile references, not just their keys, guard against travel and replacements. */
export function createTrains({scene,world,traffic}) {
  const models=trainModels(scene);
  let trip=null,tiles=[],crossings=new Map(),unbind=null,revision=-1,time=0,next=0;
  function finish() {
    for (const {c} of trip?.stops ?? []) {c.closed=false;c.arm=0;c.warning=false;}
    trip=null;
  }
  function reset() {
    finish();unbind?.();unbind=null;tiles=[];revision=-1;time=next=0;
    crossings.clear();models.sync([]);models.draw(null,crossings,0,{x:0,z:0});
  }
  function update(dt,focus) {
    time+=dt;
    const loaded=[];
    for (const t of world.tiles.values()) if (t.shown && t.meta?.railOps) loaded.push(t);
    const changed=loaded.length!==tiles.length || loaded.some((t,i)=>tiles[i]!==t);
    if (changed) {
      tiles=loaded;
      if (trip && [...trip.required].some(t=>!tiles.includes(t))) {finish();next=time+4;}
      crossings=new Map(tiles.flatMap(t=>t.meta.railOps.crossings.map(c=>[c.id,c])));
      models.sync(tiles.flatMap(t=>t.meta.railOps.gates));
    }
    if (changed || revision!==traffic.index.rebuilt) {
      revision=traffic.index.rebuilt;
      unbind?.();unbind=bindStops(traffic.index,crossings.values());
    }
    if (!trip && time>=next && crossings.size) {
      trip=dispatch(tiles,[...crossings.values()],focus);
      next=time+2;
    }
    if (trip) {
      advance(trip,dt,traffic.cars);
      if (trip.head>=trip.end) {finish();next=time+95;}
    }
    models.draw(trip,crossings,time,focus);
  }
  return {get trip(){return trip;},length,update,reset,dispose(){reset();models.dispose();}};
}
