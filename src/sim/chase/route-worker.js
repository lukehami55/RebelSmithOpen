import {attachNet} from '../../data/net.js';
import {loadPath} from './route-planner.js';

const pending=new Map();
self.onmessage=async ({data})=>{
  const {type,id,start,target}=data;
  if (type==='net') return attachNet(data.port);
  if (type==='cancel') return pending.get(id)?.abort();
  const job=new AbortController();
  pending.set(id,job);
  try {
    const path=await loadPath(start,target,job.signal);
    postMessage({id,path});
  } catch (error) {
    if (!job.signal.aborted) postMessage({id,error:error.message});
  } finally {pending.delete(id);}
};
