// Grows individuals off the main thread: {id, form, variant} in, packed corners out.
import {extentOf,growModel,pack} from './model.js';

export function grown({form,variant}) {
  const {quads,foot}=growModel(form,variant),{data,ranks,count}=pack(quads);
  return {form,variant,data,ranks,count,foot,...extentOf(quads)};
}
if (typeof WorkerGlobalScope!=='undefined' && globalThis instanceof WorkerGlobalScope) globalThis.onmessage=({data})=>{
  const out=grown(data);
  postMessage({id:data.id,out},[out.data.buffer,out.ranks.buffer]);
};
