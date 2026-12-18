import {shareEvidence} from './evidence-work.js';

// Share a bounded tile read while at least one nearby chunk needs it.
export async function sharedRead(pending,key,signal,read) {
  signal.throwIfAborted();
  let job=pending.get(key);
  if (!job) {
    const controller=new AbortController();
    job={controller,clients:0};
    pending.set(key,job);
    job.result=Promise.resolve().then(()=>read(controller.signal)).finally(()=>{
      if (pending.get(key)===job) pending.delete(key);
    });
    // Once every client has gone it is aborted and nobody awaits it: its refusal is expected, not an error to report.
    job.result.catch(()=>{});
  }
  const leave=shareEvidence(job.controller.signal,signal);
  job.clients++;
  let abort;
  const cancelled=new Promise((_,reject)=>{
    abort=()=>reject(signal.reason);
    signal.addEventListener('abort',abort,{once:true});
  });
  try {
    return await Promise.race([job.result,cancelled]);
  } finally {
    signal.removeEventListener('abort',abort);
    leave?.();
    job.clients--;
    if (!job.clients && pending.get(key)===job) {
      pending.delete(key);
      job.controller.abort();
    }
  }
}

export function abortableDelay(ms,signal) {
  signal.throwIfAborted();
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{
      signal.removeEventListener('abort',cancel);
      resolve();
    },ms);
    function cancel() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener('abort',cancel,{once:true});
  });
}
