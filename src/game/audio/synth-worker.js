// Renders every one-shot away from the frame. In: {rate, kinds:[name]}; out: {key, data} each.
import {oneShot} from './synth.js';

self.onmessage=({data:{rate,kinds}})=>{
  for (const kind of kinds) for (let variant=0;variant<3;variant++) {
    const data=oneShot(kind,rate,variant);
    postMessage({key:kind+variant,data},[data.buffer]);
  }
};
