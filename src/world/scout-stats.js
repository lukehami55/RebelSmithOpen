// The scout's load, for tools (world.scoutLoad, also world.stats().scout): how busy its one thread is and how many asks from the tile workers wait on it.
// Counting only: nothing here changes what is asked or answered. Busy time is read from a 20 ms timer's lateness (a thread at work
// cannot run it), so it is close for the long jobs that matter (photo decodes, the laser survey, crowns) and misses short ones.

export const KINDS=['photos','lidar','crowns'];

export function createScoutStats({now=()=>performance.now()}={}) {
  const open=Object.fromEntries(KINDS.map(k=>[k,new Set()]));
  const s={busy:0,asked:Object.fromEntries(KINDS.map(k=>[k,0])),most:Object.fromEntries(KINDS.map(k=>[k,0])),samples:[],since:now()};
  return {
    open,
    /** A serving port (servePhotos / serveLidar / serveCanopy) seen through: asks counted as they come, answers and cancels as they go. */
    watch(kind,port) {
      const list=open[kind];
      return {
        postMessage(message,transfer) {if (message?.id!==undefined) list.delete(message.id);port.postMessage(message,transfer);},
        set onmessage(handler) {
          port.onmessage=event=>{
            const d=event.data;
            if (d?.cancel!==undefined) list.delete(d.cancel);
            else if (d?.id!==undefined) {list.add(d.id);s.asked[kind]++;s.most[kind]=Math.max(s.most[kind],list.size);}
            return handler(event);
          };
        },
      };
    },
    /** Lateness of a timer due `due` ms after `from`, fired at `at`: time the thread was at work. */
    late(from,due,at) {const l=at-from-due;if (l>2) s.busy+=l;},
    /** One reading: cumulative busy ms, asks waiting by kind, and a short history (one entry a call, at most `keep`). */
    read(keep=600) {
      const t=now(),waiting=Object.fromEntries(KINDS.map(k=>[k,open[k].size])),total=KINDS.reduce((n,k)=>n+open[k].size,0);
      s.samples.push([Math.round(t),Math.round(s.busy),total]);
      if (s.samples.length>keep) s.samples.shift();
      return {at:Math.round(t),seconds:+((t-s.since)/1000).toFixed(1),busyMs:Math.round(s.busy),waiting,asked:{...s.asked},mostWaiting:{...s.most},samples:s.samples.slice()};
    },
  };
}

/** In the scout: a 20 ms lateness timer, and a reading posted every second. Started once, by the first serving port. */
export function startScoutStats(stats,post,{tick=20,every=1000}={}) {
  let last=performance.now(),sent=last;
  const step=()=>{
    const at=performance.now();
    stats.late(last,tick,at);
    last=at;
    if (at-sent>=every) {sent=at;post(stats.read());}
    setTimeout(step,tick);
  };
  setTimeout(step,tick);
}
