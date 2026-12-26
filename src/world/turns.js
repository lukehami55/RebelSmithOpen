// Worker side: one tile computes at a time, in pieces, and the piece that runs next belongs to the
// tile the player reaches first. Between pieces the worker hears its messages.
import {etaTo,sched,sideWait} from './scheduler.js';

let channel=null;
const later=[];
/** After whatever messages are waiting. */
export function breathe() {
  if (!channel) {
    channel=new MessageChannel();
    channel.port1.onmessage=()=>{
      later.shift()?.();
      if (!later.length) channel.port1.unref?.(); // let Node tools exit once idle
    };
  }
  channel.port1.ref?.();
  return new Promise(r=>{later.push(r);channel.port2.postMessage(0);});
}

const LONGEST=1000; // ms
/** How often a worker says what it has under way (worker.js), ms. */
export const BEAT=2000;
const LOST=5; // looks
const rank=job=>job.priority?0:job.begun ?? Infinity;
export class Turns {
  constructor({order=etaTo,clock=()=>performance.now(),alarm=(f,ms)=>setTimeout(f,ms)}={}) {
    this.order=order;
    this.clock=clock;
    this.alarm=alarm;
    this.player={x:0,z:0,vx:0,vz:0};
    this.ready=[];
    this.running=null;
    this.easy=false;
    this.until=0;
    this.began=0;
    this.count=0;
  }
  /** Half time: after each piece as long a rest as the piece took. Nothing is wanted soon, and all cores share one memory: the picture is
   * drawn a quarter to a half slower while six workers go at it. */
  ease(on) {
    this.easy=on;
    if (on) return;
    this.until=0;
    clearTimeout(this.timer);this.timer=null;
    this.next();
  }
  /** Where the player is now, and whether they still wait for tiles (player.owed). */
  told(player) {this.player=player;this.next();}
  /**
   * Called every second or two, between messages. A piece is one go of plain work, or the unpacking of one file: whoever still has the turn
   * after so many looks, though the worker was free to hear each of them, has lost it. It goes on to the next.
   */
  look() {
    if (!this.running || this.seen!==this.began || this.holder!==this.running) {this.holder=this.running;this.seen=this.began;this.looks=0;return false;}
    if (++this.looks<LOST) return false;
    this.running=null;
    this.next();
    return true;
  }
  /** The piece is done. */
  rest() {
    if (this.running) this.running.spent=(this.running.spent ?? 0)+this.clock()-this.began;
    this.running=null;
    if (this.easy) {const now=this.clock();this.until=now+Math.min(LONGEST,now-this.began);}
  }
  /** Resolves when it is this tile's turn to compute. */
  async take(job) {
    const mine=this.enter(job);
    this.next();
    return mine;
  }
  enter(job) {
    job.signal?.throwIfAborted();
    const entry={job};
    entry.mine=new Promise((resolve,reject)=>{
      entry.resolve=resolve;
      entry.abort=()=>{
        const i=this.ready.indexOf(entry);
        if (i>=0) {this.ready.splice(i,1);reject(job.signal.reason);}
      };
      job.signal?.addEventListener('abort',entry.abort,{once:true});
    });
    this.ready.push(entry);
    return entry.mine;
  }
  priority(job) {
    const aside=job.way===false && !sched('side')?sideWait(Math.hypot(this.player.vx ?? 0,this.player.vz ?? 0)):0;
    // A tile made again in place of one that stands (mend.js) waits behind all that are not there yet.
    return this.order(job.tx,job.tz,this.player)+aside+(job.later?600:0);
  }
  next() {
    if (this.running || !this.ready.length) return;
    const left=this.easy?this.until-this.clock():0;
    if (left>0) {this.timer ??= this.alarm(()=>{this.timer=null;this.next();},left);return;}
    let best=-1,least=Infinity;
    // As the world orders them: at speed a tile beside the way waits behind the tiles on it (job.way false).
    this.ready.forEach(({job},i)=>{
      // What has been put into a tile counts for it, second for second: on a slow machine three of them, twenty seconds of work each, taken
      // by turns as the player moves would all be done after sixty, and none before. Short readings go between: others wait for what they bring.
      const due=job.priority?.() ?? this.priority(job),t=due-(job.begun || job.priority?Math.max(1.5,(job.spent ?? 0)/1000):0);
      // Someone waits to be let in and this tile is none of theirs (arrival.js: theirs are due before nought): it lies where it is, or it
      // takes a core from those on other workers. What is read for more than such tiles (a patch of the far country, a scout) goes on.
      // Likewise where the machine is far behind, for all but the few tiles that come next (scheduler.js atHand).
      if (due>(this.player.owed?-Number.MIN_VALUE:this.player.limit ?? Infinity) && (!job.priority || job.tile?.())) return;
      // Two that are wanted equally soon are made one after the other: half of each is no use to anyone, and one that
      // has not begun may still go to a worker with nothing to do (scheduler.js).
      if (best<0 || t<least || t===least && rank(job)<rank(this.ready[best].job)) {least=t;best=i;}
    });
    if (best<0) return;
    const [entry]=this.ready.splice(best,1);
    entry.job.signal?.removeEventListener('abort',entry.abort);
    this.running=entry.job;
    entry.job.begun ||= ++this.count;
    this.began=this.clock();
    entry.resolve();
  }
  give(job) {
    if (this.running!==job) return;
    this.rest();
    this.next();
  }
  /** A scout reply can take many turns. Keep the slot if the answer is already here. */
  async read(job,reply,received) {
    let ready=false;
    const answer=Promise.resolve(reply).finally(()=>{ready=true;});
    await Promise.resolve();
    if (!ready) this.give(job);
    const value=await answer;
    received();
    if (this.running!==job) await this.take(job);
    return value;
  }
  /** Between two pieces of one tile. */
  async pause(job) {
    this.rest();
    job.signal?.aborted && this.next();
    // In line at once: a message heard meanwhile may give the turn away, and then to the one it is due to.
    const mine=this.enter(job);
    mine.catch(()=>{});
    await breathe();
    this.next();
    await mine;
  }
}
