// Grows individuals off the main thread: {id, form, variant, bush} in, packed corners out.
import {extentOf,growModel,pack} from './model.js';
import {BUSH_QUADS,growBush} from './bushes.js';

export function grown({form,variant,bush,crowns}) {
  const {quads,foot}=bush?growBush(form,variant):growModel(form,variant,crowns),{data,ranks,count}=bush?pack(quads,BUSH_QUADS):pack(quads);
  return {form,variant,data,ranks,count,foot,...extentOf(quads)};
}
if (typeof WorkerGlobalScope!=='undefined' && globalThis instanceof WorkerGlobalScope) globalThis.onmessage=({data})=>{
  const out=grown(data);
  postMessage({id:data.id,out},[out.data.buffer,out.ranks.buffer]);
};
