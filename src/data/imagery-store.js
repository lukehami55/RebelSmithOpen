// What an imagery block shows is settled once. The first worker to want it fetches it while the
// others wait, and everyone reads the answer back, whether it came or not: were one tile to get the
// photograph and its neighbour the stand-in, every reading of a field, court or lake would differ
// along their edge.
// What stands in for an answer that did not come is settled too, so that neighbours agree, but not for good: every tile that read it
// says so (tile-source.js: degraded) and is made again out of sight (world/mend.js), and that asks for the right one again. So a
// street ends as the same street whatever was slow or down when it was first made. The records of a visit are filed under its id (the page names it at each new
// place, the same for every worker) and only ever added to while it lasts: a worker that hears of the place late clears what is
// left of earlier visits, never what another worker has settled in this one.
// A photograph is kept for later visits when colour and infrared both came from one survey: for good when that is the one every visit
// should read (imagery.js: the preferred survey), and for a week when it had truly failed and another answered. So a place looks the
// same when one comes back, as its finished tiles do (world/finished-tiles.js keeps those a week too), and no stand-in lasts longer.
// (rebelsmith-photo-1 was filled by a race of three servers, two of them an older survey, so it is dropped unread.)
// An answer that did not come (UNKNOWN: not the same as nothing there, null) is not asked for again for so long, ms.
export const UNKNOWN=undefined,RETRY=20000;
const WEEK=7*864e5,STORE='rebelsmith-photo-2',VISIT='rebelsmith-photo-visit-1',MISS='rebelsmith-photo-miss-2',KEEP=700;
let visit='';
export const currentVisit=()=>visit;
// The scout rereads a block after its large pixel arrays have been evicted. Keep
// recent compressed pairs, including answers Cache Storage could not accept.
const local=new Map();
function remember(url,pair,id) {
  if (id===visit) {
    if (local.size>=32) local.delete(local.keys().next().value);
    local.set(url,pair);
  }
  return pair;
}

// In a browser the lock spans workers. Without Web Locks (including node), at least
// serialize the scout's own competing prepare and block calls.
const waiting=new Map();
export async function locked(name,signal,work) {
  if (globalThis.navigator?.locks) return navigator.locks.request(name,{signal},work);
  signal.throwIfAborted();
  const previous=waiting.get(name);
  let release;
  const turn=new Promise(done=>{release=done;});
  waiting.set(name,turn);
  try {
    if (previous) await previous;
    signal.throwIfAborted();
    return await work();
  } finally {
    if (waiting.get(name)===turn) waiting.delete(name);
    release();
  }
}
// Opened once: in a busy worker every await waits for the work in hand, so a read takes as few of them as it can.
const handles=new Map();
const opened=name=>{
  if (!handles.has(name)) handles.set(name,(async()=>{try {return globalThis.caches?await caches.open(name):null;} catch {return null;}})());
  return handles.get(name);
};
const address=name=>`https://photo.invalid/${name}`,missOf=name=>address(`${visit}/${name}`);

// One Cache.put is the commit point for both bands. A cancelled write, eviction or prune
// can never expose a lone band. Old, separately stored bands are never read as a pair.
const match=async (store,url)=>(await opened(store))?.match(url).catch(()=>null);
export async function heldPair(name,id,preferred) {
  const url=address(`${id}/${name}`);
  if (local.has(url)) return local.get(url);
  // Another page may since have obtained the preferred pair. Our settled exception wins.
  const [exception,kept]=await Promise.all([match(VISIT,url),match(STORE,address(name))]);
  const held=exception ?? kept;
  if (!held) return null;
  const from=held.headers.get('x-from'),split=Number(held.headers.get('x-rgb')),length=Number(held.headers.get('x-length'));
  // sure: this is the photograph every visit should read here; no survey that ought to come first failed to answer.
  const sure=held.headers.get('x-sure')==='1' || from===preferred && split<length,at=Number(held.headers.get('x-at') ?? 0);
  if (exception && from==='none') return remember(url,{rgb:null,cir:null,sure,at},id);
  const old=Date.now()-Number(held.headers.get('x-at') ?? 0)>WEEK;
  if (!from || !(split>0 && split<=length) || (!exception && (split===length || from!==preferred && old))) return null;
  const body=await held.blob().catch(()=>null);
  if (body?.size!==length) return null;
  const part=(start,end)=>Object.assign(body.slice(start,end,'image/jpeg'),{from});
  return remember(url,{rgb:part(0,split),cir:split<length?part(split,length):null,stamp:held.headers.get('x-stamp'),sure,at},id);
}

/**
 * A complete pair lasts, one from another survey than the preferred for a week. Anything else, including a settled miss, belongs to one visit.
 * again: for a tile made again: what only stands in is asked for once more (fetchPair gets it), and given up for the right one alone.
 */
export async function agreedPair(name,preferred,fetchPair,signal,giveUp,{again=false}={}) {
  const id=visit,read=()=>heldPair(name,id,preferred),settled=pair=>pair && (pair.sure || !again || Date.now()-pair.at<RETRY);
  const found=await read();
  if (settled(found)) return found;
  return locked(`naip:${name}`,signal,async ()=>{
    const held=await read();
    if (settled(held)) return held;
    signal.throwIfAborted();
    let pair;
    try {pair=await fetchPair(held);} catch (error) {
      signal.throwIfAborted();
      if (!held && !giveUp(error)) throw error;
      // none: every survey answered, and has nothing here.
      pair=held?{...held,sure:Boolean(error.none)}:{rgb:null,cir:null,sure:Boolean(error.none)};
    }
    // Infrared that came after all is worth as much as a photograph where there was none: without it a lawn is told from asphalt by guess.
    if (held && !pair.sure && !(pair.rgb && !held.rgb) && !(pair.cir && !held.cir)) return remember(url0(id,name),{...held,at:Date.now()},id);
    pair.at=Date.now();
    const {rgb,cir}=pair,lasting=Boolean(rgb?.from) && cir?.from===rgb.from;
    const body=new Blob(cir?[rgb,cir]:rgb?[rgb]:[]);
    // The same service can publish a new flight at the same URL. Fingerprint the bytes once on write.
    if (rgb && globalThis.crypto?.subtle) {
      const hash=await crypto.subtle.digest('SHA-256',await body.arrayBuffer());
      pair.stamp=[...new Uint8Array(hash,0,12)].map(b=>b.toString(16).padStart(2,'0')).join('');
    }
    const headers={'x-from':rgb?.from ?? 'none','x-rgb':String(rgb?.size ?? 0),'x-length':String(body.size),'x-stamp':pair.stamp ?? '','x-at':String(pair.at),'x-sure':pair.sure?'1':'0'};
    const store=await opened(lasting?STORE:VISIT),url=url0(id,name);
    signal.throwIfAborted();
    const written=await store?.put(lasting?address(name):url,new Response(body,{headers})).then(()=>true,()=>false);
    // What stood in for it in this visit would be read before it.
    if (held && written && lasting) await (await opened(VISIT))?.delete(url).catch(()=>{});
    if (written && lasting && Math.random()<.04) await prune(store);
    return remember(url,pair,id);
  });
}

const url0=(id,name)=>address(`${id}/${name}`);

/** One file with no alternative: its blob, null where the service says it has nothing, or UNKNOWN while it does not answer. */
export async function agreedPhoto(name,fetchBlob,signal,giveUp=()=>false) {
  const url=address(name),miss=missOf(name);
  const [store,misses]=await Promise.all([opened(STORE),opened(MISS)]);
  const held=await store?.match(url).catch(()=>null);
  if (held) return held.blob();
  const missed=await misses?.match(miss).catch(()=>null);
  if (missed && missed.headers.get('x-none')==='1') return null;
  if (missed && Date.now()-Number(missed.headers.get('x-at'))<RETRY) return UNKNOWN;
  let blob=UNKNOWN;
  try {blob=await fetchBlob();} catch (error) {
    signal.throwIfAborted();
    if (!giveUp(error)) throw error;
  }
  signal.throwIfAborted();
  if (blob && store) {
    await store.put(url,new Response(blob)).catch(()=>{});
    if (Math.random()<.04) await prune(store);
  }
  if (!blob) await misses?.put(miss,new Response('',{headers:{'x-none':blob===null?'1':'0','x-at':String(Date.now())}})).catch(()=>{});
  return blob;
}

/**
 * A picture made of the mosaic (its tiles are kept, so it is the same bytes each time it is made), null where the mosaic has none, or
 * UNKNOWN while it does not answer: settled for every worker at once, and asked again after a while. Had, a failure is thrown to be
 * tried again, never taken for an answer.
 */
export async function agreedMosaic(name,make,signal) {
  const url=missOf(`mosaic/${name}`),misses=await opened(MISS),read=async ()=>(await misses?.match(url).catch(()=>null))?.headers.get('x-had') ?? null;
  const known=await read(),wait=v=>v?.startsWith('?') && Date.now()-Number(v.slice(1))<RETRY;
  if (known==='0') return null;
  if (wait(known)) return UNKNOWN;
  if (known==='1') return make();
  return locked(`mosaic:${url}`,signal,async ()=>{
    const now=await read();
    if (now==='0') return null;
    if (wait(now)) return UNKNOWN;
    let out=UNKNOWN;
    try {out=await make();} catch (error) {
      signal.throwIfAborted();
      if (now==='1') throw error;
      if (error.none) out=null;
    }
    if (now!=='1') await misses?.put(url,new Response('',{headers:{'x-had':out?'1':out===null?'0':`?${Date.now()}`}})).catch(()=>{});
    return out;
  });
}

// Only the scout sweeps old visit records. A shared lock marks a live page so another tab
// cannot erase its exceptions. Worker termination also releases the lock on page close.
let leave;
export async function setVisit(id,cleanup=true) {
  const own=String(id ?? '');
  if (visit!==own) local.clear();
  visit=own;
  if (!cleanup) return;
  leave?.();
  const locks=globalThis.navigator?.locks;
  if (locks?.query) {
    const staying=new Promise(done=>{leave=done;});
    locks.request(`photo-visit:${own}`,{mode:'shared'},()=>staying).catch(()=>{});
  }
  for (const old of ['rebelsmith-photo-miss-1','rebelsmith-photo-1']) globalThis.caches?.delete(old).catch(()=>{});
  for (const records of await Promise.all([opened(MISS),opened(VISIT)])) {
    const keys=await records?.keys().catch(()=>[]) ?? [];
    if (!keys.length || visit!==own) continue;
    const active=await locks?.query?.().catch(()=>null);
    if (locks?.query && !active) continue;
    const live=new Set(active?.held.map(l=>l.name));
    for (const key of keys) {
      const other=key.url.slice(address('').length).split('/')[0];
      if (other!==own && !live.has(`photo-visit:${other}`)) await records.delete(key).catch(()=>{});
    }
  }
}

async function prune(store) {
  const keys=await store.keys().catch(()=>[]);
  for (const old of keys.slice(0,Math.max(0,keys.length-KEEP))) await store.delete(old).catch(()=>{});
}
