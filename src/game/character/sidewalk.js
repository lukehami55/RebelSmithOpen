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
  if (p.blockTime>.35) {
    p.blockTime=0;p.speed=0;
    if (p.joint) {
      p.path=p.joint.from;p.s=p.joint.s;p.dir=p.joint.dir;p.joint=null;
    }
    p.dir=-p.dir;
  }
  // Never catch up to a changed route by teleporting sideways.
  const dx=p.x-x,dz=p.z-z,limit=(p.pace+.9)*dt;
  if (dx*dx+dz*dz>limit*limit) {
    const k=limit/Math.hypot(dx,dz);
    p.x=x+dx*k;p.z=z+dz*k;
  }
  return blocked;
}

// At a curb let a car already too close to stop pass before stepping out.
export function unsafeCrossing(p,vehicles) {
  for (const v of vehicles) {
    const dx=p.x-v.x,dz=p.z-v.z;
    if (Math.abs(p.y-v.y)>2 || dx*dx+dz*dz>36*36) continue;
    const vv=v.vx*v.vx+v.vz*v.vz;
    if (vv<4) continue;
    const t=(dx*v.vx+dz*v.vz)/vv;
    if (t<0 || t>1.8) continue;
    const reach=Math.min(2.5,p.pace*t);
    const x=dx-v.vx*t+Math.sin(p.yaw)*reach,z=dz-v.vz*t+Math.cos(p.yaw)*reach;
    if (x*x+z*z<(v.width*.5+1)**2) return true;
  }
  return false;
}
