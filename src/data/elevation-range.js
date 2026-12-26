import {abortableDelay} from './requests.js';
import {netFetch,RANK} from './net.js';

const maximumRange=8*1024*1024;
const retryStatuses=new Set([408,429,500,502,503,504]);

class ElevationReadError extends Error {
  constructor(message,retryAfter=null) {
    super(message);
    this.retryAfter=retryAfter;
  }
}

function delayFrom(header) {
  if (!header) return 160;
  const seconds=Number(header);
  const delay=Number.isFinite(seconds) ? seconds*1000 : Date.parse(header)-Date.now();
  return Number.isFinite(delay) && delay<=600 ? Math.max(160,delay) : null;
}

export async function elevationRange(url,headers,signal,count,geo=null) {
  const range=new Headers(headers).get('range');
  const requested=range?.match(/^bytes=(\d+)-(\d+)$/);
  if (!requested) throw new Error('Expected a single bounded 3DEP byte range');
  const start=Number(requested[1]),end=Number(requested[2]);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end<start || end-start+1>maximumRange) {
    throw new Error('3DEP byte range exceeds its read limit');
  }

  return retryElevation(signal,cache=>readRange(url,headers,signal,count,start,end,cache,geo));
}

async function retryElevation(signal,read) {
  signal.throwIfAborted();
  try {
    return await read('default');
  } catch (error) {
    signal.throwIfAborted();
    const retry=error instanceof ElevationReadError ? error.retryAfter : error instanceof TypeError ? 160 : null;
    if (retry===null) throw error;
    await abortableDelay(retry,signal);
    signal.throwIfAborted();
    return read('reload');
  }
}

/** context.fresh: what is kept of an earlier answer was no good. */
export async function elevationBytes(url,context,budget) {
  const {signal}=context;
  return retryElevation(signal,async cache=>{
    const response=await netFetch(url,{signal,cache:context.fresh?'reload':cache,limit:budget,geo:context.geo ?? null,rank:RANK.ground,keep:context.keep ?? false,whole:context.whole ?? false});
    if (!response.ok) {
      await response.body?.cancel();
      throw new ElevationReadError(`HTTP ${response.status}`,retryStatuses.has(response.status) ?
        delayFrom(response.headers.get('retry-after')) : null);
    }
    const bytes=await response.arrayBuffer();
    context.count('elevation',bytes.byteLength);
    return bytes;
  });
}

async function readRange(url,headers,signal,count,start,end,cache,geo) {
  signal.throwIfAborted();
  // Each request is for a particular byte range. The TIFF reader shares
  // open metadata, and a transient transport retry reads the range afresh.
  const response=await netFetch(url,{headers,signal,cache,limit:7000,geo,rank:RANK.ground,keep:true});
  const rangeHeader=response.headers.get('content-range');
  const served=rangeHeader?.match(/^bytes (\d+)-(\d+)\/(\d+)$/);
  let size=end-start+1;
  let error;
  if (response.status!==206) error=`3DEP range request returned HTTP ${response.status}`;
  if (!error && rangeHeader) {
    const servedEnd=served ? Math.min(end,Number(served[3])-1) : -1;
    if (!served || Number(served[1])!==start || Number(served[2])!==servedEnd || servedEnd<start) {
      error='3DEP returned a different byte range';
    } else {
      size=servedEnd-start+1;
    }
  }
  const declared=response.headers.get('content-length');
  if (!error && declared!==null && Number(declared)!==size) error='3DEP range length did not match the request';
  if (error) {
    await response.body?.cancel();
    const short=response.status===206 && error==='3DEP range length did not match the request' && Number(declared)<size;
    throw new ElevationReadError(error,retryStatuses.has(response.status) || short ?
      delayFrom(response.headers.get('retry-after')) : null);
  }

  // Browsers can omit Content-Range when S3 does not expose the header.
  // Check the received length before supplying data to the TIFF decoder.
  const bytes=await response.arrayBuffer();
  count('elevation',bytes.byteLength);
  if (bytes.byteLength!==size) throw new ElevationReadError('3DEP range body was incomplete',160);
  return {
    ok:response.ok,
    status:response.status,
    getHeader:name=>response.headers.get(name),
    getData:async()=>bytes,
  };
}

// One TIFF window may request many compressed tiles at once. Bound active
// range bodies across windows and discard queued work when its chunk leaves.
export function rangeReadQueue(limit=6) {
  const waiting=[];
  let active=0;
  function pump() {
    while (active<limit && waiting.length) {
      const {signal,read,cancel,resolve,reject}=waiting.shift();
      signal.removeEventListener('abort',cancel);
      active++;
      Promise.resolve().then(()=>{
        signal.throwIfAborted();
        return read();
      }).then(resolve,reject).finally(()=>{
        active--;
        pump();
      });
    }
  }
  return (signal,read)=>new Promise((resolve,reject)=>{
    signal.throwIfAborted();
    const job={signal,read,resolve,reject,cancel(){
      const index=waiting.indexOf(job);
      if (index!==-1) waiting.splice(index,1);
      reject(signal.reason);
    }};
    signal.addEventListener('abort',job.cancel,{once:true});
    waiting.push(job);
    pump();
  });
}
