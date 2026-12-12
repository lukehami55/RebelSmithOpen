import {STRIDE} from '../core/packets.js';
import {env} from './environment.js';

// Local ice includes the effects of current, depth, salt water and shore distance.
export const frozenAt=(world,x,z)=>env.season.ice>0 && world.waterAt(x,z)?.ice>.02;
const last=new WeakMap(),owners=new WeakMap();

// The game remembers a boat taken from a tile even while the tile is unloaded.
export function bindMoorings(world,actors) {
  owners.set(world,actors);
  return ()=>owners.delete(world);
}

// The instancer sorts packets in place on reveal. Find the row again by position.
function rowAt(tile,kind,c) {
  for (const p of tile.instances) if (p.kind===kind) {
    for (let i=0;i<p.count*STRIDE;i+=STRIDE) {
      if (Math.abs(p.data[i]-c.x)<.05 && Math.abs(p.data[i+2]-c.z)<.05) return p.data.subarray(i,i+STRIDE);
    }
  }
  return null;
}

/** Reconcile the hull, depth lid, dock lines and collider together. Called on install
 * (also from the shelf), a change of ownership, or once per change of ice depth. */
export function syncMoorings(world,tile=null) {
  if (!tile) {
    if (last.get(world)===env.season.ice) return;
    last.set(world,env.season.ice);
  }
  const changed=new Set(),actors=owners.get(world);
  for (const t of tile?[tile]:world.tiles.values()) {
    if (!t.instances?.some(p=>p.kind.startsWith('boat.'))) continue;
    for (const c of t.colliders) {
      if (c.kind!=='boat' || !c.instance || c.gone && !c.taken && !c.stowed) continue;
      const kind=c.instance.kind,owned=actors?.isTaken(kind,Math.fround(c.x),Math.fround(c.z)) ?? !!c.taken;
      const hide=owned || frozenAt(world,c.x,c.z);
      if (hide===!!c.stowed && owned===!!c.taken && hide===!!c.gone) continue;
      const hull=rowAt(t,kind,c);
      if (!hull || hull[11]<=0) continue; // dry storage or a lift
      const lines=c.tackle && rowAt(t,'water.tackle',c);
      if (t.shown) {
        if (hide===!!hull[4]) changed.add(kind);
        if (lines && hide===!!lines[4]) changed.add('water.tackle');
      }
      if (hide) {
        // actors.take may already have zeroed the hull. Generated boats are unit scale.
        c.stowed ??={hull:hull[4]?hull.slice(4,7):[1,1,1],lines:lines && lines.slice(4,7)};
        hull.fill(0,4,7);
        if (lines) lines.fill(0,4,7);
      } else if (c.stowed) {
        hull.set(c.stowed.hull,4);
        if (lines && c.stowed.lines) lines.set(c.stowed.lines,4);
        c.stowed=null;
      }
      c.gone=hide;c.taken=owned;
    }
  }
  const draw=world.instancer;
  for (const kind of changed) {
    draw?.fresh?.add(kind);
    if (draw?.rebuild && draw.prototypes?.[kind]) {draw.dirty.delete(kind);draw.rebuild(kind);}
    else draw?.dirty?.add(kind);
  }
}
