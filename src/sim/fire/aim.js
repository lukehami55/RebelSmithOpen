// From the throw in the room to the water in the air. The ball struck the picture somewhere: that is what was aimed at, and the water
// leaves the bucket toward it, on the line a thrown mass really takes. How hard it was thrown sets how flat and fast it flies. A soft
// thrower is given the range a strong one has, learned from the throws so far, so that nothing needs setting up. Pure.
import {clamp} from '../../game/core/math.js';

export const G=9.81;
/** m/s that leaves the bucket for an ordinary throw of this player; nothing leaves slower or faster than the ends. */
export const USUAL=24,LEAST=15,MOST=33;

/** What counts as an ordinary throw, learned: starts at `first` m/s and follows the stronger half of the last few. */
export function createReach(first=9) {
  const recent=[];
  let usual=first;
  return {
    get usual() {return usual;},
    note(speed) {
      if (!(speed>0)) return;
      recent.push(clamp(speed,1.5,60));
      if (recent.length>7) recent.shift();
      const top=recent.slice().sort((a,b)=>b-a).slice(0,Math.ceil(recent.length/2)),mean=top.reduce((s,v)=>s+v,0)/top.length;
      // The first throw already says most of it; later ones only adjust.
      usual+=(mean-usual)*(recent.length<3?.75:.35);
    },
    /** m/s the water leaves at for a throw of this speed. Harder is always faster, never by so much that the soft one falls at the feet. */
    launch:speed=>clamp(USUAL*Math.pow(clamp(speed,1,60)/usual,.45),LEAST,MOST),
  };
}

/**
 * Velocity that carries water from a to b at speed v: the flatter of the two ways. Out of reach: the furthest it goes, falling short.
 * lob: share 0..1 toward the high way (a ball that came in rising).
 */
export function arcTo(a,b,v,lob=0) {
  const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,d=Math.max(.5,Math.hypot(dx,dz)),v2=v*v,under=v2*v2-G*(G*d*d+2*dy*v2);
  const low=under>0?Math.atan((v2-Math.sqrt(under))/(G*d)):Math.atan2(v2,G*d),angle=under>0?low+lob*.16*Math.max(0,1-low):low;
  // Leaned up a little it would carry over: it is let go a little softer, so that it still comes down there.
  const c=Math.cos(angle),fit=d*Math.tan(angle)-dy,speed=under>0 && fit>.01?Math.min(v*1.02,Math.sqrt(G*d*d/(2*c*c*fit))):v;
  return {vx:dx/d*c*speed,vy:Math.sin(angle)*speed,vz:dz/d*c*speed,short:under<=0};
}

/** Where on the picture a shot struck: the screen point itself, or worked out from its line when the tracker gave none. 0..1, y up. */
export function struck(shot) {
  if (shot.x!==null && shot.y!==null) return {x:clamp(shot.x,0,1),y:clamp(shot.y,0,1)};
  const m=shot.motion;
  if (!m) return {x:shot.x ?? .5,y:shot.y ?? .55};
  return {x:shot.x ?? clamp(.5+m[0]/m[2]*.8,0,1),y:shot.y ?? clamp(.5+(m[1]/m[2]-.1)*.9,.05,.98)};
}

/**
 * Modest help: of the marks [{x,y,r?}] on the picture, the line is bent a third of the way to the nearest one if it already passes close.
 * aspect: width over height, so that near is near in both directions.
 */
export function nudge(p,marks,aspect,{within=.085,share=.34}={}) {
  let best=null,least=within;
  for (const m of marks) {
    const d=Math.hypot((m.x-p.x)*aspect,m.y-p.y);
    if (d<least) {least=d;best=m;}
  }
  return best?{x:p.x+(best.x-p.x)*share,y:p.y+(best.y-p.y)*share,mark:best}:{...p,mark:null};
}

/** How full the bucket is again, 0..1, so many seconds after the last throw: thrown from a pile, each is smaller and water still counts. */
export const fillOf=gap=>clamp(.44+.56*(gap-.8)/4.6,.44,1);
