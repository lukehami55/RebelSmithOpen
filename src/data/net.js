// Requests to the survey services. Every worker asks through one network worker (net-worker.js), which
// sends what the player will reach first, sends nothing twice, and keeps what cannot change. Where no
// such worker is attached (tests, tools, the page itself) it is an ordinary fetch.
let port=null,next=0;
const waiting=new Map();

/** Worker side: the line to the network worker. */
export function attachNet(line) {
  // Another line in its place: what was asked over the old one will not be answered.
  for (const job of waiting.values()) job.reject(new TypeError('The network worker was replaced'));
  waiting.clear();
  port=line;
  port.onmessage=({data})=>{
    const job=waiting.get(data.id);
    if (!job) return;
    if (data.sent) {job.sent?.();return;}
    waiting.delete(data.id);
    if (data.ago!==undefined) {job.resolve(data.ago);return;}
    if (data.error) job.reject(data.error==='TimeoutError'?new DOMException('The service did not answer in time','TimeoutError'):new TypeError(data.error));
    else job.resolve(new Response(data.status===204 || data.status===304?null:data.body,{status:data.status,headers:data.headers}));
  };
}

/** Order among requests for the same ground: what a tile cannot start without comes first. */
export const RANK={ground:0,streets:0,photo:1,points:2,near:-12,far:14};

/**
 * Like fetch, with a place and a patience.
 *   geo    [west,south,east,north] degrees of the ground it is for; none means wanted at once
 *   rank   see RANK
 *   limit  ms allowed once it is sent: waiting in line is not the service's fault
 *   keep   true for addresses whose contents never change
 *   whole  true: once sent it is seen through and remembered, even if whoever asked has gone
 *   elsewhere  true: the caller has another service to ask, so it need not wait for this one to recover; a number: it had
 *              rather have this one, and waits so many ms of a rest before it asks the other
 *   sent() called when it leaves the line
 */
export function netFetch(url,{signal=null,headers=null,geo=null,rank=0,limit=15000,keep=false,cache,sent=null,whole=false,elsewhere=false}={}) {
  if (!port) {
    sent?.();
    const until=AbortSignal.any([AbortSignal.timeout(limit),...(signal?[signal]:[])]);
    return fetch(url,{signal:until,...(headers?{headers}:{}),...(cache?{cache}:{})});
  }
  if (signal?.aborted) return Promise.reject(signal.reason);
  const id=++next,range=headers?new Headers(headers).get('range') ?? '':'';
  return new Promise((resolve,reject)=>{
    const abort=()=>{
      if (!waiting.delete(id)) return;
      port.postMessage({cancel:id});
      reject(signal.reason);
    },done=f=>value=>{signal?.removeEventListener('abort',abort);f(value);};
    waiting.set(id,{sent,resolve:done(resolve),reject:done(reject)});
    signal?.addEventListener('abort',abort,{once:true});
    port.postMessage({id,url:String(url),range,geo,rank,limit,keep,cache,whole,elsewhere});
  });
}

/**
 * How long ago, ms, the service of `url` last began to answer anybody (Infinity: never), as the network worker knows it. Whatever had come for this worker before is
 * handed over first: a worker that was busy hears its answers late, and must not take that for a service's silence.
 */
export function netSpoke(url) {
  if (!port) return Promise.resolve(Infinity);
  const id=++next;
  return new Promise((resolve,reject)=>{waiting.set(id,{resolve,reject});port.postMessage({id,spoke:String(url)});}).catch(()=>Infinity);
}

/** Ground at `geo` is wanted for the sake of ground at `forGeo`: a street is read at its middle, which may lie far from its tile. */
export function netHint(geo,forGeo) {port?.postMessage({hint:geo,forGeo});}

/** Degrees box of a web map tile. */
export function tileGeo(z,x,y) {
  const n=2**z,lat=row=>Math.atan(Math.sinh(Math.PI*(1-2*row/n)))*180/Math.PI;
  return [x/n*360-180,lat(y+1),(x+1)/n*360-180,lat(y)];
}
