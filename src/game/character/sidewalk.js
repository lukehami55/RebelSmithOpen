import {discOverlap} from '../physics/shapes.js';

const hit={};
// Keep local static geometry while the walker stays inside the search disc.
// The query returns fresh storage, so do not ask for every pedestrian every frame.
function nearby(p,world) {
  if (!p.walls || (p.x-p.wallX)**2+(p.z-p.wallZ)**2>1 || p.t>p.wallUntil) {
    p.walls=world.colliders(p.x,p.z,3.2) ?? [];
    p.wallX=p.x;p.wallZ=p.z;p.wallUntil=p.t+1;
  }
  return p.walls;
}
const solid=(c,y)=>!c.gone && !c.open && c.y1>y+.32 && c.y0<y+1.72;

// A shoulder's width plus arm swing. Look ahead to ease away before contact.
export function clearSide(p,world,pt,side) {
  const x=pt.x-pt.dz*side+pt.dx*p.dir,z=pt.z+pt.dx*side+pt.dz*p.dir;
  for (const c of nearby(p,world)) {
    if (!solid(c,p.y) || !discOverlap(c,x,z,.68,hit)) continue;
    const outward=hit.nz*pt.dx-hit.nx*pt.dz;
    if (Math.abs(outward)>.25) return side+Math.sign(outward)*Math.min(.9,hit.depth/Math.abs(outward));
    if (c.type==='cylinder') return side+.8*p.dir;
  }
  return side;
}

// Over a carriageway people step out, about 1.6 m/s.
export const BRISK=1.6;
function turnBack(p) {
  p.speed=0;
  if (p.joint) {p.path=p.joint.from;p.s=p.joint.s;p.dir=p.joint.dir;p.joint=null;}
  p.dir=-p.dir;
}

// Resolve the real step as well. A path may go completely through a building,
// so limit the lead of the path target and turn around at a closed end.
export function clearStep(p,world,x,z,dt) {
  let blocked=false;
  const walls=nearby(p,world);
  for (const c of walls) {
    if (!solid(c,p.y) || !discOverlap(c,p.x,p.z,.51,hit)) continue;
    p.x+=hit.nx*hit.depth;p.z+=hit.nz*hit.depth;
    if (hit.nx*Math.sin(p.yaw)+hit.nz*Math.cos(p.yaw)<-.65) blocked=true;
  }
  p.blockTime=blocked?(p.blockTime ?? 0)+dt:0;
  if (p.blockTime>.35) {p.blockTime=0;turnBack(p);}
  // Never catch up to a changed route by teleporting sideways.
  const dx=p.x-x,dz=p.z-z,limit=(p.pace+.9)*dt;
  if (dx*dx+dz*dz>limit*limit) {
    const k=limit/Math.hypot(dx,dz);
    p.x=x+dx*k;p.z=z+dz*k;
  }
  return blocked;
}

// Sweep the next steps through each car's moving footprint. Include its tail
// after the centre has passed and slow turns across the mouth of a slip lane.
export function unsafeCrossing(p,vehicles,dx=Math.sin(p.yaw),dz=Math.cos(p.yaw),ahead=2) {
  for (const v of vehicles) {
    const x=p.x-v.x,z=p.z-v.z;
    if (Math.abs(p.y-v.y)>2 || x*x+z*z>45*45) continue;
    const c=Math.cos(v.yaw),s=Math.sin(v.yaw),vx=dx*p.pace-v.vx,vz=dz*p.pace-v.vz;
    let enter=0,leave=ahead;
    for (let axis=0;axis<2;axis++) {
      const a=axis?x*s+z*c:x*c-z*s,b=axis?vx*s+vz*c:vx*c-vz*s,r=(axis?v.length:v.width)*.5+.48;
      if (Math.abs(b)<.001) {if (Math.abs(a)>r) leave=-1;}
      else {
        const t=-a/b,h=r/Math.abs(b);
        enter=Math.max(enter,t-h);leave=Math.min(leave,t+h);
      }
    }
    if (leave>=enter) {p.watch=Math.atan2(-x,-z);return true;}
  }
  return false;
}

// Face the traffic while waiting, but keep testing along the route. Once
// committed, clear the road even if the signal changes during the crossing.
export function waitAtCurb(p,world,traffic,vehicles,dt,dx,dz) {
  if (p.onRoad || p.path.lane && !p.joint) {
    p.curb=false;p.crossing=p.intent=null;p.clearIn=0;
    return false;
  }
  if (!(p.curbAt>p.t)) {
    const reach=Math.max(1.4,p.pace*.85);
    p.curb=world.groundAt(p.x+dx*reach,p.z+dz*reach,p.y+1)?.surface==='road';
    if (p.curb) {
      let length=reach;
      while (length<24 && world.groundAt(p.x+dx*(length+.65),p.z+dz*(length+.65),p.y+1)?.surface==='road') length+=.65;
      const intent=p.intent ??= {};
      intent.dx=dx;intent.dz=dz;intent.length=length+.65;
      const may=traffic.canCross?traffic.canCross(p.x,p.z,dx,dz,intent.length,p.pace,!p.joint):true;
      intent.permitted=may===true;
      // A road nobody walks over: back the way they came.
      if (may===null) {turnBack(p);p.curb=false;p.crossing=p.intent=null;p.clearIn=0;p.curbAt=p.t+1.5;return false;}
    } else p.intent=null;
    p.curbAt=p.t+.15;
  }
  const intent=p.intent;
  if (!intent) {p.crossing=null;p.clearIn=0;return false;}
  const permitted=intent.permitted;
  p.crossing=permitted?intent:null;
  p.watch=null;
  // Nobody steps out with a car this side of three seconds off.
  const unsafe=unsafeCrossing(p,vehicles,dx,dz,3) || traffic.cars && unsafeCrossing(p,traffic.cars,dx,dz,3);
  if (!permitted || unsafe) p.clearIn=.32;
  else p.clearIn=Math.max(0,(p.clearIn ?? 0)-dt);
  return p.clearIn>0;
}
