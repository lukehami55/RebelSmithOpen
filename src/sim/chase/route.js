// Metres along the chosen road. Keep its exact stations for time and distance;
// soften the centre and heading through junctions over roughly one truck length.
// lead, tail: the first metres of it lie before the start, the last ones past the finish. run: what lies between.
export function routeFrom(path) {
  const last=path.length-1,stations=new Float64Array(path.length);
  // Prefix integrals of the piecewise linear coordinates. The moving average
  // has a continuous tangent even when the surveyed street turns 90 degrees.
  const areaX=new Float64Array(path.length),areaZ=new Float64Array(path.length);
  for (let i=1;i<=last;i++) {
    const a=path[i-1],b=path[i],d=Math.hypot(b.x-a.x,b.z-a.z);
    stations[i]=stations[i-1]+d;
    areaX[i]=areaX[i-1]+(a.x+b.x)*d/2;
    areaZ[i]=areaZ[i-1]+(a.z+b.z)*d/2;
  }
  const length=stations[last],lead=path[0]?.lead ?? 0,tail=path[last]?.tail ?? 0,run=length-lead-tail;
  if (!(run>=200)) throw new Error('Choose a longer chase. The road route must be at least 200 m.');
  function sample(s) {
    let lo=1,hi=last;
    while (lo<hi) {
      const mid=(lo+hi)>>1;
      if (stations[mid]<s) lo=mid+1;else hi=mid;
    }
    const a=path[lo-1],b=path[lo],d=s-stations[lo-1],t=d/(stations[lo]-stations[lo-1] || 1);
    const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
    return {x,z,road:b,prev:a,ax:areaX[lo-1]+(a.x+x)*d/2,az:areaZ[lo-1]+(a.z+z)*d/2};
  }
  return {length,lead,tail,run,at(distance) {
    const s=Math.max(0,Math.min(length,distance)),p=sample(s);
    const r=Math.min(s,length-s,5.5),a=r>.01?sample(s-r):p.prev,b=r>.01?sample(s+r):p.road;
    const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),{width,oneway,bridge}=p.road;
    const x=r>.01?(b.ax-a.ax)/(2*r):p.x,z=r>.01?(b.az-a.az)/(2*r):p.z;
    return {x,z,dx:l?dx/l:1,dz:l?dz/l:0,width,oneway,bridge};
  }};
}

// Keep tile decoding and path finding off the loading screen's animation thread.
let worker,connected=null,nextId=0;
function requestPath(start,target,signal,net) {
  if (!worker) {
    worker=new Worker(new URL('./route-worker.js',import.meta.url),{type:'module'});
    connected=null;
  }
  if (net && connected!==net) {
    const line=new MessageChannel();
    net.postMessage({type:'client',port:line.port1},[line.port1]);
    worker.postMessage({type:'net',port:line.port2},[line.port2]);
    connected=net;
  }
  const id=++nextId,job=worker;
  return new Promise((resolve,reject)=>{
    function done() {
      job.removeEventListener('message',reply);
      job.removeEventListener('error',failed);
      signal.removeEventListener('abort',cancel);
    }
    function reply({data}) {
      if (data.id!==id) return;
      done();
      if (data.error) reject(new Error(data.error));else resolve(data.path);
    }
    function failed() {
      done();job.terminate();worker=null;
      reject(new Error('The street map could not open. Reload and try again.'));
    }
    function cancel() {
      done();job.postMessage({type:'cancel',id});reject(signal.reason);
    }
    job.addEventListener('message',reply);
    job.addEventListener('error',failed);
    signal.addEventListener('abort',cancel,{once:true});
    job.postMessage({type:'plan',id,start,target});
  });
}

export async function planRoute({start,target,signal=new AbortController().signal,net}) {
  signal.throwIfAborted();
  const path=typeof Worker==='undefined'?
    await (await import('./route-planner.js')).loadPath(start,target,signal):
    await requestPath(start,target,signal,net);
  signal.throwIfAborted();
  return routeFrom(path);
}
