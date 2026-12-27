// Body collisions for the player car: a set of discs along the body against world
// colliders and against other vehicles, with impulses at the contact point.
import {discOverlap} from './shapes.js';
import {Soup,sphereSoup} from './solid.js';

// [x, z, radius] in the body frame. Big discs fill the middle, small ones square off the corners.
export const DISCS=[[0,1.25,.9],[0,0,.9],[0,-1.25,.9],[.7,1.96,.24],[-.7,1.96,.24],[.7,-1.96,.24],[-.7,-1.96,.24],[0,1.98,.26],[0,-1.98,.26]];
const hit={depth:0,nx:0,nz:0,px:0,pz:0};

/** Whether wheels can stand on a collider: roofs lower than `under` and rubble, not what is too low to be a roof. A fence is no floor: from the
 *  bank of a ditch its top is within a wheel's reach, and a car that ran along it was thrown three metres up. */
export const carries=(c,under,ground)=>!c.gone && !c.open && !c.face && c.kind!=='car' && c.kind!=='fence' && c.kind!=='net' && (c.type==='prism' || c.r>1) && c.y1<under && (c.kind==='rubble' || c.y1>ground+1.2);

/**
 * Push the car out of colliders and bounce it. `onHit({speed,x,y,z,nx,nz,collider})` may return true
 * when the collider breaks, which lets the car through with a speed loss.
 */
export function collideWorld(car,colliders,onHit,broken,world=null) {
  const s=car.state,a=car.axes,low=s.y+(car.spec.low ?? -.36),high=s.y+(car.spec.high ?? .85),discs=car.spec.discs ?? DISCS,foot=s.y-car.spec.cg;
  let worst=0,open=false;
  const drawnHere=world?.solids?.indexed?.(s.x,s.z) ?? false;
  for (const c of colliders) {
    if (c.face && drawnHere) {open=true;continue;} // rock: a pillar stands a step before or behind its ledges
    if (c.gone || c.kind==='car' || c.y0>high || c.y1<low || broken?.has(c)) continue;
    if (c.open) {open=true;continue;} // a broken building: what is left of it is met as drawn, below
    if (c.kind==='rubble' && c.y1<foot+.5) continue; // driven over
    for (const [ox,oz,r] of discs) {
      const cx=s.x+a[0]*ox+a[6]*oz,cz=s.z+a[2]*ox+a[8]*oz;
      if (!discOverlap(c,cx,cz,r,hit)) continue;
      const rx=hit.px-s.x,rz=hit.pz-s.z,py=Math.min(s.y+.05,c.y1);
      const vx=s.vx+s.wy*rz,vz=s.vz-s.wy*rx,vn=vx*hit.nx+vz*hit.nz;
      if (vn<0) {
        const speed=-vn;
        if (onHit?.({speed,x:hit.px,y:py,z:hit.pz,nx:hit.nx,nz:hit.nz,collider:c})) {
          broken?.add(c);
          s.vx*=.9;s.vz*=.9;
          break;
        }
        resolve(car,hit,rx,py-s.y,rz,vx,vz,vn,speed>3?.18:0,.4,Infinity);
        worst=Math.max(worst,speed);
      }
      s.x+=hit.nx*hit.depth;s.z+=hit.nz*hit.depth;
    }
  }
  if (world) worst=Math.max(worst,drawn(car,world,open,onHit,broken));
  return worst;
}
const soup=new Soup(),touch={depth:0,nx:0,ny:0,nz:0};
/** Against what is drawn of broken buildings, and the flanks of rubble too steep to climb. */
function drawn(car,world,open,onHit,broken) {
  const s=car.state,a=car.axes,discs=car.spec.discs ?? DISCS,foot=s.y-car.spec.cg;
  let worst=0;
  if (open && world.solids) {
    const r=Math.hypot(car.spec.length ?? 4.6,car.spec.width ?? 1.9)/2+.5;
    soup.clear();world.solids.gather(s.x-r,foot+.35,s.z-r,s.x+r,foot+1.3,s.z+r,soup);
  }
  for (const [ox,oz,rr] of discs) {
    const cx=s.x+a[0]*ox+a[6]*oz,cz=s.z+a[2]*ox+a[8]*oz;
    let found=false;
    if (open && soup.count) for (const h of [.55,1.05]) if (sphereSoup(soup,cx,foot+h,cz,rr,touch) && Math.abs(touch.ny)<.75) {
      const l=Math.hypot(touch.nx,touch.nz) || 1;
      hit.nx=touch.nx/l;hit.nz=touch.nz/l;hit.depth=touch.depth;hit.px=cx-hit.nx*rr;hit.pz=cz-hit.nz*rr;found=true;break;
    }
    if (!found && world.rubble?.wall(cx,cz,foot,rr,hit,.55,.42)) {hit.px=cx-hit.nx*rr;hit.pz=cz-hit.nz*rr;found=true;}
    if (!found) continue;
    const rx=hit.px-s.x,rz=hit.pz-s.z,vx=s.vx+s.wy*rz,vz=s.vz-s.wy*rx,vn=vx*hit.nx+vz*hit.nz;
    if (vn<0) {
      const speed=-vn,c=open?world.solids?.colliderAt?.(hit.px,foot+.8,hit.pz) ?? null:null;
      if (c && !broken?.has(c) && onHit?.({speed,x:hit.px,y:foot+.8,z:hit.pz,nx:hit.nx,nz:hit.nz,collider:c})) {broken?.add(c);s.vx*=.9;s.vz*=.9;continue;}
      resolve(car,hit,rx,foot+.6-s.y,rz,vx,vz,vn,speed>3?.12:0,.5,Infinity);
      worst=Math.max(worst,speed);
    }
    s.x+=hit.nx*hit.depth;s.z+=hit.nz*hit.depth;
  }
  return worst;
}

function resolve(car,h,rx,ry,rz,vx,vz,vn,restitution,friction,otherMass,other) {
  const {mass,inertia}=car.spec,rn=rx*h.nz-rz*h.nx,tx=-h.nz,tz=h.nx,rt=rx*tz-rz*tx;
  let k=1/mass+rn*rn/inertia[1],kt=1/mass+rt*rt/inertia[1];
  if (other) {
    const ox=h.px-other.x,oz=h.pz-other.z,on=ox*h.nz-oz*h.nx;
    k+=1/otherMass+on*on/(otherMass*1.8);kt+=1/otherMass;
  }
  const j=-(1+restitution)*vn/k,vt=vx*tx+vz*tz;
  let jt=-vt/kt;
  jt=Math.max(-j*friction,Math.min(j*friction,jt));
  const jx=h.nx*j+tx*jt,jz=h.nz*j+tz*jt;
  // Crashes are applied low so the car slews and dips rather than flipping over.
  car.impulse(jx,0,jz,car.state.x+rx,car.state.y+ry*.25,car.state.z+rz);
  if (other) {
    const ox=h.px-other.x,oz=h.pz-other.z;
    other.vx-=jx/otherMass;other.vz-=jz/otherMass;
    other.wy-=(oz*jx-ox*jz)/(otherMass*1.8);
  }
  return j;
}

const pseudo={type:'cylinder',x:0,z:0,r:0,y0:0,y1:0};
/**
 * Against another vehicle {x,y,z,yaw,vx,vz,wy,length,width,mass}: mutual impulses, both pushed apart.
 * Returns the closing speed, or 0.
 */
export function collideVehicle(car,o,onHit,pushOther=true) {
  const s=car.state,a=car.axes,discs=car.spec.discs ?? DISCS;
  if (Math.hypot(s.x-o.x,s.z-o.z)>(o.length+(car.spec.length ?? 4.5))/2+1 || s.y+(car.spec.high ?? .85)<o.y+.1 || s.y+(car.spec.low ?? -.36)>o.y+(o.height ?? 1.5)) return 0;
  const fx=Math.sin(o.yaw),fz=Math.cos(o.yaw),n=Math.max(3,Math.round(o.length/1.4)),or=o.width/2*.96;
  let worst=0;
  for (let k=0;k<n;k++) {
    const along=(k/(n-1)-.5)*(o.length-or*2);
    for (const [ox,oz,r] of discs) {
      pseudo.x=o.x+fx*along;pseudo.z=o.z+fz*along;pseudo.r=or;
      const cx=s.x+a[0]*ox+a[6]*oz,cz=s.z+a[2]*ox+a[8]*oz,dx=cx-pseudo.x,dz=cz-pseudo.z,d=Math.hypot(dx,dz),reach=r+or;
      if (d>=reach || d<1e-5) continue;
      hit.nx=dx/d;hit.nz=dz/d;hit.depth=reach-d;hit.px=pseudo.x+hit.nx*or;hit.pz=pseudo.z+hit.nz*or;
      const rx=hit.px-s.x,rz=hit.pz-s.z,qx=hit.px-o.x,qz=hit.pz-o.z;
      const vx=s.vx+s.wy*rz-(o.vx+o.wy*qz),vz=s.vz-s.wy*rx-(o.vz-o.wy*qx),vn=vx*hit.nx+vz*hit.nz;
      if (vn<0) {
        resolve(car,hit,rx,0,rz,vx,vz,vn,.12,.35,o.mass,pushOther?o:null);
        if (-vn>worst) {worst=-vn;onHit?.({speed:-vn,x:hit.px,y:s.y,z:hit.pz,nx:hit.nx,nz:hit.nz,vehicle:o});}
      }
      const share=pushOther?o.mass/(o.mass+car.spec.mass):1;
      s.x+=hit.nx*hit.depth*share;s.z+=hit.nz*hit.depth*share;
      if (pushOther) {o.x-=hit.nx*hit.depth*(1-share);o.z-=hit.nz*hit.depth*(1-share);}
    }
  }
  return worst;
}
