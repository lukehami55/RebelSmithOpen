// What the tracker sends, checked and turned into a launch. Pure.
//   {"type":"shot","x":0.53,"y":-0.025,"speed":62,"motion":[0.2,7,61.6],"depth":3.35,"height":0.11,"contactX":0.2}
// x, y: where on the screen (0..1 across it, y up from its lower edge), metres and m/s elsewhere.
import {screenHeight} from './disc/flight.js';
const G=9.81,FASTEST=110,SLOWEST=.3;
// Only where the metric contact is missing: an ordinary simulator room.
const ROOM={depth:3.2,width:4,height:2.4,foot:.15};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const number=v=>typeof v==='number' && Number.isFinite(v)?v:null;

/** A message from the launcher (an object, or its JSON text) as a shot, or null when it is anything else. */
export function readShot(data,rejected=null) {
  let m=data;
  if (typeof m==='string') {try {m=JSON.parse(m);} catch {return null;}}
  if (!m || typeof m!=='object' || m.type!=='shot') return null;
  const v=Array.isArray(m.motion) && m.motion.length===3 && m.motion.every(k=>number(k)!==null)?m.motion.slice():null;
  // A ball that reached the screen was moving toward it; a reading that says otherwise measured nothing.
  const pace=v?Math.hypot(...v):0,motion=v && v[2]>0 && pace>=SLOWEST && pace<=FASTEST?v:null;
  const speed=number(m.speed),fast=speed!==null && speed>=SLOWEST && speed<=FASTEST;
  if (!motion && !fast) {rejected?.();return null;}
  return {motion,speed:fast?speed:pace,x:number(m.x),y:number(m.y),depth:number(m.depth),height:number(m.height),contactX:number(m.contactX)};
}

/**
 * Launch of a shot: {side, up, forward} m/s, release height above the floor, and the time the ball took to reach the screen.
 * A measured motion is the launch. Without one, the ball went from its tee (or the hand) to the contact at the measured speed.
 */
export function launchOf(shot,ball) {
  const depth=shot.depth>.3?shot.depth:ROOM.depth;
  const across=shot.contactX ?? (shot.x!==null?(shot.x-.5)*ROOM.width:0);
  const high=shot.height ?? (shot.y!==null?ROOM.foot+shot.y*ROOM.height:null);
  const floor=ball.radius;
  if (shot.motion) {
    const [side,up,forward]=shot.motion,time=Math.min(1.5,depth/forward);
    // Thrown: the hand was wherever this flight, run backwards from the contact, began.
    const delta=ball.flight && high!==null?screenHeight({side,up,forward},depth,ball):null;
    const release=ball.ground?floor:high===null?ball.release:clamp(high-(delta ?? (up*time-G*time*time/2)),.2,2.6);
    return {side,up,forward,release,time};
  }
  const release=ball.ground?floor:ball.release,rise=(high ?? release)-release,reach=Math.hypot(depth,across),v2=shot.speed**2;
  // The flatter of the two arcs through the contact. Out of reach of any arc, or still on the floor: it rolled there.
  const under=v2*v2-G*(G*reach*reach+2*rise*v2);
  const angle=ball.ground && (under<0 || rise<.08)?0:under<0?Math.PI/4:Math.atan((v2-Math.sqrt(under))/(G*reach));
  if (ball.flight && under>=0) {
    // Solve the low trajectory through a measured screen contact at fixed speed.
    let lo=-.7,hi=Math.min(.86,angle+.12);
    for (let i=0;i<14;i++) {
      const a=(lo+hi)/2,v=Math.cos(a)*shot.speed;
      const h=screenHeight({side:v*across/reach,up:Math.sin(a)*shot.speed,forward:v*depth/reach},depth,ball);
      if (h===null) break;
      if (Math.abs(h-rise)<.002) return {side:v*across/reach,up:Math.sin(a)*shot.speed,forward:v*depth/reach,release,time:reach/v};
      if (h<rise) lo=a;else hi=a;
    }
  }
  const flat=Math.cos(angle)*shot.speed;
  return {side:flat*across/reach,up:Math.sin(angle)*shot.speed,forward:flat*depth/reach,release,time:Math.min(1.5,reach/flat)};
}

/** The launch in the world, facing yaw (forward = sin, cos; right hand = -cos, sin). */
export function worldVelocity({side,up,forward},yaw) {
  const s=Math.sin(yaw),c=Math.cos(yaw);
  return {vx:s*forward-c*side,vy:up,vz:c*forward+s*side};
}
