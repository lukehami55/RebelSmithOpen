// How bodies behave in water. Pure: they read the world, change the state they are given,
// and report what happened so the caller can play effects.
//   const swim=createSwim(world);
//   swim.update(dt,walker.state,input,yaw)  after the walker's own step; see below
//   carInWater(world,car,memory,dt), droneInWater(world,state,memory,dt)
import {discOverlap,insideRing} from '../physics/shapes.js';

export const WADE=.25,CHEST=1.28,FLOAT=1.42,STROKE=1.35,SPRINT=2.3,HOIST=1.15;
const hit={depth:0,nx:0,nz:0,px:0,pz:0},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),damp=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt);

/** Speed factor of wading at a depth: knee deep slows a little, waist deep a lot. */
export const wadeFactor=depth=>depth<=WADE?1:1-.62*clamp((depth-WADE)/(CHEST-WADE),0,1);

/** Highest thing to climb on at a point, between `low` and `high`: dock, pool edge, boat, bank. */
export function ledgeAt(world,x,z,low,high) {
  let best=null;
  const g=world.groundAt(x,z,high-.6);
  if (g && g.y>low && g.y<=high && g.surface!=='water') best=g.y;
  for (const c of world.colliders(x,z,.4) ?? []) {
    if (c.gone || c.y1<low || c.y1>high || best!==null && c.y1<=best) continue;
    if (c.type==='cylinder'?(x-c.x)**2+(z-c.z)**2<c.r*c.r:insideRing(c.ring,x,z)) best=c.y1;
  }
  return best;
}

/**
 * state: {x,y,z,vx,vy,vz,grounded,...} with y at the feet. input: {moveX,moveY,sprint,jump,jumpHeld,crouch}.
 * mode 'dry' leaves the state alone; 'wade' scales the walker's speed (read `factor`);
 * 'swim' owns the state: skip the walker's step while `active` is true.
 * events since the last call: entered (impact speed), stroke (a stroke began), left.
 */
export function createSwim(world) {
  const s={mode:'dry',active:false,depth:0,level:0,factor:1,phase:0,dive:0,hoist:null,entered:0,stroke:false,left:false,kind:'',speed:0};
  let wet=0;
  function update(dt,body,input,yaw) {
    s.entered=0;s.stroke=false;s.left=false;
    if (s.hoist) return climb(dt,body);
    const w=world.waterAt?.(body.x,body.z),depth=w?w.y-body.y:0,before=s.mode;
    if (!w || depth<=0) {s.mode='dry';s.active=false;s.factor=1;s.depth=0;wet=0;if (before!=='dry') s.left=true;return s;}
    s.level=w.y;s.depth=depth;s.kind=w.kind;
    if (!wet && body.vy<-2) s.entered=-body.vy;
    else if (!wet && before==='dry') s.entered=Math.hypot(body.vx,body.vz)*.4;
    wet=1;
    // Swim where the bed is out of reach, or while still sinking from a fall; stand up again in the shallows.
    const deep=s.mode==='swim'?w.depth>CHEST-.12:w.depth>CHEST && depth>CHEST-.3;
    if (!deep) {
      s.mode='wade';s.active=false;s.factor=wadeFactor(Math.min(depth,w.depth));
      if (before==='swim') {const g=world.groundAt(body.x,body.z,body.y+.8);if (g && body.y-g.y<.9) {body.y=g.y;body.vy=0;body.grounded=true;}}
      return s;
    }
    s.mode='swim';s.active=true;s.factor=0;
    const l=Math.hypot(input.moveX || 0,input.moveY || 0),mx=(input.moveX || 0)/Math.max(1,l),my=(input.moveY || 0)/Math.max(1,l),fx=Math.sin(yaw),fz=Math.cos(yaw);
    const top=input.sprint && my>.2?SPRINT:STROKE,pulse=1+.22*Math.sin(s.phase*Math.PI*2);
    const wx=(fx*my-fz*mx)*top*pulse+(w.flowX ?? 0),wz=(fz*my+fx*mx)*top*pulse+(w.flowZ ?? 0);
    body.vx=damp(body.vx,wx,l>.05?2.6:1.5,dt);body.vz=damp(body.vz,wz,l>.05?2.6:1.5,dt);
    // Buoyancy pulls the body to floating height; crouch dives, jump surfaces.
    s.dive=damp(s.dive,input.crouch?Math.max(0,w.depth-1.1):0,input.crouch?.9:2.2,dt);
    const rest=w.y-FLOAT-s.dive+(l>.05?.12:.04*Math.sin(s.phase*6.28));
    const gap=rest-body.y;
    body.vy+=(clamp(gap*9,-9,11)-body.vy*3.4)*dt*1.6;
    if (body.y>rest+.4) body.vy-=9.8*dt;
    body.x+=body.vx*dt;body.y+=body.vy*dt;body.z+=body.vz*dt;
    const bed=world.groundAt(body.x,body.z,w.y-.5);
    if (bed && body.y<bed.y) {body.y=bed.y;body.vy=Math.max(0,body.vy);}
    for (let pass=0;pass<2;pass++) for (const c of world.colliders(body.x,body.z,1.4) ?? []) if (!c.gone && c.y1>body.y+.5 && c.y0<body.y+1.7) push(body,c);
    const old=s.phase;
    s.speed=Math.hypot(body.vx-(w.flowX ?? 0),body.vz-(w.flowZ ?? 0));
    s.phase+=(l>.05?.75+.35*(top/SPRINT):.35)*dt;
    s.stroke=l>.05 && Math.floor(s.phase*2)!==Math.floor(old*2);
    body.grounded=false;body.airTime=0;
    // Reach for a dock, a pool edge, a ladder or the bank.
    if (my>.3 || input.jump) for (const d of [.55,.85]) {
      const px=body.x+fx*d,pz=body.z+fz*d,y=ledgeAt(world,px,pz,w.y-.5,w.y+HOIST);
      if (y===null || y<w.y-.12 && world.waterAt(px,pz)) continue;
      if (y-w.y>.55 && !input.jump) continue;
      s.hoist={t:0,x0:body.x,y0:body.y,z0:body.z,x1:body.x+fx*(d+.15),y1:y,z1:body.z+fz*(d+.15)};
      break;
    }
    return s;
  }
  function climb(dt,body) {
    const h=s.hoist,u=Math.min(1,(h.t+=dt/.75)),rise=Math.min(1,u*1.5),over=Math.max(0,(u-.35)/.65);
    body.x=h.x0+(h.x1-h.x0)*over;body.z=h.z0+(h.z1-h.z0)*over;body.y=h.y0+(h.y1-h.y0)*(rise*rise*(3-2*rise));
    body.vx=body.vy=body.vz=0;body.grounded=false;
    s.active=true;s.mode='swim';
    if (u>=1) {s.hoist=null;s.active=false;s.mode='dry';s.left=true;wet=0;body.grounded=true;body.y=h.y1;}
    return s;
  }
  function push(body,c) {
    if (!discOverlap(c,body.x,body.z,.3,hit)) return;
    body.x+=hit.nx*hit.depth;body.z+=hit.nz*hit.depth;
    const vn=body.vx*hit.nx+body.vz*hit.nz;
    if (vn<0) {body.vx-=vn*hit.nx;body.vz-=vn*hit.nz;}
  }
  return {state:s,update,reset() {Object.assign(s,{mode:'dry',active:false,factor:1,hoist:null,dive:0});wet=0;}};
}

/**
 * A car in water. memory: {} kept per car. car: {x,y,z,vx,vy,vz} with y at the wheels' contact height.
 * Returns null when dry, else {lift: upward acceleration, drag: fraction of velocity lost per second,
 * power: engine factor 0..1, flood: 0..1, entered: impact speed or 0, sunk, level, depth}.
 */
export function carInWater(world,car,memory,dt) {
  const w=world.waterAt?.(car.x,car.z),depth=w?w.y-car.y:0;
  if (!w || depth<.06) {
    memory.wet=false;
    // Water drains once it is out.
    memory.flood=Math.max(0,(memory.flood ?? 0)-dt*.08);
    return null;
  }
  const entered=memory.wet?0:Math.hypot(car.vx,car.vy ?? 0,car.vz);
  memory.wet=true;
  // The cabin fills in about nine seconds, faster the deeper it sits.
  memory.flood=Math.min(1,(memory.flood ?? 0)+dt*(depth>.55?.08+Math.min(.1,depth*.05):0));
  if (depth>.75) memory.drowned=true;
  const sunk=memory.flood>.98,g=9.81,ride=.62+memory.flood*1.6; // draught at which it floats
  const lift=sunk?g*.55:clamp(depth/ride,0,1.9)*g;
  return {lift:Math.min(lift,g*1.9),drag:1.2+Math.min(3.2,depth*2.4),power:memory.drowned?0:clamp(1-(depth-.3)/.45,0,1),flood:memory.flood,entered,sunk,level:w.y,depth,flowX:w.flowX,flowZ:w.flowZ};
}

/**
 * A drone near water. Skips off the surface at speed, ditches when slow or driven under.
 * Returns {event:'skim'|'ditch'|null, level}. While memory.down it floats: hold the motors off until lifted clear.
 */
export function droneInWater(world,s,memory,dt,{radius=.3,climb=0}={}) {
  const w=world.waterAt?.(s.x,s.z);
  if (!w || s.y-radius>w.y) {memory.under=0;if (memory.down && s.y-radius>w?.y+.3) memory.down=false;return {event:null,level:w?.y ?? null};}
  const flat=Math.hypot(s.vx,s.vz);
  let event=null;
  memory.under=(memory.under ?? 0)+dt;
  if (!memory.down) {
    if (s.vy<0 && flat>6 && s.vy>-7) {s.vy=-s.vy*.55+.6;s.vx*=.9;s.vz*=.9;event='skim';}
    else if (s.vy<-3 || memory.under>.35 && climb<=0) {memory.down=true;event='ditch';}
  }
  if (memory.down) {
    // Floats on its arms, drifting.
    s.vx+=((w.flowX ?? 0)-s.vx)*Math.min(1,dt*2.5);s.vz+=((w.flowZ ?? 0)-s.vz)*Math.min(1,dt*2.5);
    s.vy+=((w.y+.06-s.y)*8-s.vy*4)*dt;
    if (climb>.2) {memory.down=false;s.vy=2.2;}
  } else if (s.y-radius<w.y) {s.y=w.y+radius;s.vy=Math.max(s.vy,0);}
  return {event,level:w.y};
}
