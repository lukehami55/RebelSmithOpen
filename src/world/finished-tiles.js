// Only complete worker packets cross visits. Use the exact local frame:
// meshes, controls and the surface index contain local coordinates.
import {patches,tiles,WRITE_BUDGET} from './tile-store.js';
import {samePhotos} from '../data/imagery.js';
import {VERSION} from './tile-version.js';
import {gapToBox} from './arrival.js';

const WEEK=7*864e5;
// The scheduler's default onset of fast travel.
const FAST=12;

export function packetKey(version,release,origin,key,options) {
  const {centerLat,centerLon,mPerDegLat,mPerDegLon,band,tile0}=origin;
  return JSON.stringify([version,release,centerLat,centerLon,mPerDegLat,mPerDegLon,band,tile0,key,
    options.streets,options.roadlook,options.markets,...(options.facades && key.includes(':')?['facades']:[])]);
}

/** Keys of the tiles within `reach` metres of the address, the ground a second visit loads. */
export function homeKeys(version,release,origin,{x,z},options,reach=1024) {
  const keys=[];
  for (let tz=Math.floor((z-reach)/256);tz<=Math.floor((z+reach)/256);tz++) for (let tx=Math.floor((x-reach)/256);tx<=Math.floor((x+reach)/256);tx++)
    if (gapToBox(x,z,[tx*256,tz*256,(tx+1)*256,(tz+1)*256])<=reach) keys.push(packetKey(version,release,origin,`${tx},${tz}`,options));
  return keys;
}

// Without these a tile is itself but for a detail (which bank is walled, how high a pond stands, what grows in rows on a field, where a road may be passed on). It is
// kept as it stood: a second visit has it at once and it is made again out of sight (mend.js), as on the first, where that visit would
// else wait until it is built anew.
const DETAILS=new Set(['1 m survey','water levels','crop labels','ground along the road']);
/** Nothing but such details missing? */
export const nearlyWhole=packet=>packet.degraded.every(name=>DETAILS.has(name));

export function completePacket(packet) {
  return !packet.staged && nearlyWhole(packet) && !packet.lacks.length &&
    !Object.keys(packet.meta.timing).some(k=>k.endsWith('Error')) &&
    packet.meta.surveys.photos.length>0 &&
    packet.meta.surveys.photos.every(b=>b.source==='naip' && b.stamp);
}

/** Far country for a game that looks from on high (facades) has windows in its walls. One without them stood as blank boxes; it is neither kept nor read back. */
const windowed=(patch,options)=>!options.facades || !patch.blocks?.some(b=>!b.face);

// A slow writer can lose cache opportunities but never holds up delivery.
// Count the original against the budget until its transaction settles.
export class PacketCache {
  pending=0;

  attach(port) {
    this.port=port;
    port.onmessage=({data:{keys,key,done,full}})=>{
      if (done) this.pending-=done;
      if (full) this.full=true;
      // A hint for misses only. Avoid queuing a new tile behind unrelated
      // read/write transactions. Evicted or aborted writes still miss on disk.
      if (keys) this.keys=new Set(keys);
      if (key && this.keys) {
        this.keys.add(key);
        if (this.keys.size>2*(tiles.count+patches.count)) this.keys=null; // fall back to normal reads on long trips
      }
    };
  }

  /** Start the database once, only on workers that make whole tiles. mend: only a tile that lacks nothing will do. */
  async lookup(map,origin,key,options,mend=false) {
    if (!VERSION || options.canopyCheck || !globalThis.indexedDB) return {};
    const [db,release]=await Promise.all([tiles.open(),map.knownRelease()]);
    if (!db || !release) return {db};
    const id=packetKey(VERSION,release,origin,key,options);
    if (this.keys && !this.keys.has(id)) return {db};
    const record=await tiles.get(id);
    // Made again, a tile is never read back as it was.
    if (record && Date.now()-record.saved<WEEK && !(mend && record.packet.degraded.length) && await samePhotos(record.packet.meta.surveys.photos,origin)) {
      return {db,packet:record.packet};
    }
    return {db};
  }

  /** A patch of far country as an earlier visit made it, or null. It is kept as a tile is: for one generator, release and frame, a week. */
  async patch(map,origin,key,options) {
    if (!VERSION || !globalThis.indexedDB) return null;
    const [db,release]=await Promise.all([patches.open(),map.knownRelease()]);
    if (!db || !release) return null;
    const id=packetKey(VERSION,release,origin,key,options);
    if (this.keys && !this.keys.has(id)) return null;
    const record=await patches.get(id);
    return record && Date.now()-record.saved<WEEK && windowed(record.packet,options)?record.packet:null;
  }
  /** Is it likely there? (a hint: nothing waits for the store to say so) */
  hasPatch(release,origin,key,options) {return Boolean(VERSION && release && this.keys?.has(packetKey(VERSION,release,origin,key,options)));}

  /** The page has it first; what is kept of it is the far country about a place, not along a drive. */
  deliverPatch(release,origin,options,message,buffers,player) {
    const {key,patch}=message,size=buffers.reduce((n,b)=>n+b.byteLength,1e5);
    if (!VERSION || !release || !this.port || !(patch.complete || patch.nearly) || Math.hypot(player.vx,player.vz)>=FAST || this.pending+size>WRITE_BUDGET) {postMessage(message,buffers);return;}
    postMessage(message);
    this.keepPatch(release,origin,options,key,patch,buffers,size);
  }
  /** For the next visit only: the page is not told. */
  keepPatch(release,origin,options,key,patch,buffers,size=buffers.reduce((n,b)=>n+b.byteLength,1e5)) {
    if (!VERSION || !release || !this.port || this.pending+size>WRITE_BUDGET || !windowed(patch,options)) return;
    try {
      this.port.postMessage({key:packetKey(VERSION,release,origin,key,options),size,saved:Date.now(),packet:patch,patch:true},buffers);
      this.pending+=size;
    } catch {this.port=null;}
  }

  deliver(db,release,origin,options,packet,buffers,player,schoolCells=[]) {
    // At speed, keep the beginning of a journey for the return trip only
    // while the sender is idle and the store has room. Never churn the LRU.
    const spare=Math.hypot(player.vx,player.vz)>=FAST;
    const size=buffers.reduce((n,b)=>n+b.byteLength,1e6);
    // For the tools: why it is not kept, or nothing.
    const why=!db?'no store or no school cell':!release?'no release':!this.port?'no writer':spare && (this.pending || this.full)?'at speed':!completePacket(packet)?'lacks something':
      this.pending+size>WRITE_BUDGET?'writer behind':'';
    if (packet.work) packet.work.unkept=why;
    if (why) {
      postMessage(packet,buffers);
      return;
    }

    // Only a cache candidate needs two owners. Give the page an independent
    // copy first (it can restore destroyed objects), then transfer the original
    // to the writer. No synchronous IndexedDB snapshot on a tile worker.
    postMessage(packet);
    try {
      const {home}=options;
      if (home && this.home!==home) {this.port.postMessage({about:homeKeys(VERSION,release,origin,home,options)});this.home=home;}
      const key=packetKey(VERSION,release,origin,packet.key,options);
      this.port.postMessage({key,size,saved:Date.now(),packet:{...packet,schoolCells},spare},buffers);
      this.pending+=size;
    } catch {
      // The tile is already delivered. Losing the cache must not fail it.
      this.port=null;
    }
  }
}
