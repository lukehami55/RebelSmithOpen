// Renders the engine and every one-shot away from the frame. In: {rate, kinds:[name]}, or {rate, loops:[name]} for the few it starts with; out: {key, data} each, and {done:true} after the one-shots, its last work.
import {LOOPS,engineSet,oneShot,stepKind} from './synth.js';

self.onmessage=({data:{rate,kinds,loops}})=>{
  for (const key of loops ?? []) {const data=LOOPS[key](rate);postMessage({key,data},[data.buffer]);}
  if (!kinds) return;
  for (const [key,data] of engineSet(rate)) postMessage({key,data},[data.buffer]);
  for (const kind of kinds) for (let variant=0;variant<(stepKind(kind)?6:3);variant++) {
    const data=oneShot(kind,rate,variant);
    postMessage({key:kind+variant,data},[data.buffer]);
  }
  postMessage({done:true});
};
