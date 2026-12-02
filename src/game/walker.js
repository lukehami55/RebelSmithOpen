// On-foot movement: an upright capsule with acceleration, sprint, variable jump, step-up,
// slopes, and collision with buildings, trees, vehicles. Pure apart from the world callbacks.
import {clamp,damp,smoothstep} from './core/math.js';
import {discOverlap,insideRing} from './physics/shapes.js';
import {surfaceOf} from './physics/surfaces.js';
import {cadenceOf} from './character/pose.js';

export const WALK=2.0,JOG=4.1,SPRINT=6.6,AIM=1.7,RADIUS=.3,HEIGHT=1.8,STEP_UP=.42,GRAVITY=15.5,JUMP=5.2;
const hit={depth:0,nx:0,nz:0,px:0,pz:0};

export function createWalker(world) {
  const s={x:0,y:0,z:0,vx:0,vy:0,vz:0,grounded:true,airTime:0,sprinting:false,aiming:false,phase:0,time:0,landing:0,surface:'ground',steps:0,landed:0,holding:false,coyote:0,queued:0,speed:0,pushed:0};
  let floorY=0,smoothY=0,lastHalf=0;

  function floorAt(x,z,y,near) {
    const g=world.groundAt(x,z,y+.6);
    if (!g) return null;
    let top=g.y,surface=g.surface,ny=g.ny,nx=g.nx,nz=g.nz;
    for (const c of near) { // stand on roofs, walls, boxes
      if (c.gone || c.y1<=top || c.y1>y+STEP_UP) continue;
      const on=c.type==='cylinder'?(x-c.x)**2+(z-c.z)**2<c.r*c.r:insideRing(c.ring,x,z);
      if (on) {top=c.y1;surface='building';nx=nz=0;ny=1;}
    }
    floor.y=top;floor.surface=surface;floor.nx=nx;floor.ny=ny;floor.nz=nz;
    return floor;
  }
  const floor={y:0,surface:'ground',nx:0,ny:1,nz:0};

  function place(x,z,y=null) {
    const g=world.groundAt(x,z,y===null?undefined:y+1);
    Object.assign(s,{x,z,y:g?g.y:y ?? 0,vx:0,vy:0,vz:0,grounded:true,airTime:0,landing:0});
    floorY=smoothY=s.y;
  }
  /** input: {moveX,moveY,sprint,jump,aim}; yaw of the view; bodies: vehicles as {x,y,z,yaw,length,width,vx,vz}. */
  function update(dt,input,yaw,bodies=[]) {
    s.time+=dt;
    if (!(world.ready?.(s.x,s.z) ?? true)) {s.holding=true;s.vx=s.vz=0;return;}
    s.holding=false;
    const steps=Math.max(1,Math.ceil(dt/(1/90)));
    for (let i=0;i<steps;i++) sub(dt/steps,input,yaw,bodies,i===0);
    // Foot cadence from distance, so feet match the ground.
    s.speed=Math.hypot(s.vx,s.vz);
    const before=s.phase;
    if (s.grounded) s.phase+=cadenceOf(s.speed)*dt;
    const half=Math.floor(s.phase*2);
    if (half!==lastHalf && s.grounded && s.speed>.4) s.steps++;
    lastHalf=half;
    void before;
    s.landing=damp(s.landing,0,7,dt);
  }
  function sub(dt,input,yaw,bodies,first) {
    const near=world.colliders(s.x,s.z,2.2) ?? [];
    let mx=input.moveX || 0,my=input.moveY || 0;
    const l=Math.hypot(mx,my);
    if (l>1) {mx/=l;my/=l;}
    s.aiming=!!input.aim;
    s.sprinting=!!input.sprint && my>.2 && !s.aiming;
    const top=s.aiming?AIM:s.sprinting?SPRINT:input.walk?WALK:JOG,swim=s.surface==='water'?.5:1;
    const fx=Math.sin(yaw),fz=Math.cos(yaw);
    // Right of +z is -x.
    const wx=(fx*my-fz*mx)*top*swim*(my<-.1?.8:1),wz=(fz*my+fx*mx)*top*swim*(my<-.1?.8:1);
    const rate=s.grounded?(l>.05?10:13):2.2;
    s.vx=damp(s.vx,wx,rate,dt);s.vz=damp(s.vz,wz,rate,dt);
    s.queued=input.jump && first?.14:Math.max(0,s.queued-dt);
    s.coyote=s.grounded?.1:Math.max(0,s.coyote-dt);
    if (s.queued>0 && s.coyote>0) {s.vy=JUMP;s.grounded=false;s.coyote=0;s.queued=0;s.airTime=0.001;}
    if (!s.grounded) {
      s.vy-=GRAVITY*dt*(s.vy>0 && input.jumpHeld===false?1.7:1);
      s.vy=Math.max(-45,s.vy);
      s.airTime+=dt;
    }
    s.x+=s.vx*dt;s.z+=s.vz*dt;s.y+=s.vy*dt;
    // Walls.
    for (let pass=0;pass<2;pass++) for (const c of near) {
      if (c.gone || c.y1<=s.y+STEP_UP || c.y0>s.y+HEIGHT) continue;
      if (discOverlap(c,s.x,s.z,RADIUS,hit)) push(hit,0,0);
    }
    for (const b of bodies) {
      if (Math.abs(b.y-s.y)>1.6) continue;
      const dx=s.x-b.x,dz=s.z-b.z;
      if (dx*dx+dz*dz>(b.length/2+1)**2) continue;
      const c=Math.cos(b.yaw),sn=Math.sin(b.yaw),lx=dx*c-dz*sn,lz=dx*sn+dz*c,hx=b.width/2,hz=b.length/2;
      const qx=clamp(lx,-hx,hx),qz=clamp(lz,-hz,hz);
      let ox=lx-qx,oz=lz-qz,d=Math.hypot(ox,oz);
      if (d>=RADIUS) continue;
      if (d<1e-5) { // centre inside: leave by the nearest side
        const px=hx-Math.abs(lx),pz=hz-Math.abs(lz);
        if (px<pz) {ox=Math.sign(lx) || 1;oz=0;d=-px;} else {ox=0;oz=Math.sign(lz) || 1;d=-pz;}
      } else {ox/=d;oz/=d;}
      hit.nx=ox*c+oz*sn;hit.nz=-ox*sn+oz*c;hit.depth=RADIUS-d;
      const bv=(b.vx || 0)*hit.nx+(b.vz || 0)*hit.nz;
      push(hit,b.vx || 0,b.vz || 0);
      if (bv>2.5) {s.pushed=Math.max(s.pushed,bv);if (s.grounded) {s.vy=Math.min(3.5,bv*.3);s.grounded=false;}}
    }
    // Floor.
    const f=floorAt(s.x,s.z,s.y,near);
    if (!f) {s.vy=0;s.holding=true;return;}
    s.surface=f.surface;
    if (s.grounded) {
      const drop=s.y-f.y;
      if (drop>.55) {s.grounded=false;s.vy=0;s.airTime=0;} else {
        // Glide up and down steps instead of snapping.
        const rate=f.y>s.y?18:22;
        s.y=damp(s.y,f.y,rate,dt);
        if (Math.abs(s.y-f.y)>.3) s.y=f.y+Math.sign(s.y-f.y)*.3;
        s.vy=0;
        if (f.ny<.62) { // too steep: slide
          const k=14*(.62-f.ny+.1)*dt;
          s.vx+=f.nx*k*6;s.vz+=f.nz*k*6;
        }
      }
    } else if (s.y<=f.y && s.vy<=0) {
      const impact=-s.vy;
      s.landed=Math.max(s.landed,impact);
      s.landing=clamp((impact-2)/7,0,1);
      s.y=f.y;s.vy=0;s.grounded=true;s.airTime=0;
      if (impact>6) {s.vx*=.55;s.vz*=.55;}
    }
  }
  function push(h,bvx,bvz) {
    s.x+=h.nx*h.depth;s.z+=h.nz*h.depth;
    const vn=(s.vx-bvx)*h.nx+(s.vz-bvz)*h.nz;
    if (vn<0) {s.vx-=vn*h.nx;s.vz-=vn*h.nz;}
  }
  return {state:s,place,update,
    step:()=>surfaceOf(s.surface).step,
    body:()=>({x:s.x,y:s.y,z:s.z,r:RADIUS,vx:s.vx,vz:s.vz}),
    slow:()=>smoothstep(0,1,s.landing),floorY:()=>floorY};
}
