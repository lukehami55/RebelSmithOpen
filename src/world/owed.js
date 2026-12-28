// Far country that lacks only the crops of its fields is shown and kept so. It is made once more for the store alone: what the player looks
// at does not change, and the next visit finds it whole. Nobody waits for it, so it gives way to everything: it is begun only while no tile
// is wanted and the player is calm, by one worker at a time, and dropped as soon as a tile is wanted (the service it asks may take a
// quarter of a minute, and whoever needs the same labels stands in line behind it).
const PAY=20000,LOOK=500,TRIES=3; // ms between tries, and between looks while one is under way; tries for one patch

/** free(): does nothing else want this worker or the services? make(job,signal): the patch, or null while it still lacks something.
 *  keep(job,patch). alone(work): runs it unless another worker is at it. */
export class Owed {
  constructor({free,make,keep,alone=alonePaying,later=(f,ms)=>setTimeout(f,ms),forget=id=>clearTimeout(id)}) {
    Object.assign(this,{free,make,keep,alone,later,forget});
    this.jobs=new Map(); // key -> {job, tries}
    this.timer=null;this.under=null;
  }
  add(job) {
    if (!this.jobs.has(job.key)) this.jobs.set(job.key,{job,tries:0});
    this.wait();
  }
  /** Another place. */
  clear() {
    this.jobs.clear();
    this.under?.abort();
    this.forget(this.timer);this.timer=null;
  }
  wait() {if (!this.timer && !this.under && this.jobs.size) this.timer=this.later(()=>{this.timer=null;return this.pay();},PAY);}
  async pay() {
    const [next]=this.jobs.values();
    if (next && this.free()) await this.alone(async()=>{
      const controller=this.under=new AbortController(),{signal}=controller,{key}=next.job;
      let look=this.later(function on() {if (!this.free()) controller.abort();else look=this.later(on.bind(this),LOOK);}.bind(this),LOOK),patch=null;
      try {patch=await this.make(next.job,signal);} catch {/* the service still does not answer, or it gave way */}
      this.forget(look);
      if (this.under===controller) this.under=null;
      if (this.jobs.get(key)!==next) return;
      this.jobs.delete(key);
      if (patch && !signal.aborted) this.keep(next.job,patch);
      else if (signal.aborted || ++next.tries<TRIES) this.jobs.set(key,next); // at the end of the line
    });
    this.wait();
  }
}
const alonePaying=work=>globalThis.navigator?.locks?navigator.locks.request('far country owed',{ifAvailable:true},lock=>lock?work():null):work();
