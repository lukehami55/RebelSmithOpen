// Of a fall through the air, from the leap to where the body comes to rest: for how long on end is it out of sight from a place? Asked before
// it happens, of every place the fall could be seen from, and of every way it could take (fight.js). Pure.

/** Seconds between two looks at it in the air; for how long it is looked at where it lies, and how long what it came down on takes to go. */
const STEP=.36,LIES=3.3,GOES=.8;
/** Less of it than this in sight is as good as nothing. */
const LEAST=.3;
/** What no fall may lose, seconds on end. */
export const ENOUGH=.5;
/** A house taller than this does not go at once as it comes down into it: for that moment it is gone from sight in there. */
export const TALL=12;

/**
 * The moments of a fall. path: [{t,x,y,z}], where its middle is, `end` seconds long; yaw: along which it goes over; lies: [{x,y,z,weight}] as it
 * comes to rest. Each {seconds, down, parts:[[x,y,z,weight,near,under]]}: near is how close before a part a thing may stand and not hide it,
 * under how tall the house is that it comes down into there. rough: half as many moments, without its hips: for a first choice among many.
 * stands: for how many seconds it is looked at before, as it stands there: that its head shows over a roof is not enough then.
 * down: 0 in the air, 1 as what is under it goes, 2 when that is gone.
 */
export function momentsOf(path,yaw,lies,{rough=false,stands=0}={}) {
  const s=Math.sin(yaw),c=Math.cos(yaw),end=path.at(-1)?.t || 1,out=[];
  if (rough) path=path.filter((p,i)=>i%2===0 || i===path.length-1);
  path.forEach(({t,x,y,z},i)=>{
    // Reared up as it leaps, head first as it comes down: its head end and its hips stand off its middle so.
    const k=Math.min(1,Math.max(0,(t/end-.4)/.4)),pitch=(46-84*k*k*(3-2*k))*Math.PI/180,on=Math.cos(pitch),up=Math.sin(pitch);
    out.push({seconds:(path[i+1]?.t ?? end)-t,down:0,parts:[[x,y,z,1,7],[x+s*14*on,y+14*up,z+c*14*on,.9,5],...rough?[]:[[x-s*9*on,y-9*up,z-c*9*on,.5,5]]]});
  });
  if (stands) {const {x,y,z}=path[0];out.unshift({seconds:stands,down:0,parts:[[x,y,z,1.2,5],[x,y-7,z,.8,5],[x,y+12,z,.5,5]]});}
  const parts=lies.map(({x,y,z,weight,under=0})=>[x,y,z,weight,8,under]);
  out.push({seconds:GOES,down:1,parts},{seconds:LIES-GOES,down:2,parts});
  return out.filter(m=>m.seconds>0);
}
/** Where a path is asked for: every STEP seconds of it, and its end. */
export const timesOf=end=>Array.from({length:Math.ceil(end/STEP)+1},(_,i)=>Math.min(end,i*STEP));

/** The longest it is out of sight on end, seconds. open(part,down): is the way to that part free at that moment? */
export function lostFor(moments,open) {
  let on=0,most=0;
  for (const {seconds,down,parts} of moments) {
    let seen=0,all=0;
    for (const p of parts) {all+=p[3];if (open(p,down)) seen+=p[3];}
    on=seen<LEAST*all?on+seconds:0;
    if (on>most) most=on;
  }
  return most;
}
/** What that takes from a place, of what shows from there (0..1): nothing for a moment behind a corner, and the more the longer it is. */
export const costOf=(seconds,each=.28,most=.9)=>seconds<=ENOUGH?0:Math.min(most,.12+each*(seconds-ENOUGH));
