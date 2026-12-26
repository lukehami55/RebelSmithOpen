// The last resort of a machine that cannot make the world as fast as someone drives through it: rather than have houses stand up before
// them, they are let go only as fast as leaves what is not made yet well ahead. What is wanted first is made first (arrival.js) and is sent
// for before the player sets off (world.js), so an ordinary computer never comes to this. Pure.

/** Metres from the player within which nothing may still have to appear. */
export const CLEAR=170;
// Seconds of driving kept between here and there; the pace below which nobody is slowed, m/s: a tile that is long in coming does not
// strand them. What the way goes by at that distance or more counts for nothing: no speed changes anything about it.
const AHEAD=4,CREEP=2,ASIDE=.17;

/**
 * The most metres a second to go towards (dx,dz) from x,z. missing: boxes [w,n,e,s] of ground that is wanted and not there yet.
 */
export function paceTowards(x,z,dx,dz,missing) {
  let most=Infinity;
  for (const [w,n,e,s] of missing) {
    // From its nearest point; a wide box ahead is met head-on wherever its nearest point lies.
    const gx=Math.max(w-x,0,x-e)*(x<w?1:-1),gz=Math.max(n-z,0,z-s)*(z<n?1:-1),gap=Math.hypot(gx,gz);
    const along=gap>1?(gx*dx+gz*dz)/gap:1;
    if (along<ASIDE) continue;
    const by=gap*Math.sqrt(1-along*along);
    // Metres to go until it is that near.
    if (by<CLEAR) most=Math.min(most,Math.max(CREEP,(gap*along-Math.sqrt(CLEAR*CLEAR-by*by))/AHEAD));
  }
  return most;
}

/** What the driver asks for, with no more throttle than keeps to a pace. speed: along the car, forwards. Returns the input itself where nothing is to change. */
export function heldBack(input,speed,most) {
  if (!(most<Infinity) || speed<most-4 && !input.boost || speed<0) return input;
  const throttle=Math.min(input.throttle ?? 0,Math.max(0,Math.min(1,(most-speed)/2)));
  return {...input,boost:Boolean(input.boost) && speed<most-8,throttle:(input.throttle ?? 0)<0?input.throttle:throttle,brake:Math.max(input.brake ?? 0,Math.max(0,Math.min(.45,(speed-most-1)/8)))};
}

/** The same for one who flies: top speeds of a cruise and a boost in m/s, moveX and moveY the stick. */
export function heldFlight(input,most,cruise,fast) {
  const push=Math.min(1,Math.hypot(input.moveX || 0,input.moveY || 0)),boost=Boolean(input.boost) && most>cruise,top=boost?fast:cruise;
  if (push*(input.boost?fast:cruise)<=most) return input;
  const k=Math.min(1,most/top/push);
  return {...input,boost,moveX:(input.moveX || 0)*k,moveY:(input.moveY || 0)*k};
}
