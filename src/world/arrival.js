// When the player will want a piece of the world. Pure: the tile scheduler, the network queue and
// the workers all order their work by it.

/** Metres from a point to a box [w,n,e,s]. */
export const gapToBox=(x,z,[w,n,e,s])=>Math.hypot(Math.max(w-x,0,x-e),Math.max(n-z,0,z-s));

const ASIDE=1/30,BEHIND=1/12,STILL=1/20,STEP=2,SPAN=36,EASE=7;

/** Where the player will be: [seconds, x, z] along the way they are going, bending as they bend now for a few seconds more. */
const paths=new WeakMap();
export function pathOf(player) {
  const held=paths.get(player);
  if (held) return held;
  const {x,z,vx=0,vz=0,turn=0}=player,speed=Math.hypot(vx,vz),out=[];
  let px=x,pz=z,heading=Math.atan2(vz,vx);
  for (let t=0;t<=SPAN;t+=STEP) {
    out.push([t,px,pz]);
    heading+=turn*Math.exp(-t/EASE)*STEP;
    px+=Math.cos(heading)*speed*STEP;pz+=Math.sin(heading)*speed*STEP;
  }
  paths.set(player,out);
  return out;
}

/** Metres between a box and the way ahead, as far along it as `reach`. */
export function gapToPath(box,player,reach) {
  const speed=Math.hypot(player.vx,player.vz) || 1;
  let least=Infinity;
  for (const [t,x,z] of pathOf(player)) {
    if (t*speed>reach) break;
    least=Math.min(least,gapToBox(x,z,box));
  }
  return least;
}

/**
 * Seconds until a box matters, for someone at {x,z} moving at {vx,vz} and turning. Standing still it is
 * distance alone. On the move it is the time to reach it along the way ahead, plus what lies off that way,
 * so the road ahead comes before the country beside it; what has been passed comes last but never never.
 */
export function etaOf(box,player) {
  const {x,z,vx=0,vz=0}=player,gap=gapToBox(x,z,box),speed=Math.hypot(vx,vz);
  if (speed<3) return gap*STILL;
  if (gap<1) return 0;
  let best=6+gap*BEHIND;
  for (const [t,px,pz] of pathOf(player)) {
    if (t>=best) break;
    const g=gapToBox(px,pz,box);
    if (t || g<1) best=Math.min(best,t+g*ASIDE);
  }
  return Math.min(best,gap*STILL*6);
}

/** How far to either side tiles are asked for: the whole disc at rest, a band when fast. */
export function reachAside(radius,speed) {
  const k=Math.max(0,Math.min(1,(speed-30)/28));
  return radius*(1-k)+Math.min(radius,400)*k;
}

/** Metres ahead that are worth preparing at this speed, given how many seconds a tile takes now. */
export const corridor=(speed,latency)=>speed>3?Math.min(1800,speed*(latency+6)):0;
