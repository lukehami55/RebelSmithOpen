// What this worker decoded, for the tools (tools/look route timings): one key decoded by two workers is work done twice.
const log=[];
/** kind: 'photo' | 'mvt' | 'sheet' | 'laz' ...; key names the block, map tile, sheet or node; ms spent decoding. */
export function decoded(kind,key,ms) {if (log.length<4000) log.push([kind,key,Math.round(ms)]);}
export const drainDecodes=()=>log.splice(0);
