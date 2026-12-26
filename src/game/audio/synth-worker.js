// Renders the engine and every one-shot away from the frame. In: {rate, kinds:[name]}; out: {key, data} each.
import {engineSet,oneShot,stepKind} from './synth.js';

self.onmessage=({data:{rate,kinds}})=>{
  for (const [key,data] of engineSet(rate)) postMessage({key,data},[data.buffer]);
  for (const kind of kinds) for (let variant=0;variant<(stepKind(kind)?6:3);variant++) {
    const data=oneShot(kind,rate,variant);
    postMessage({key:kind+variant,data},[data.buffer]);
  }
};
