// The approach is worked out beside the page, so the map under the pin stays smooth.
let worker=null,connected=null,serial=0;

/** from: where the player wants it to start, or null. -> {path:[[lat,lon],...], length, from}. net: the world's own line to the services, once there is one. */
export function askApproach(place,signal,net=null,from=null) {
  signal.throwIfAborted();
  worker ??= new Worker(new URL('./approach-worker.js',import.meta.url),{type:'module'});
  if (net && connected!==net) {
    const line=new MessageChannel();
    net.postMessage({type:'client',port:line.port1},[line.port1]);
    worker.postMessage({type:'net',port:line.port2},[line.port2]);
    connected=net;
  }
  const id=++serial,job=worker;
  return new Promise((resolve,reject)=>{
    const done=f=>v=>{job.removeEventListener('message',reply);job.removeEventListener('error',failed);signal.removeEventListener('abort',cancel);f(v);};
    const ok=done(resolve),no=done(reject);
    function reply({data}) {if (data.id===id) {if (data.error) no(new Error(data.error));else ok(data.found);}}
    function failed() {job.terminate();worker=null;connected=null;no(new Error('The map could not open. Reload and try again.'));}
    function cancel() {job.postMessage({type:'cancel',id});no(signal.reason);}
    job.addEventListener('message',reply);job.addEventListener('error',failed);signal.addEventListener('abort',cancel,{once:true});
    job.postMessage({type:'plan',id,place,from});
  });
}
