import {DiskLRU} from '../data/disk-lru.js';

// Charge queued transfers and active transactions to their sending worker.
export const WRITE_BUDGET=40e6;
export const tiles=new DiskLRU('rebelsmith-tiles',{bytes:384e6,count:96});
const clients=new Set();

export async function serveWrites(port) {
  const db=await tiles.open();
  if (!db) {port.close();return;}
  // Start reading the port only after sending the initial keys. Otherwise
  // a late snapshot could erase the notification for the first save.
  const keys=await new Promise(resolve=>{
    const request=db.transaction('data').objectStore('data').getAllKeys();
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>resolve(null);
  }).catch(()=>null);
  if (keys) port.postMessage({keys});
  clients.add(port);
  port.onmessage=({data:{key,size,saved,packet,spare}})=>{
    const settled=ok=>{
      port.postMessage({done:size});
      if (spare && !ok) for (const client of clients) client.postMessage({full:true});
    };
    if (!tiles.put(db,key,{saved,packet},size,{settled,spare})) {settled(false);return;}
    for (const client of clients) client.postMessage({key});
  };
}
