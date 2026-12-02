// One CPU-heavy geometry build at a time. Keep the queued payloads on the
// main side so leaving an area can remove them before copying any buffers.
export function createGeometryJobs(createWorker) {
  let pending=[],current=null,worker,failed;

  function finish(job,data) {
    Object.assign(job,{input:null,ready:true,data});
  }

  function start() {
    if (current || !pending.length) return;
    current=pending.shift();
    try {
      if (!worker) {
        const instance=createWorker();
        worker=instance;
        instance.onmessage=({data})=>{
          if (worker!==instance || !current) return;
          finish(current,data);
          current=null;
          start();
        };
        instance.onerror=event=>{
          if (worker!==instance) return;
          event.preventDefault?.();
          disable(event.message);
        };
        instance.onmessageerror=()=>{
          if (worker===instance) disable('Geometry worker returned an unreadable mesh');
        };
      }
      worker.postMessage(current.input);
      current.input=null;
    } catch (error) {
      disable(error.message);
    }
  }

  function disable(message) {
    failed=message || 'Geometry worker unavailable';
    worker?.terminate();
    worker=null;
    for (const job of [current,...pending]) if (job) finish(job,{error:failed});
    current=null;
    pending=[];
  }

  return {
    submit(owner,input) {
      const job={owner,input,ready:false,data:null};
      if (failed) finish(job,{error:failed});
      else {pending.push(job);start();}
      return job;
    },
    cancel(owner) {
      pending=pending.filter(job=>job.owner!==owner);
      if (current?.owner!==owner) return;
      // This worker holds no source caches. Stop a departed chunk's active
      // build so the destination can start its own job immediately.
      worker.terminate();
      worker=null;
      current=null;
      start();
    },
  };
}
