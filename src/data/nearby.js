// A map tile is some two kilometres across, one of ours a quarter of one: nearly all a map tile holds lies far from where it is read, and
// every reader goes over all of it for every tile. So each asks here first, and only what may matter gets as far as its rules.
import {toGeo} from './geography.js';

const boxes=new WeakMap(),marks=new WeakMap(),names=new WeakMap(),picked=new WeakMap();
/** [south, west, north, east] of every feature of a layer, one after another. A feature that cannot say is everywhere. */
function boxesOf(list) {
  let held=boxes.get(list);
  if (!held) {
    boxes.set(list,held=new Float64Array(list.length*4));
    for (let i=0;i<list.length;i++) {
      const g=list[i].geo;
      if (g) held.set(g,i*4);
      else {held[i*4]=held[i*4+1]=-Infinity;held[i*4+2]=held[i*4+3]=Infinity;}
    }
  }
  return held;
}
/** Which features of a layer pass a test, asked once for as long as the layer is held: a byte each. The name stands for the test. */
export function marked(list,name,test) {
  let held=marks.get(list);
  if (!held) marks.set(list,held=new Map());
  let out=held.get(name);
  if (!out) {
    held.set(name,out=new Uint8Array(list.length));
    for (let i=0;i<list.length;i++) if (test(list[i])) out[i]=1;
  }
  return out;
}
/** Those of a layer that pass a test, as a layer of their own. The name stands for the test, asked once. */
export function only(list,name,test) {
  if (!list) return list;
  let held=picked.get(list);
  if (!held) picked.set(list,held=new Map());
  let out=held.get(name);
  if (!out) held.set(name,out=list.filter(test));
  return out;
}
const GRACE=1; // metres
/**
 * The features of a layer that may reach within `pad` metres of bounds, and those marked, in the layer's own order. Never one too few and
 * sometimes one too many: whoever asks still looks at the outline.
 */
export function nearby(list,bounds,origin,pad=0,always=null) {
  if (!list?.length) return [];
  const b=boxesOf(list),out=[],more=pad+GRACE,[north,west]=toGeo(bounds[0]-more,bounds[1]-more,origin),[south,east]=toGeo(bounds[2]+more,bounds[3]+more,origin);
  for (let i=0,o=0;i<list.length;i++,o+=4) if (b[o]<north && b[o+1]<east && b[o+2]>south && b[o+3]>west || always!==null && always[i]===1) out.push(list[i]);
  return out;
}
/** Features of a layer by the id their source gave them, as text. */
export function byName(list) {
  let held=names.get(list);
  if (!held) {
    names.set(list,held=new Map());
    for (const f of list) {
      const id=String(f.tags.id ?? f.id),same=held.get(id);
      if (same) same.push(f);else held.set(id,[f]);
    }
  }
  return held;
}
