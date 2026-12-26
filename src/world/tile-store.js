import {DiskLRU} from '../data/disk-lru.js';

// Charge queued transfers and active transactions to their sending worker.
export const WRITE_BUDGET=40e6;
// Room for a few addresses. What is kept in passing, at speed, costs the frame a copy of the tile, so it stops far sooner.
export const tiles=new DiskLRU('rebelsmith-tiles',{bytes:1e9,count:320,spare:384e6});
// The far country about those addresses (gen/horizon.js): some eighty patches a place, 1 to 4 MB each.
export const patches=new DiskLRU('rebelsmith-far',{bytes:4e8,count:400});
const clients=new Set();
// The tiles about the last address opened: whatever a long drive brings, they are the last to be let go.
let home=null;

// Never more than a third of what the browser has for this site, which in a private window or on a full disk can be little. Tiles
// of another generator can never be read again: they make room first.
let ready=null;
const prepare=(db,far,version)=>ready??=(async()=>{
  const {quota}=await navigator.storage?.estimate?.().catch(()=>({})) ?? {};
  if (quota>0) {tiles.bytes=Math.min(tiles.bytes,Math.floor(quota/3));patches.bytes=Math.min(patches.bytes,Math.floor(quota/8));}
  const own=JSON.stringify([version]).slice(0,-1);
  await Promise.all([tiles.sweep(db,key=>String(key).startsWith(own)),far && patches.sweep(far,key=>String(key).startsWith(own))]);
})();

export async function serveWrites(port,version='') {
  const [db,far]=await Promise.all([tiles.open(),patches.open()]);
  if (!db) {port.close();return;}
  await prepare(db,far,version);
  // Start reading the port only after sending the initial keys. Otherwise
  // a late snapshot could erase the notification for the first save.
  const keysOf=db=>new Promise(resolve=>{
    const request=db.transaction('data').objectStore('data').getAllKeys();
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>resolve(null);
  }).catch(()=>null);
  const [keys,farKeys]=await Promise.all([keysOf(db),far?keysOf(far):[]]);
  if (keys && farKeys) port.postMessage({keys:[...keys,...farKeys]});
  clients.add(port);
  port.onmessage=({data:{key,size,saved,packet,spare,about,patch}})=>{
    if (about) {home=new Set(about);return;}
    const settled=ok=>{
      port.postMessage({done:size});
      if (spare && !ok) for (const client of clients) client.postMessage({full:true});
    };
    if (patch) {
      if (!patches.put(far,key,{saved,packet},size,{settled})) settled(false);
      else for (const client of clients) client.postMessage({key});
      return;
    }
    if (!tiles.put(db,key,{saved,packet},size,{settled,spare,keep:home})) {settled(false);return;}
    for (const client of clients) client.postMessage({key});
  };
}
