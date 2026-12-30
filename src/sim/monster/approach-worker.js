import {attachNet} from '../../data/net.js';
import {loadApproach} from './approach-source.js';

const pending=new Map();
self.onmessage=async ({data})=>{
  const {type,id,place,from}=data;
  if (type==='net') return attachNet(data.port);
  if (type==='cancel') return pending.get(id)?.abort();
  const job=new AbortController();
  pending.set(id,job);
  try {postMessage({id,found:await loadApproach(place,job.signal,from)});}
  catch (error) {if (!job.signal.aborted) postMessage({id,error:error.message});}
  finally {pending.delete(id);}
};
