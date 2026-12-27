import {CLEAR} from './leash.js';
// When the player will want a piece of the world. Pure: the tile scheduler, the network queue and
// the workers all order their work by it.

/** Metres from a point to a box [w,n,e,s]. */
export const gapToBox=(x,z,[w,n,e,s])=>Math.hypot(Math.max(w-x,0,x-e),Math.max(n-z,0,z-s));

/**
 * Is a box out of the first view of someone about to arrive (player.look, entry.js lookOf: from x,z towards dx,dz, half the picture's
 * width in radians), and not close about them? near: metres from where they will stand.
 */
export function outOfView(box,{x,z,dx,dz,half,near},gap) {
  if (gap<=near) return false;
  const [w,n,e,s]=box,c=Math.cos(half),k=Math.sin(half);
  if (((dx>0?e:w)-x)*dx+((dz>0?s:n)-z)*dz<0) return true;
  for (const side of [-1,1]) {
    // The normal of the picture's side plane, outwards.
    const nx=-dz*side*c-dx*k,nz=dx*side*c-dz*k;
    if ((nx>0?w-x:e-x)*nx+(nz>0?n-z:s-z)*nz>0) return true;
  }
  return false;
}
// Seconds that what the first view does not show waits behind what it does.
export const UNSHOWN=40;
/** Patches of the far country this near stand too: they stand in for the tiles that do not. */
export const STANDIN=768;
const atRest=(box,player,gap)=>gap*STILL+(player.look && outOfView(box,player.look,gap)?UNSHOWN:0);

const ASIDE=1/30,BEHIND=1/12,STILL=1/20,STEP=2,SPAN=36,EASE=7;

/**
 * Where the player will be: [seconds, x, z] along the way they are going. On a road (player.road, from road-ahead.js) it
 * is the road, then straight on from its end; elsewhere it bends as they bend now for a few seconds more.
 */
const paths=new WeakMap();
export function pathOf(player) {
  const held=paths.get(player);
  if (held) return held;
  const {x,z,vx=0,vz=0,turn=0,road=null}=player,speed=Math.hypot(vx,vz),out=[];
  let px=x,pz=z,heading=Math.atan2(vz,vx),k=1;
  for (let t=0;t<=SPAN;t+=STEP) {
    out.push([t,px,pz]);
    if (road && k<road.length) {
      // Along the road for this step's metres.
      for (let left=speed*STEP;left>0 && k<road.length;) {
        const [qx,qz]=road[k],d=Math.hypot(qx-px,qz-pz);
        if (d>left) {px+=(qx-px)/d*left;pz+=(qz-pz)/d*left;left=0;}
        else {left-=d;heading=Math.atan2(qz-pz,qx-px);px=qx;pz=qz;k++;if (k>=road.length) {px+=Math.cos(heading)*left;pz+=Math.sin(heading)*left;left=0;}}
      }
      continue;
    }
    heading+=(road?0:turn*Math.exp(-t/EASE))*STEP;
    px+=Math.cos(heading)*speed*STEP;pz+=Math.sin(heading)*speed*STEP;
  }
  paths.set(player,out);
  return out;
}

/** Metres between a box and the way ahead, as far along it as `reach`. */
export function gapToPath(box,player,reach) {
  const speed=Math.hypot(player.vx,player.vz) || 1;
  const [w,n,e,s]=box;
  let least=Infinity;
  for (const [t,x,z] of pathOf(player)) {
    if (t*speed>reach) break;
    const dx=Math.max(w-x,0,x-e),dz=Math.max(n-z,0,z-s);
    least=Math.min(least,dx*dx+dz*dz);
    if (!least) break;
  }
  return Math.sqrt(least);
}

/**
 * Seconds until a box matters, for someone at {x,z} moving at {vx,vz} and turning. Standing still it is
 * distance alone. On the move it is the time to reach it along the way ahead, plus what lies off that way,
 * so the road ahead comes before the country beside it; what has been passed comes last but never never.
 */
export function etaOf(box,player) {
  const {x,z,vx=0,vz=0}=player,gap=gapToBox(x,z,box),speed=Math.hypot(vx,vz);
  if (speed<3) return atRest(box,player,gap);
  if (gap<1) return 0;
  let best=6+gap*BEHIND;
  for (const [t,px,pz] of pathOf(player)) {
    if (t>=best) break;
    const g=gapToBox(px,pz,box);
    if (t || g<1) best=Math.min(best,t+g*ASIDE);
  }
  return Math.min(best,gap*STILL*6);
}

// Metres a tile is drawn from (the world sets player.view), half the picture's width in radians with a margin, and the
// seconds that being out of the picture is worth at full speed.
const VIEW=710,HALF=.9,UNSEEN=14,NEAR=.004,OUTSIDE=1/15,REACH=.25;
/**
 * Seconds until a box is wanted, for ordering work. On the move: until the way ahead brings it within the drawn distance and
 * into the picture, which looks the way of travel; what stays out of the picture (beside, behind) waits longer the faster
 * the player goes, and what never comes within the distance by how far it stays outside. Nearer breaks ties.
 * Standing still it is distance alone. etaOf is the time to reach a box; this is the time to need it.
 * player.tight: the machine is far behind (scheduler.js SLOW). Then what the way comes near to is all that counts, in the order it does: for
 * that the player is held back (leash.js), not for what is only seen.
 */
export function needOf(box,player) {
  const {x,z,vx=0,vz=0}=player,gap=gapToBox(x,z,box),speed=Math.hypot(vx,vz);
  if (speed<3) return atRest(box,player,gap);
  if (gap<1) return 0;
  if (player.tight) for (const [t,px,pz] of pathOf(player)) if (gapToBox(px,pz,box)<CLEAR+10) return t+gap*.001;
  const view=player.view ?? VIEW,unseen=Math.min(1,Math.max(0,(speed-8)/20))*UNSEEN,path=pathOf(player),[w,n,e,s]=box,cx=(w+e)/2,cz=(n+s)/2,half=Math.hypot(e-w,s-n)/2;
  let best=6+gap*BEHIND,heading=Math.atan2(vz,vx);
  for (let i=0;i<path.length;i++) {
    const [t,px,pz]=path[i];
    if (t>=best) break;
    if (i+1<path.length) heading=Math.atan2(path[i+1][2]-pz,path[i+1][1]-px);
    const g=gapToBox(px,pz,box),d=Math.hypot(cx-px,cz-pz),off=Math.abs(Math.atan2(Math.sin(Math.atan2(cz-pz,cx-px)-heading),Math.cos(Math.atan2(cz-pz,cx-px)-heading)));
    const seen=d<=half || off-Math.asin(Math.min(1,half/d))<=HALF;
    best=Math.min(best,t+Math.max(0,g-view)*OUTSIDE+(seen?0:unseen)+Math.min(g,view)*NEAR);
  }
  // Of two in sight, the one the way goes through (ground to drive on, seen close) before the one beside it.
  return Math.min(best+REACH*Math.min(30,etaOf(box,player)),gap*STILL*6)+(player.tight?20:0);
}

// The published band (narrowing from 30 m/s) unless the scheduler says otherwise (scheduler.js, ?sched=p4).
let PUB_ASIDE=true;
export const publishedAside=on=>{PUB_ASIDE=on;};
/** How far to either side tiles are asked for: the whole disc at rest, a band when fast. */
export function reachAside(radius,speed) {
  const k=PUB_ASIDE?Math.max(0,Math.min(1,(speed-30)/28)):Math.max(0,Math.min(1,(speed-15)/30));
  return radius*(1-k)+Math.min(radius,400)*k;
}

/** Metres ahead that are worth preparing at this speed, given how many seconds a tile takes now. */
export const corridor=(speed,latency)=>speed>3?Math.min(1800,speed*(latency+6)):0;
