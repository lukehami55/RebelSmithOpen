// Default finishes. An explicit list (or ?roadlook=none) isolates them for comparisons.
// The page reads its own address; tile workers are told at reset (world/world.js) and set it here.
let set=null;
function read() {
  if (set) return set;
  const page=typeof document!=='undefined'?new URLSearchParams(globalThis.location?.search ?? '').get('roadlook'):null;
  set=new Set(String((globalThis.__roadlook ?? page) || 'islands,wear').split(',').filter(Boolean));
  return set;
}
export const roadLook=key=>{const s=read();return s.has(key) || s.has('all');};
export function setRoadLook(value) {globalThis.__roadlook=value ?? '';set=null;}
export const roadLookParam=()=>typeof document!=='undefined'?new URLSearchParams(globalThis.location?.search ?? '').get('roadlook') ?? '':'';
