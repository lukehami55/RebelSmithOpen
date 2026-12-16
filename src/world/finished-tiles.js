// Only complete worker packets cross visits. Use the exact local frame:
// meshes, controls and the surface index contain local coordinates.
import {DiskLRU} from '../data/disk-lru.js';
import {samePhotos} from '../data/imagery.js';

const VERSION=typeof __TILE_VERSION__==='string'?__TILE_VERSION__:'';
const WEEK=7*864e5;
const tiles=new DiskLRU('rebelsmith-tiles',{bytes:384e6,count:96,writing:40e6});

export function packetKey(version,release,origin,key,options) {
  const {centerLat,centerLon,mPerDegLat,mPerDegLon,band,tile0}=origin;
  return JSON.stringify([version,release,centerLat,centerLon,mPerDegLat,mPerDegLon,band,tile0,key,
    options.streets,options.roadlook,options.markets]);
}

export function completePacket(packet) {
  return !packet.staged && !packet.degraded.length && !packet.lacks.length &&
    !Object.keys(packet.meta.timing).some(k=>k.endsWith('Error')) &&
    packet.meta.surveys.photos.length>0 &&
    packet.meta.surveys.photos.every(b=>b.source==='naip' && b.stamp);
}

/** Start the database once, only on workers that make whole tiles. */
export async function lookup(map,origin,key,options) {
  if (!VERSION || options.canopyCheck || !globalThis.indexedDB) return {};
  const [db,release]=await Promise.all([tiles.open(),map.knownRelease()]);
  if (!db || !release) return {db};
  const record=await tiles.get(packetKey(VERSION,release,origin,key,options));
  if (record && Date.now()-record.saved<WEEK && await samePhotos(record.packet.meta.surveys.photos,origin)) {
    return {db,packet:record.packet};
  }
  return {db};
}

export function save(db,release,origin,options,packet,buffers) {
  if (!db || !release || !completePacket(packet)) return;
  // Budget the transferable buffers plus an allowance for the ordinary
  // objects. A count limit also bounds small packets rich in metadata.
  const size=buffers.reduce((n,b)=>n+b.byteLength,1e6);
  tiles.put(db,packetKey(VERSION,release,origin,packet.key,options),{saved:Date.now(),packet},size);
}
