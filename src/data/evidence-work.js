// A signal follows a read through the source APIs. Only the CPU pieces take a
// turn. Shared reads follow the most urgent *live* client, even after a turn
// or cancellation. No worker queue is needed by standalone readers and tools.
const scopes=new WeakMap();

export function scheduleEvidence(signal,turns,job) {
  scopes.set(signal,{turns,priority:()=>turns.priority(job),tile:()=>Boolean(job.tile)});
}

export function followEvidence(signal,parent) {
  const scope=scopes.get(parent);
  if (scope) scopes.set(signal,scope);
  return signal;
}

export function shareEvidence(signal,client) {
  const scope=scopes.get(client);
  if (!scope) {
    // Somebody without a place in the order (a patch of the far country) reads along: not a tile, so nobody else's wait is theirs.
    const readers=scopes.get(signal)?.readers,reader={priority:()=>Infinity,tile:()=>false};
    if (readers) {readers.add(reader);scopes.get(signal).turns.next?.();}
    return ()=>readers?.delete(reader);
  }
  if (!scopes.has(signal)) {
    const readers=new Set();
    scopes.set(signal,{turns:scope.turns,readers,priority() {
      let best=Infinity;
      for (const reader of readers) best=Math.min(best,reader.priority());
      return best;
    },tile:()=>[...readers].every(reader=>reader.tile())});
  }
  const {readers}=scopes.get(signal),reader={priority:()=>scope.priority(),tile:()=>scope.tile()};
  readers.add(reader);
  return ()=>readers.delete(reader);
}

let under=0;
/** Is any reading of what has come under way in this worker, or in line for its turn? */
export const computing=()=>under>0;
/** idle: it may lie for as long as others are waited for (turns.js). Never what is done while something is held that others may want too
 *  (a lock, a place in a line). */
export async function compute(signal,work,{idle=false}={}) {
  const scope=scopes.get(signal);
  if (!scope) return work();
  const {turns,priority,tile}=scope,job={signal,priority,tile:idle?tile:null};
  under++;
  try {
    await turns.take(job);
    signal.throwIfAborted();
    return await work(()=>turns.pause(job));
  } finally {under--;turns.give(job);}
}
