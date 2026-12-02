import {abortableDelay} from './requests.js';

const complete=record=>!record.heights.includes(NaN);
const empty=length=>({heights:new Float32Array(length).fill(NaN),used:[],errors:[]});

export async function chooseElevation(length,parent,readFine,readCoarse,{coarseDelay=1100,fineWindow=6000}={}) {
  parent.throwIfAborted();
  const controller=new AbortController();
  const signal=AbortSignal.any([parent,controller.signal]);
  const started=performance.now(), fine=empty(length), coarse=empty(length);
  let fineDone=false;
  const fineWork=Promise.resolve().then(()=>readFine(fine,signal)).then(()=>{fineDone=true;});
  const coarseWork=(async()=>{
    await Promise.race([fineWork,abortableDelay(coarseDelay,signal)]);
    if (!complete(fine)) await readCoarse(coarse,signal);
  })();

  try {
    const first=await Promise.race([fineWork.then(()=>fine),coarseWork.then(()=>coarse)]);
    parent.throwIfAborted();
    if (fineDone && complete(fine)) return fine;
    if (first===fine) await coarseWork;
    else if (complete(coarse)) {
      const remaining=fineWindow-(performance.now()-started);
      if (!fineDone && remaining>0) await Promise.race([fineWork,abortableDelay(remaining,signal)]);
    } else await fineWork;
    parent.throwIfAborted();

    if (!fineDone) {
      // A complete coarse survey can open the chunk. Keep the unfinished
      // fine buffer private so a late read cannot change the chosen surface.
      coarse.errors.push('1 m detail exceeded the preference window for this chunk');
      return coarse;
    }
    let usedCoarse=false;
    for (let i=0;i<length;i++) {
      if (Number.isFinite(fine.heights[i]) || !Number.isFinite(coarse.heights[i])) continue;
      fine.heights[i]=coarse.heights[i];
      usedCoarse=true;
    }
    if (usedCoarse) fine.used.push(...coarse.used);
    fine.errors.push(...coarse.errors);
    return fine;
  } finally {
    controller.abort();
  }
}
