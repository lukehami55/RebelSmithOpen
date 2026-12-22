import {DiskLRU} from '../data/disk-lru.js';

// Charge queued transfers and active transactions to their sending worker.
export const WRITE_BUDGET=40e6;
// Room for a few addresses. What is kept in passing, at speed, costs the frame a copy of the tile, so it stops far sooner.
export const tiles=new DiskLRU('rebelsmith-tiles',{bytes:1e9,count:320,spare:384e6});
const clients=new Set();
// The tiles about the last address opened: whatever a long drive brings, they are the last to be let go.
let home=null;

// Never more than a third of what the browser has for this site, which in a private window or on a full disk can be little. Tiles
// of another generator can never be read again: they make room first.
let ready=null;
const prepare=(db,version)=>ready??=(async()=>{
  const {quota}=await navigator.storage?.estimate?.().catch(()=>({})) ?? {};
  if (quota>0) tiles.bytes=Math.min(tiles.bytes,Math.floor(quota/3));
  const own=JSON.stringify([version]).slice(0,-1);
  await tiles.sweep(db,key=>String(key).startsWith(own));
})();

export async function serveWrites(port,version='') {
  const db=await tiles.open();
  if (!db) {port.close();return;}
  await prepare(db,version);
  // Start reading the port only after sending the initial keys. Otherwise
  // a late snapshot could erase the notification for the first save.
  const keys=await new Promise(resolve=>{
    const request=db.transaction('data').objectStore('data').getAllKeys();
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>resolve(null);
  }).catch(()=>null);
  if (keys) port.postMessage({keys});
  clients.add(port);
  port.onmessage=({data:{key,size,saved,packet,spare,about}})=>{
    if (about) {home=new Set(about);return;}
    const settled=ok=>{
      port.postMessage({done:size});
      if (spare && !ok) for (const client of clients) client.postMessage({full:true});
    };
    if (!tiles.put(db,key,{saved,packet},size,{settled,spare,keep:home})) {settled(false);return;}
    for (const client of clients) client.postMessage({key});
  };
}
