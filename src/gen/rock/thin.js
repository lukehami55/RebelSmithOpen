// Fewer triangles for a face of rock. Its cells are all of one size, and most of a block's side is flat: corners that say nothing are
// let go (meshoptimizer's simplifier, MIT, as three.js carries it). A second, coarser index over the same corners is for far off.
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js';

let ready=false;
/** Waited for before any tile is made (world/kits.js), so that a face is always the same face. */
export const thinReady=()=>MeshoptSimplifier.supported?MeshoptSimplifier.ready.then(()=>{ready=true;}):Promise.resolve();
const LOOK=[.22,.22,.22,.12,.1]; // metres a full step of colour, shade and age counts for
/**
 * mesh: {position:Float32Array, index, look: five floats a corner}; error: metres the surface may move. The open rim, where the next piece
 * or tile begins, is left as it is.
 */
export function thin({position,look},index,error) {
  if (!ready || index.length<60) return index;
  return MeshoptSimplifier.simplifyWithAttributes(index,position,3,look,5,LOOK,null,0,error,['LockBorder','ErrorAbsolute'])[0];
}
/** Lets go of the corners no index names any more. lists: arrays of values a corner, with how many. -> the indices, renumbered. */
export function compact(count,indices,lists) {
  const place=new Int32Array(count).fill(-1);
  let n=0;
  for (const index of indices) for (const v of index) if (place[v]<0) place[v]=n++;
  for (const l of lists) {
    const out=new l.array.constructor(n*l.size);
    for (let v=0;v<count;v++) if (place[v]>=0) for (let k=0;k<l.size;k++) out[place[v]*l.size+k]=l.array[v*l.size+k];
    l.array=out;
  }
  const Type=n>65535?Uint32Array:Uint16Array;
  return indices.map(index=>Type.from(index,v=>place[v]));
}
