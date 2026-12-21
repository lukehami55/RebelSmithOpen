// What play changes in a tile is changed where it lies: triangles folded up, rows hidden, trees taken out of their tiers. While a
// journal is open each of those places first notes how to put it back, so that a game can give the town back as it was without
// making it again. Closed (always, unless a game asks: game/destruction/undo.js), nothing is noted and nothing is kept.
let log=null;

/** Is anything being noted? Asked before the trouble of taking a copy. */
export const noting=()=>log!==null;
/** how: {packet?, kind?, run()}: what to send to the card again, and the putting back itself. */
export const note=how=>{log?.push(how);};
/** Opens the journal and returns it; null closes it. */
export function openJournal(on=true) {log=on?[]:null;return log;}

/** Triangles of a packet about to be folded up, as [triangle, corner, corner] numbers. */
export function noteTriangles(packet,triangles) {
  if (!log) return;
  const ix=packet.index,kept=new Uint32Array(triangles.length*3);
  let n=0;
  for (const t of triangles) {kept[n++]=t;kept[n++]=ix[t*3+1];kept[n++]=ix[t*3+2];}
  log.push({packet,run() {for (let i=0;i<n;i+=3) {const q=kept[i]*3;ix[q+1]=kept[i+1];ix[q+2]=kept[i+2];}}});
}
