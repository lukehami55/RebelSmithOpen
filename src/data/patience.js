// How long a source may keep a tile waiting. Only the waiting counts: while this worker is at work on what has come, or that work
// stands in line behind other tiles, the clock stands still. A busy machine is no silence of the service, and what was half read
// when a plain time limit ran out was thrown away.
import {computing,followEvidence} from './evidence-work.js';

const TICK=500;
/** A signal like `signal` that also fires after `ms` of waiting (or `most` in all). Call .done() when finished. */
export function patient(signal,ms,{most=ms*3,busy=computing,every=(f,t)=>setInterval(f,t),stop=clearInterval}={}) {
  const controller=new AbortController();
  let waited=0,all=0;
  // Counted by ticks, not by the clock: a thread that was held up hears its ticks late, and that was not waiting either.
  const timer=every(()=>{
    all+=TICK;
    if (!busy()) waited+=TICK;
    if (waited>=ms || all>=most) {stop(timer);controller.abort(new DOMException('The source did not answer in time','TimeoutError'));}
  },TICK);
  timer?.unref?.();
  return {signal:followEvidence(AbortSignal.any([signal,controller.signal]),signal),done() {stop(timer);}};
}
