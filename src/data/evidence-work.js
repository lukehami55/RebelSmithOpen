// A signal follows a read through the source APIs. Only the CPU pieces take a
// turn. Shared reads follow the most urgent *live* client, even after a turn
// or cancellation. No worker queue is needed by standalone readers and tools.
const scopes=new WeakMap();

export function scheduleEvidence(signal,turns,job) {
  scopes.set(signal,{turns,priority:()=>turns.priority(job)});
}

export function followEvidence(signal,parent) {
  const scope=scopes.get(parent);
  if (scope) scopes.set(signal,scope);
  return signal;
}

export function shareEvidence(signal,client) {
  const scope=scopes.get(client);
  if (!scope) return;
  if (!scopes.has(signal)) {
    const readers=new Set();
    scopes.set(signal,{turns:scope.turns,readers,priority() {
      let best=Infinity;
      for (const reader of readers) best=Math.min(best,reader());
      return best;
    }});
  }
  const {readers}=scopes.get(signal),priority=()=>scope.priority();
  readers.add(priority);
  return ()=>readers.delete(priority);
}

let under=0;
/** Is any reading of what has come under way in this worker, or in line for its turn? */
export const computing=()=>under>0;
export async function compute(signal,work) {
  const scope=scopes.get(signal);
  if (!scope) return work();
  const {turns,priority}=scope,job={signal,priority};
  under++;
  try {
    await turns.take(job);
    signal.throwIfAborted();
    return await work(()=>turns.pause(job));
  } finally {under--;turns.give(job);}
}
