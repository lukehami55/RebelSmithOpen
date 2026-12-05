// What an imagery block shows is settled once. The first worker to want it fetches it while the
// others wait, and everyone reads the answer back, whether it came or not: were one tile to get the
// photograph and its neighbour the stand-in, every reading of a field, court or lake would differ
// along their edge.
// A miss holds for the visit (forgetMisses at each new place): asked again later, a block could answer, and a tile made then would
// disagree along its edge with neighbours already standing that read the mosaic.
const STORE='rebelsmith-photo-1',MISS='rebelsmith-photo-miss-1',KEEP=700,FORGET=Infinity;

export const locked=(name,signal,work)=>globalThis.navigator?.locks?navigator.locks.request(name,{signal},work):work();
// Opened once: in a busy worker every await waits for the work in hand, so a read takes as few of them as it can.
const handles=new Map();
const opened=name=>{
  if (!handles.has(name)) handles.set(name,(async()=>{try {return globalThis.caches?await caches.open(name):null;} catch {return null;}})());
  return handles.get(name);
};
const address=name=>`https://photo.invalid/${name}`;

/** A photograph already settled and stored, or null: read without the lock, which only guards the asking. */
export async function heldPhoto(name) {
  const held=await (await opened(STORE))?.match(address(name)).catch(()=>null);
  return held?Object.assign(await held.blob(),{from:held.headers.get('x-from') ?? ''}):null;
}

/**
 * Blob, or null where the photograph was given up for this visit. A service that did not answer is unknown: the
 * error goes to the caller, who tries again later, unless giveUp(error) says the stated limit has passed.
 */
export async function agreedPhoto(name,fetchBlob,signal,giveUp=()=>false) {
  const [store,misses]=await Promise.all([opened(STORE),opened(MISS)]),url=address(name);
  const held=await store?.match(url).catch(()=>null);
  if (held) return Object.assign(await held.blob(),{from:held.headers.get('x-from') ?? ''});
  const miss=await misses?.match(url).catch(()=>null);
  if (miss && Date.now()-Number(miss.headers.get('x-at'))<FORGET) return null;
  let blob=null;
  try {blob=await fetchBlob();} catch (error) {
    signal.throwIfAborted();
    if (!giveUp(error)) throw error;
  }
  if (blob && store) {
    await store.put(url,new Response(blob,{headers:{'content-type':blob.type,'x-from':blob.from ?? ''}})).catch(()=>{});
    if (Math.random()<.04) await prune(store);
  }
  if (!blob) await misses?.put(url,new Response('',{headers:{'x-at':String(Date.now())}})).catch(()=>{});
  return blob;
}

/** A new place: what did not answer before is asked again. */
export async function forgetMisses() {
  handles.delete(MISS);
  try {await globalThis.caches?.delete(MISS);} catch {/* private mode */}
}

async function prune(store) {
  const keys=await store.keys().catch(()=>[]);
  for (const old of keys.slice(0,Math.max(0,keys.length-KEEP))) await store.delete(old).catch(()=>{});
}
