// What a tile brings is linked when the tile arrives (out of sight, seconds before it is shown), not when it is first drawn: a
// program built at its first draw stopped the picture for half a second to two (a bridge's steel, a rail bed, a deck).
// The links run on the driver's threads (KHR_parallel_shader_compile); nothing here waits for one.

import {readLater} from './later.js';

const done=new Set(),queue=[],met=new WeakMap();
// Met again when what decides its program changes (a pool's colours or geometry often come after the pool).
const same=o=>{const w=met.get(o);return w && w[0]===o.material && w[1]===o.geometry && w[2]===o.instanceColor;},meet=o=>met.set(o,[o.material,o.geometry,o.instanceColor]);
let link=null,looked=0;
const stats={queued:0,compiled:0,skipped:0,ms:0};

/** What decides a program besides the material's own key: how the object draws (instancing, colours, skinning, its attributes). */
function signature(o,m) {
  const g=o.geometry,a=Object.keys(g.attributes).sort().map(k=>k+g.attributes[k].itemSize+(g.attributes[k].normalized?'n':'')).join();
  return [m.type,m.customProgramCacheKey?.(),JSON.stringify(m.defines ?? {}),m.side,m.transparent,m.vertexColors,m.alphaTest>0,m.alphaToCoverage,m.forceSinglePass,m.flatShading,Boolean(m.map),Boolean(m.normalMap),
    o.isInstancedMesh,Boolean(o.instanceColor),o.isSkinnedMesh,o.isBatchedMesh,Boolean(o.morphTargetInfluences),o.receiveShadow,a].join('|');
}
/** Once the world is shown: view (createView's), its scene and camera. */
export function prepareWith(view,scene,camera) {link={view,scene,camera};}
/** Objects about to be drawn for the first time (a tile's meshes as it is installed). */
export function prepare(objects,fresh=true) {
  for (const o of objects) if ((!fresh || !same(o)) && (o.isMesh || o.isPoints || o.isLine) && o.geometry?.attributes?.position) {meet(o);queue.push(o);stats.queued++;}
}
/** Each frame: a couple of milliseconds of script at most; the program is linked with the frame's own target bound. */
export function prepareTick(now=performance.now()) {
  if (!link) return;
  // Anything else made since (a boat's hull, a new kind's pool) is often made before it is shown: looked for once a second.
  if (now-looked>1000) {looked=now;const t=performance.now(),found=[];link.scene.traverse(o=>{if (!same(o)) {found.push(o);meet(o);}});prepare(found,false);stats.ms+=performance.now()-t;}
  if (!queue.length) return;
  const t0=performance.now(),list=[];
  while (queue.length && performance.now()-t0<1.5) {
    const o=queue.pop();
    if (!o.parent) continue;
    for (const m of [o.material].flat()) {
      if (!m) continue;
      const key=signature(o,m);
      if (done.has(key)) {stats.skipped++;continue;}
      done.add(key);list.push(o);stats.compiled++;
    }
  }
  if (list.length) {
    const programs=link.view.renderer.info.programs,n=programs.length;
    link.view.compileOnly({traverse(f) {list.forEach(f);},traverseVisible() {}},link.camera,link.scene);
    // Their first question is asked when the card has caught up (later.js), not in the frame that first draws them.
    if (programs.length>n) readLater(programs.slice(n));
  }
  stats.ms+=performance.now()-t0;
}
export const prepareState=()=>({...stats,waiting:queue.length,kinds:done.size});
