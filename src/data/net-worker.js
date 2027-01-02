// One worker talks to the services for all the others: see net.js.
import {NetQueue,byName,failed,laneOf,slowAfter} from './net-queue.js';

import {DiskLRU} from './disk-lru.js';
import {Keep} from './keep.js';

const ranges=new DiskLRU('rebelsmith-ranges',{bytes:256e6,count:2600,writing:24e6});
let store=null;
ranges.open().then(db=>{store=db;});
// The old Cache Storage entries had no byte or access accounting.
globalThis.caches?.delete('rebelsmith-ranges-1').catch(()=>{});
const jobs=new Map(); // key -> job under way
const clients=new Map(); // port -> Map(id -> {job,want})
const slots=new Map(); // generation slot -> current client port
const memory=new Keep('network bodies',{bytes:72e6,count:4096,of:entry=>entry.body.byteLength});
const stats={asked:0,sent:0,shared:0,memory:0,stored:0,bytes:0,failed:0,dropped:0,rested:0,hosts:{}};
// Every request's life for the tools, once one has asked (type 'log'): [host, path, geo, queued, sent, ended, bytes, outcome], epoch ms.
const log=[],clock=()=>Math.round(performance.timeOrigin+performance.now());
// Put on the log once it has ended, retried or been given up, so the tools read whole lives.
const logged=(job,outcome,bytes=0)=>{if (!job.log) return;job.log[5]=clock();job.log[6]=bytes;job.log[7]=outcome;if (log.length<4000) log.push(job.log);job.log=null;};
let logging=false;

const queue=new NetQueue(send,{refuse(job) {stats.rested++;finish(job,{error:`${job.host} is not answering`});}});
function remember(key,entry) {
  if (entry.body.byteLength<=12e6) memory.set(key,entry);
}

function answer(want,entry) {
  clients.get(want.port)?.delete(want.id);
  if (entry.error) {want.port.postMessage({id:want.id,error:entry.error});return;}
  const body=entry.body.slice(0);
  want.port.postMessage({id:want.id,status:entry.status,headers:entry.headers,body},[body]);
}
function finish(job,entry) {
  if (jobs.get(job.key)===job) jobs.delete(job.key);
  for (const want of job.wants) answer(want,entry);
  job.wants.length=0;
}

// A refusal or a dropped line is asked again here, a little later each time, so that no caller has to take it for an answer.
const TRIES=4,refused=status=>status>=500 || status===429 || status===408;
function again(job,most=TRIES) {
  job.tries=(job.tries ?? 0)+1;
  // Another service to ask is no reason to drop this one at the first slip: the other may be worse.
  if (job.tries>(job.elsewhere?Math.min(typeof job.elsewhere==='number'?3:2,most):most) || !job.wants.length || queue.lane(job.host).health.down(performance.now())) return false;
  job.sent=false;
  stats.again=(stats.again ?? 0)+1;
  setTimeout(()=>{
    if (job.wants.length) queue.add(job);
    else if (jobs.get(job.key)===job) jobs.delete(job.key);
  },300*2**job.tries*(.6+Math.random()*.8));
  return true;
}
/**
 * The answer to a job: {status, ok, headers, body}. One that a slow service owes for long is asked for once more beside the first
 * (NetQueue.twice): the first good answer is taken and the other let go. Both are the same service's to the same question.
 */
function bring(job,lane) {
  return new Promise((resolve,reject)=>{
    const stops=[],after=job.range?[]:slowAfter(job.host).filter(ms=>ms<job.limit),began=performance.now();
    let open=0,poor=null,timer=null;
    const end=(settle,value)=>{clearTimeout(timer);settle(value);for (const s of stops) s.abort();};
    const run=async cache=>{
      const stop=new AbortController();
      stops.push(stop);open++;
      try {
        const response=await fetch(byName(job.url,job.keep?job.range:'',job.tries),{signal:AbortSignal.any([job.controller.signal,stop.signal,AbortSignal.timeout(job.limit)]),headers:job.range?{range:job.range}:{},cache});
        if (response.ok) lane.spoke=performance.now();
        const got={status:response.status,ok:response.ok,headers:[...response.headers],body:await response.arrayBuffer()};
        open--;
        if (refused(got.status) && open) poor=got;
        else end(resolve,got);
      } catch (error) {if (!--open) poor?end(resolve,poor):end(reject,error);}
    };
    const again=()=>{
      if (!open) return;
      if (!queue.twice(job)) {timer=setTimeout(again,700);return;}
      stats.twice=(stats.twice ?? 0)+1;
      lane.second++;
      run('no-store').finally(()=>{lane.second--;});
      next();
    };
    const next=()=>{if (after.length) timer=setTimeout(again,Math.max(0,began+after.shift()-performance.now()));};
    next();
    // The browser keeps refusals too: whatever is asked again is asked of the service itself.
    run(job.range?'no-store':job.tries?'reload':job.cache ?? (job.keep?'force-cache':'default'));
  });
}
async function send(job) {
  const host=stats.hosts[job.host] ??={sent:0,ms:0,wait:0,failed:0},lane=queue.lane(job.host),began=performance.now();
  job.sent=true;job.sentAt=began;
  if (logging) job.log=[job.host,job.url.replace(/^https:\/\/[^/]+/,'').slice(0,400),job.geo,Math.round(performance.timeOrigin+job.at),clock(),0,0,''];
  for (const want of job.wants) want.port.postMessage({id:want.id,sent:true});
  host.sent++;stats.sent++;host.wait+=began-job.at;
  let entry;
  try {
    const response=await bring(job,lane),{body}=response;
    entry={status:response.status,headers:response.headers,body};
    stats.bytes+=body.byteLength;
    if (refused(response.status)) {
      host.error=`HTTP ${response.status}`;
      lane.breaker.bad(performance.now());lane.health.bad(performance.now(),began);host.failed++;stats.failed++;
      if (again(job)) {logged(job,`retry ${response.status}`,body.byteLength);queue.done(job);return;}
    } else {lane.breaker.ok();lane.health.ok(performance.now());}
    if (response.ok && (job.keep || job.range || job.whole)) {
      remember(job.key,entry);
      if (job.range && job.keep) ranges.put(store,job.key,entry,body.byteLength);
    }
  } catch (error) {
    if (job.controller.signal.aborted) {logged(job,'aborted');queue.done(job);if (jobs.get(job.key)===job) jobs.delete(job.key);return;}
    if (failed(error,job.limit)) {lane.breaker.bad(performance.now());lane.health.bad(performance.now(),began);}
    host.error=`${error.name} ${error.message}`;
    host.failed++;stats.failed++;
    if (again(job,error.name==='TimeoutError'?1:TRIES)) {logged(job,`retry ${error.name}`);queue.done(job);return;}
    entry={error:error.name==='TimeoutError'?'TimeoutError':String(error.message ?? error)};
  }
  host.ms+=performance.now()-began;
  logged(job,entry.error ?? entry.status,entry.body?.byteLength ?? 0);
  queue.done(job,entry.body?.byteLength,performance.now()-began);
  finish(job,entry);
}

// Who is already waiting for an answer when a service turns out to be down is told too. The request itself goes on: its answer would be news.
setInterval(()=>{
  const now=performance.now();
  for (const job of jobs.values()) if (job.sent && job.wants.length && now-job.sentAt>9000 && queue.lane(job.host).health.down(now)) finish(job,{error:`${job.host} is not answering`});
  for (const lane of queue.lanes.values()) if (lane.waiting.length && lane.health.down(now)) queue.pump(lane);
},1000);

async function ask(port,{id,url,range,geo,rank,limit,keep,cache,whole,elsewhere}) {
  stats.asked++;
  const want={port,id,geo,rank},key=range?`${url}|${range}`:url,mine=clients.get(port);
  if (cache!=='reload') {
    const kept=memory.get(key);
    if (kept) {
      stats.memory++;
      answer(want,kept);
      return;
    }
  }
  let job=jobs.get(key);
  if (job) stats.shared++;
  else {
    job={key,url,range,host:laneOf(url),limit,keep,cache,whole,elsewhere,geo,wants:[],controller:new AbortController(),sent:false};
    jobs.set(key,job);
    job.wants.push(want);
    mine.set(id,{job,want});
    if (keep && range && cache!=='reload') {
      const entry=await ranges.get(key);
      if (entry) {
        stats.stored++;
        remember(key,entry);
        finish(job,entry);
        return;
      }
      // Everyone who wanted it may have gone meanwhile.
      if (!job.wants.length) {if (jobs.get(key)===job) jobs.delete(key);return;}
    }
    queue.add(job);
    job.queued=true;
    return;
  }
  job.wants.push(want);
  mine.set(id,{job,want});
  if (job.sent) port.postMessage({id,sent:true});
}
/** See netSpoke: answered a moment later, when what has already come in is read. */
function spoke(port,{id,spoke:url}) {
  setTimeout(()=>port.postMessage({id,ago:performance.now()-(queue.lane(laneOf(url)).spoke ?? -Infinity)}),100);
}
function cancel(port,id) {
  const mine=clients.get(port),entry=mine?.get(id);
  if (!entry) return;
  mine.delete(id);
  const {job,want}=entry,i=job.wants.indexOf(want);
  if (i>=0) job.wants.splice(i,1);
  if (job.wants.length) return;
  if (queue.drop(job)) {stats.dropped++;if (jobs.get(job.key)===job) jobs.delete(job.key);return;}
  // Before the player is in, what they will see first is still being found out: a photograph half way here is kept rather than asked for
  // anew a moment later.
  if (job.sent && queue.keeps(job)) {job.whole=true;return;}
  // What cannot change is finished and kept: it is nearly always wanted again on the way back.
  if (job.sent && !job.keep && !job.whole) {if (jobs.get(job.key)===job) jobs.delete(job.key);job.controller.abort();}
}

self.onmessage=({data})=>{
  if (data.type==='client') {
    if (data.slot!==undefined) {
      const old=slots.get(data.slot);
      if (old) {
        old.onmessage=null;
        old.close();
        for (const id of clients.get(old).keys()) cancel(old,id);
        clients.delete(old);
      }
      slots.set(data.slot,data.port);
    }
    clients.set(data.port,new Map());
    data.port.onmessage=event=>{if (event.data.hint) queue.hint(event.data.hint,event.data.forGeo);else if (event.data.spoke) spoke(data.port,event.data);else if (event.data.cancel) cancel(data.port,event.data.cancel);else ask(data.port,event.data);};
  } else if (data.type==='player') queue.tell(data.player);
  else if (data.type==='open') {
    for (const job of jobs.values()) if (!job.wants.length) job.controller.abort();
    queue.hints.clear();
    queue.origin=data.origin;queue.tell({x:0,z:0,vx:0,vz:0});
    for (const lane of queue.lanes.values()) {lane.breaker.ok();lane.health.ok(performance.now());}
  } else if (data.type==='log') {logging=true;postMessage({type:'log',log:log.splice(0)});}
  else if (data.type==='stats') postMessage({...stats,idle:queue.idle,down:[...queue.lanes].filter(([,l])=>l.health.down(performance.now())).map(([host])=>host),waiting:[...queue.lanes].map(([host,l])=>[host,l.waiting.length,l.active,Math.round(Math.max(0,l.breaker.until-performance.now()))]),memoryBytes:memory.bytes,writingBytes:ranges.pending});
};
