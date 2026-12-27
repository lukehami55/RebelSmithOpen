// The last resort of a machine that cannot make the world as fast as someone drives through it: rather than have houses stand up before
// them, their top speed is eased in good time to what lets each tile stand by the time they come near it. Eased, never stopped: the least is
// half of what they ask for and a town's pace, but for ground that is not there at all where the way leads onto it. What is wanted first is
// made first (arrival.js), so an ordinary computer never comes to this. Pure.

/** Metres from the player within which nothing should still have to appear. */
export const CLEAR=155;
// AHEAD: seconds from there at the least, for a tile said to be all but ready. LEAST: m/s. ONTO: metres to either side that the way takes up;
// EDGE: so near before ground that is missing nothing but CREEP is left. What the way goes by at CLEAR or more counts for nothing: no speed
// changes anything about it.
const AHEAD=2.5,LEAST=7,ONTO=40,EDGE=60,CREEP=2,ASIDE=.17;

/**
 * The most metres a second to go towards (dx,dz) from x,z. missing: boxes [w,n,e,s,left] of ground that is wanted and not there yet; left:
 * seconds until it is, where that can be told. every: seconds from one tile to the next as they are made here; want: how fast they would go.
 */
export function paceTowards(x,z,dx,dz,missing,{every=0,want=0}={}) {
  const least=Math.max(LEAST,want/2),near=[];
  let most=Infinity;
  for (const [w,n,e,s,left] of missing) {
    // From its nearest point; a wide box ahead is met head-on wherever its nearest point lies.
    const gx=Math.max(w-x,0,x-e)*(x<w?1:-1),gz=Math.max(n-z,0,z-s)*(z<n?1:-1),gap=Math.hypot(gx,gz);
    const along=gap>1?(gx*dx+gz*dz)/gap:1;
    if (along<ASIDE) continue;
    const by=gap*Math.sqrt(1-along*along);
    if (by<ONTO && gap*along<EDGE) most=CREEP;
    // Metres to go until it is that near.
    if (by<CLEAR) near.push([gap*along-Math.sqrt(CLEAR*CLEAR-by*by),left]);
  }
  // They are made in the order they are met.
  near.sort((a,b)=>a[0]-b[0]).forEach(([d,left],i)=>{most=Math.min(most,Math.max(least,d/Math.max(AHEAD,left ?? (i+1)*every)));});
  return most;
}

/** What the driver asks for, with no more throttle than keeps to a pace. speed: along the car, forwards. Returns the input itself where nothing is to change. */
export function heldBack(input,speed,most) {
  if (!(most<Infinity) || speed<most-4 && !input.boost || speed<0) return input;
  const throttle=Math.min(input.throttle ?? 0,Math.max(0,Math.min(1,(most-speed)/2)));
  return {...input,boost:Boolean(input.boost) && speed<most-8,throttle:(input.throttle ?? 0)<0?input.throttle:throttle,brake:Math.max(input.brake ?? 0,Math.max(0,Math.min(.25,(speed-most-2)/12)))};
}

/** The same for one who flies: top speeds of a cruise and a boost in m/s, moveX and moveY the stick. */
export function heldFlight(input,most,cruise,fast) {
  const push=Math.min(1,Math.hypot(input.moveX || 0,input.moveY || 0)),boost=Boolean(input.boost) && most>cruise,top=boost?fast:cruise;
  if (push*(input.boost?fast:cruise)<=most) return input;
  const k=Math.min(1,most/top/push);
  return {...input,boost,moveX:(input.moveX || 0)*k,moveY:(input.moveY || 0)*k};
}
