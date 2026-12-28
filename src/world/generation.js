import {SCHED_LIST} from './scheduler.js';
import {BEAT} from './turns.js';

// A slow survey can take many seconds. Time each request independently so
// another tile (or a scout stats message) can't hide one stuck request.
export const SILENCE=120000;
// A tile that is being built says so through its worker every BEAT (turns.js), also while it waits there for its turn: on a slow machine that can take
// minutes, and is no silence. A worker that has begun to beat and stops is lost, or in one piece of work longer than any ever seen (8 s at a
// fifth of the usual speed): it is given QUIET, and then GRACE more, for the page itself may have been the one that did not listen.
export const QUIET=45000,GRACE=5000;
const spawn=()=>new Worker(new URL('./worker.js',import.meta.url),{type:'module'});

// Stable handles keep the planner's worker indices and pending counts valid.
// Only unacknowledged work is replayed, never a packet awaiting installation.
class Slot {
  constructor(pool,id) {
    this.pool=pool;
    this.id=id;
    this.jobs=new Map();
    this.retries=0;
    this.start();
  }
  start() {
    const worker=this.worker=this.pool.spawn();
    this.last=performance.now();
    this.beat=this.doubt=0;
    worker.onmessage=({data})=>{
      if (worker!==this.worker) return;
      this.last=performance.now();
      this.retries=0;
      if (data.type==='beat') {
        this.beat=this.last;
        for (const {key,epoch} of data.building) {const job=this.jobs.get(key);if (job?.message.epoch===epoch) job.at=this.last;}
        return;
      }
      const key=data.type==='detail'?data.key+'|'+data.part:data.type==='sheeted'?'sheet':data.type==='sketch'?'sketch|'+data.key:data.key;
      const job=this.jobs.get(key);
      if (job && job.message.epoch===data.epoch) {
        if (data.type==='stage') job.at=this.last;
        else this.jobs.delete(key);
      }
      this.pool.receive(data,this);
    };
    worker.onerror=worker.onmessageerror=event=>{
      if (worker!==this.worker) return;
      event.preventDefault();
      console.warn('Generation worker stopped',this.id,event.message);
      this.terminate();
    };
    const line=new MessageChannel();
    worker.postMessage({type:'net',port:line.port1},[line.port1]);
    worker.postMessage({type:'sched',list:SCHED_LIST});
    this.pool.net.postMessage({type:'client',slot:this.id,port:line.port2},[line.port2]);
  }
  terminate() {
    this.worker?.terminate();
    this.worker=null;
  }
  postMessage(message) {
    const {type,key}=message;
    if (type==='reset') {this.jobs.clear();this.reset=message;this.player=null;}
    else if (type==='player') this.player=message;
    else if (type==='cancel') this.jobs.delete(key);
    else {
      const id=type==='detail'?key+'|'+message.part:type==='scout'?`${message.bx},${message.bz}`:type==='sheet'?'sheet':type==='sketch'?'sketch|'+key:key;
      if (id!==undefined) this.jobs.set(id,{message,at:performance.now()});
    }
    this.worker?.postMessage(message);
  }
  stalled(now) {
    if (!this.worker) return now>=(this.retryAt ?? 0);
    if (this.beat && now-this.last>QUIET && this.jobs.size) {
      this.doubt ||= now;
      if (now-this.doubt>GRACE) return true;
    } else this.doubt=0;
    const beats=this.beats(now);
    for (const job of this.jobs.values()) if (now-job.at>SILENCE) {
      if (!beats || job.message.type!=='load') return true;
      this.again(job,now);
    }
    return false;
  }
  beats(now) {return Boolean(this.beat) && now-this.beat<3*BEAT;}
  /** One tile got stuck in a worker that is well: it alone is begun anew, not all that the worker has in hand. */
  again(job,now) {
    const {key,mend}=job.message;
    console.warn('A tile is asked for again',key);
    this.worker.postMessage({type:'cancel',key,mend:Boolean(mend)});
    this.worker.postMessage(job.message);
    job.at=now;
    this.pool.repeats++;
  }
  replay(now) {
    if (this.reset) this.worker.postMessage(this.reset);
    if (this.player) this.worker.postMessage(this.player);
    for (const job of this.jobs.values()) {job.at=now;this.worker.postMessage(job.message);}
    // A broken script or repeated startup failure shouldn't spin up a worker every frame.
    this.retryAt=now+Math.min(30000,1000*2**this.retries++);
  }
}

export class GenerationPool {
  constructor({net,receive,tiles,distance,lidar,canopy,split=false,writer,create=spawn}) {
    this.net=net;
    this.receive=receive;
    this.spawn=create;
    this.channels=[['photos','photoClient']];
    if (lidar) this.channels.push(['lidar','lidarClient']);
    if (canopy) this.channels.push(['canopy','canopyClient']);
    this.writer=writer;
    this.scout=new Slot(this,'scout');
    this.scouts=split?[this.scout,new Slot(this,'land')]:[this.scout];
    this.tiles=Array.from({length:tiles},(_,i)=>new Slot(this,'tile'+i));
    this.distance=Array.from({length:distance},(_,i)=>new Slot(this,'distance'+i));
    for (const slot of this.tiles) this.connect(slot);
    for (const slot of this.distance) this.keeps(slot);
    this.restarts=this.repeats=0;
  }
  /** A line to the one cache writer, for whatever makes something worth keeping; a replacement needs its own. */
  keeps(slot) {
    if (!this.writer) return;
    const line=new MessageChannel();
    slot.worker.postMessage({type:'writer',port:line.port1},[line.port1]);
    this.writer.postMessage({port:line.port2},[line.port2]);
  }
  connect(slot) {
    this.keeps(slot);
    for (const [type,client] of this.channels) {
      const line=new MessageChannel();
      slot.worker.postMessage({type,port:line.port1},[line.port1]);
      this.scout.worker.postMessage({type:client,port:line.port2},[line.port2]);
    }
  }
  get slots() {return [...this.tiles,...this.distance,...this.scouts];}
  /** Tile workers more for a while (crew.js). They come last in the list, so that nobody's place in it changes; messages: what the others were told. */
  enlist(count,messages) {
    for (let i=0;i<count;i++) {
      const slot=new Slot(this,'tile'+this.tiles.length);
      slot.helper=true;
      this.connect(slot);
      for (const message of messages) slot.postMessage(message);
      this.tiles.push(slot);
    }
  }
  /** Those of them that have nothing in hand go, or all of them. */
  dismiss(all=false) {
    while (this.tiles.at(-1)?.helper && (all || !this.tiles.at(-1).jobs.size)) this.tiles.pop().terminate();
  }
  /** Nobody has asked for a place yet: the tile workers may warm to their work (rehearsal.js). */
  rehearse(count=this.tiles.length) {for (const slot of this.tiles.slice(0,count)) slot.worker?.postMessage({type:'rehearse'});}
  /** Every tile worker has been started again and again without a word from it: their file does not arrive. */
  get broken() {return this.tiles.every(s=>s.retries>3);}
  /** The player asks for a place, perhaps again: no more waiting between tries. */
  retry() {for (const slot of this.slots) slot.retries=slot.retryAt=0;}
  /** A new network worker: all of them stop here and check() starts them on lines to it, with the jobs they still owe. */
  renew(net) {
    this.net=net;
    for (const slot of this.slots) slot.terminate();
    this.retry();
  }
  check(now) {
    // Tile workers that are well are not ended when it is the scout that has to be replaced: they drop what they had asked of it.
    // The scout reports stats every second, even when only serving photos.
    // Its old ports may have outstanding promises inside the tile workers.
    const scout=this.scout.stalled(now) || (this.scout.worker && now-this.scout.last>SILENCE);
    const tiles=scout?this.tiles:this.tiles.filter(s=>s.stalled(now));
    const restart=[...this.distance.filter(s=>s.stalled(now))];
    // Only the photo scout has serving ports and a periodic heartbeat.
    if (this.scouts[1]?.stalled(now)) restart.push(this.scouts[1]);
    if (scout) restart.push(this.scout);
    if (scout || this.scout.worker) restart.push(...tiles);
    if (!restart.length) return;
    const well=new Set(scout?tiles.filter(s=>s.worker && !s.stalled(now) && s.beats(now)):[]);
    for (const slot of restart) if (!well.has(slot)) {slot.terminate();slot.start();}
    for (const slot of this.distance) if (restart.includes(slot)) this.keeps(slot);
    // Install all ports before reset (which establishes the scout's visit).
    if (this.scout.worker) for (const slot of tiles) this.connect(slot);
    for (const slot of restart) slot.replay(now);
    this.restarts+=restart.length-well.size;
  }
}
