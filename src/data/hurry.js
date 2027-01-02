// When waiting for the best source stops being worth it: ground that will be reached before anything can be made of it is made of
// what is at hand, and made again later (world/mend.js).
import {followEvidence} from './evidence-work.js';
import {etaOf,gapToBox} from '../world/arrival.js';

let player={x:0,z:0,vx:0,vz:0};
export const setTraveller=p=>{player=p;};

// Ground that will be reached (or stood beside: 400 m) within so many seconds has to stand; what lies farther off can wait for its sources.
const SOON=20;
export const wantedSoon=(key,bounds,who=player)=>(who.deadlines?.get(key) ?? etaOf(bounds,who))<SOON;

/** Does the player wait for tiles behind the loading screen? */
export const awaited=(who=player)=>Boolean(who.owed);
/** Are they not in yet, whatever it is they still wait for? */
export const arriving=(who=player)=>Boolean(who.waited);

// Metres of ground ahead that are not left to wait for longer than LONG ms, however slowly the player comes: about the next tile.
const NEXT=256,LONG=15000,REST=3;
/**
 * Has a source waited for since `began` run out of time for this box of ground? It has when the box can be reached within `before`
 * seconds: the time to make a tile, and some to spare. from: the speed this holds from, m/s. Ground made of coarser heights lies
 * otherwise than it will, so heights are given up only at speed; a photograph (from: 0) whenever the player would else stand on nothing.
 */
export function tooLate(bounds,began,{patience=6000,before=12,from=26,now=performance.now(),who=player}={}) {
  const speed=Math.hypot(who.vx,who.vz),waited=now-began;
  if (waited<=patience || from && speed<=from) return false;
  const gap=gapToBox(who.x,who.z,bounds);
  // Who stands still is on it or not; behind the loading screen, also before it is known which tiles are waited for, there is time.
  if (speed<REST) return gap<1 && !arriving(who);
  return etaOf(bounds,who)<before && (gap<speed*before || gap<NEXT && waited>LONG);
}

/** A signal that also fires when the ground is nearly reached. bounds: one box, or what gives the boxes it is now wanted for. Call .done() when finished. */
export function hurried(signal,bounds,options) {
  const controller=new AbortController(),began=options?.began ?? performance.now(),timer=setInterval(()=>{
    if ((typeof bounds==='function'?bounds():[bounds]).some(box=>tooLate(box,began,options))) controller.abort(new Error('too late for this ground'));
  },600);
  return {signal:followEvidence(AbortSignal.any([signal,controller.signal]),signal),get late() {return controller.signal.aborted;},done() {clearInterval(timer);}};
}
