import {DiskLRU} from '../data/disk-lru.js';

// All tile workers share one writer and its outstanding transaction budget.
export const tiles=new DiskLRU('rebelsmith-tiles',{bytes:384e6,count:96,writing:40e6});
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
  port.onmessage=({data:{key,size,saved,packet}})=>{
    const accepted=tiles.put(db,key,{saved,packet},size);
    for (const client of clients) {
      if (accepted || client===port) client.postMessage({done:client===port,key:accepted?key:null});
    }
  };
}
