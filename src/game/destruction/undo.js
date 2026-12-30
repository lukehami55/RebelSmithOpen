// The town as it stood at a moment, to go back to: what breaking changed in the tiles is put back where it lies, what it added is
// taken away. mark() is cheap (the short lists only); the heavy arrays are noted as they are changed (world/undo.js).
import {markPart,openJournal} from '../../world/undo.js';

/** The short lists of a tile that breaking edits: bodies, plants, what is lit from a ceiling. */
export function listsOf(tile) {
  const colliders=tile.colliders ?? [],plants=tile.meta?.vegetation?.list ?? [],covers=tile.meta?.buildings?.covers ?? null;
  return {tile,colliders:colliders.slice(),gone:colliders.map(c=>Boolean(c.gone)),plants:plants.map(p=>Boolean(p.gone)),covers:covers?.slice() ?? null};
}
export function putLists({tile,colliders,gone,plants,covers}) {
  tile.colliders.length=0;
  colliders.forEach((c,i)=>{c.gone=gone[i];c.leaning=null;if (c.health!==undefined) delete c.health;tile.colliders.push(c);});
  (tile.meta?.vegetation?.list ?? []).forEach((p,i)=>{p.gone=plants[i] ?? false;});
  if (covers) {const now=tile.meta.buildings.covers;now.length=0;now.push(...covers);}
}

export function createUndo({source,ledger,heap,fire,trees,build,wreck,bodies,shells,groups,work,dirty,bursts=null}) {
  const log=openJournal(),marks=new Set();
  // A tile that comes later was whole when it came, unless it had been here before.
  const add=tile=>{for (const m of marks) if (!m.lists.has(tile.key)) m.lists.set(tile.key,listsOf(tile));};
  const parts=()=>markPart([...marks].some(m=>!m.whole));
  function clear() {log.length=0;marks.clear();parts();}
  function mark() {
    const m={at:log.length,whole:!ledger.events,lists:new Map(),heap:heap.copy(),groups:new Map(),
      handles:new Set(wreck.handles),bodies:new Set(bodies.list),trees:new Set(trees.list),fires:new Set(fire.fires)};
    for (const tile of source.tiles.values()) m.lists.set(tile.key,listsOf(tile));
    for (const [key,g] of groups) m.groups.set(key,new Set(g.children));
    marks.add(m);parts();
    return m;
  }
  /** Everything as it was at the mark. The mark still stands: it can be gone back to again. */
  function back(m) {
    for (const list of work) list.length=0;
    wreck.forget?.();
    const packets=new Set(),kinds=new Set();
    while (log.length>m.at) {
      const e=log.pop();
      e.run();
      if (e.packet) packets.add(e.packet);
      if (e.kind) kinds.add(e.kind);
    }
    for (const later of marks) if (later.at>m.at) marks.delete(later);
    parts();
    for (const h of [...wreck.handles]) if (!m.handles.has(h)) h.remove();
    for (const o of [...bodies.list]) if (!m.bodies.has(o)) bodies.remove(o);
    bursts?.sift();
    trees.keep(t=>m.trees.has(t));
    fire.dropFor(f=>!m.fires.has(f));
    for (const [key,g] of groups) for (const o of [...g.children]) if (!m.groups.get(key)?.has(o)) {g.remove(o);o.traverse(q=>q.geometry?.dispose());}
    heap.put(m.heap);
    if (m.whole) {ledger.clear();shells.reset();}
    build.forget(m.whole);
    for (const lists of m.lists.values()) {
      putLists(lists);
      lists.tile.grid=null;
      const now=source.tiles.get(lists.tile.key);
      if (now) now.grid=null;
    }
    for (const tile of source.tiles.values()) for (const mesh of tile.group.children) if (packets.has(mesh.userData.packet)) {
      for (const a of [mesh.geometry.index,mesh.geometry.attributes.color]) if (a) {a.clearUpdateRanges();a.needsUpdate=true;}
    }
    for (const kind of kinds) {source.instancer?.dirty.add(kind);source.instancer?.fresh?.add(kind);}
    dirty();
  }
  return {mark,back,add,clear,dispose() {openJournal(false);}};
}
