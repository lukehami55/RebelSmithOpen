// A source that does not come in time. The tile is made without it, says so (tile.degraded) and is made again out of sight (world/mend.js); where it is
// no more than a detail it is stored as it stands meanwhile (world/finished-tiles.js). How long it is waited for is the source's matter; that the wait is counted in beats is common to all of them: a worker that
// comes back from a long piece of work hears its clock before the answer that lies waiting.
export const BEAT=500;
/** What `job` brings, or an error once enough(beats waited, is the answer there?, ms by the clock): asked at every beat, and before an answer is taken. To be asked when all else the tile needs is there. */
export async function inTime(job,signal,{enough,name}) {
  for (let beats=0,began=performance.now();;beats++) {
    let timer;
    const got=await Promise.race([job.then(value=>({value})),new Promise(done=>{timer=setTimeout(done,BEAT);})]);
    clearTimeout(timer);
    signal?.throwIfAborted();
    if (enough(beats,Boolean(got),performance.now()-began)) throw new Error(`${name}: no answer`);
    if (got) return got.value;
  }
}
