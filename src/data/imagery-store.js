// What an imagery block shows is settled once. The first worker to want it fetches it while the
// others wait, and everyone reads the answer back, whether it came or not: were one tile to get the
// photograph and its neighbour the stand-in, every reading of a field, court or lake would differ
// along their edge.
// A miss holds for the visit: asked again later, a block could answer, and a tile made then would disagree along its edge with
// neighbours already standing that read the mosaic. The records of a visit are filed under its id (the page names it at each new
// place, the same for every worker) and only ever added to while it lasts: a worker that hears of the place late clears what is
// left of earlier visits, never what another worker has settled in this one.
const STORE='rebelsmith-photo-1',MISS='rebelsmith-photo-miss-2',KEEP=700;
let visit='';

export const locked=(name,signal,work)=>globalThis.navigator?.locks?navigator.locks.request(name,{signal},work):work();
// Opened once: in a busy worker every await waits for the work in hand, so a read takes as few of them as it can.
const handles=new Map();
const opened=name=>{
  if (!handles.has(name)) handles.set(name,(async()=>{try {return globalThis.caches?await caches.open(name):null;} catch {return null;}})());
  return handles.get(name);
};
const address=name=>`https://photo.invalid/${name}`,missOf=name=>address(`${visit}/${name}`);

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
  if (await misses?.match(missOf(name)).catch(()=>null)) return null;
  let blob=null;
  try {blob=await fetchBlob();} catch (error) {
    signal.throwIfAborted();
    if (!giveUp(error)) throw error;
  }
  if (blob && store) {
    await store.put(url,new Response(blob,{headers:{'content-type':blob.type,'x-from':blob.from ?? ''}})).catch(()=>{});
    if (Math.random()<.04) await prune(store);
  }
  if (!blob) await misses?.put(missOf(name),new Response('',{headers:{'x-at':String(Date.now())}})).catch(()=>{});
  return blob;
}

/**
 * A picture made of the mosaic (its tiles are kept, so it is the same bytes each time it is made), or null where this visit has
 * gone without it: settled once for every worker. Never had, it is not asked for again this visit, so nothing made later differs
 * from what stands. Had, a failure is thrown to be tried again, never taken for an answer.
 */
export async function agreedMosaic(name,make,signal) {
  const misses=await opened(MISS),url=missOf(`mosaic/${name}`),read=async ()=>(await misses?.match(url).catch(()=>null))?.headers.get('x-had') ?? null;
  const known=await read();
  if (known==='0') return null;
  if (known==='1') return make();
  return locked(`mosaic:${url}`,signal,async ()=>{
    const now=await read();
    if (now==='0') return null;
    let out=null;
    try {out=await make();} catch (error) {
      signal.throwIfAborted();
      if (now==='1') throw error;
    }
    if (now!=='1') await misses?.put(url,new Response('',{headers:{'x-had':out?'1':'0'}})).catch(()=>{});
    return out;
  });
}

/** A new place (or a new page): records of this visit are filed under `id`; whatever earlier visits left is cleared. */
export async function setVisit(id) {
  visit=String(id ?? '');
  globalThis.caches?.delete('rebelsmith-photo-miss-1').catch(()=>{}); // the record of the old form, cleared at a place's start
  const misses=await opened(MISS),own=address(`${visit}/`);
  for (const key of await misses?.keys().catch(()=>[]) ?? []) if (!key.url.startsWith(own)) await misses.delete(key).catch(()=>{});
}

async function prune(store) {
  const keys=await store.keys().catch(()=>[]);
  for (const old of keys.slice(0,Math.max(0,keys.length-KEEP))) await store.delete(old).catch(()=>{});
}
