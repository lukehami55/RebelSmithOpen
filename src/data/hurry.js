// When waiting for the best source stops being worth it: at speed, ground that will be reached before
// anything can be made of it is made of what is at hand.
import {followEvidence} from './evidence-work.js';
import {etaOf} from '../world/arrival.js';

let player={x:0,z:0,vx:0,vz:0};
export const setTraveller=p=>{player=p;};

// Ground that will be reached (or stood beside: 400 m) within so many seconds has to stand; what lies farther off can wait for its sources.
const SOON=20;
export const wantedSoon=(key,bounds,who=player)=>(who.deadlines?.get(key) ?? etaOf(bounds,who))<SOON;

/** Does the player wait for tiles behind the loading screen? */
export const awaited=(who=player)=>Boolean(who.owed);
/** Are they not in yet, whatever it is they still wait for? */
export const arriving=(who=player)=>Boolean(who.waited);

/** Has a source waited for since `began` run out of time for this box of ground? */
export function tooLate(bounds,began,{patience=6000,before=12,now=performance.now(),who=player}={}) {
  return Math.hypot(who.vx,who.vz)>26 && now-began>patience && etaOf(bounds,who)<before;
}

/** A signal that also fires when the ground is nearly reached. Call .done() when finished. */
export function hurried(signal,bounds,options) {
  const controller=new AbortController(),began=options?.began ?? performance.now(),timer=setInterval(()=>{
    if (tooLate(bounds,began,options)) controller.abort(new Error('too late for this ground'));
  },600);
  return {signal:followEvidence(AbortSignal.any([signal,controller.signal]),signal),get late() {return controller.signal.aborted;},done() {clearInterval(timer);}};
}
