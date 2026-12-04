// How bodies behave in water. Pure: they read the world, change the state they are given,
// and report what happened so the caller can play effects.
//   const swim=createSwim(world);
//   swim.update(dt,walker.state,input,yaw,pitch,bodies)  before the walker's own step; see below
//   carInWater(world,car,memory,dt), droneInWater(world,state,memory,dt)
import {discOverlap,insideRing} from '../physics/shapes.js';

// Feet to hips of a standing person; the hips are what floats. HOIST: how high a swimmer can climb out.
export const HIP=.95,WADE=.25,CHEST=1.28,STROKE=1.45,SPRINT=2.4,DIVE=1.55,HOIST=1.35,MANTLE=2.1,BREATH=45;
const TREAD=.55,PRONE=.05; // hips below the surface, upright and lying
export const FLOAT=HIP+TREAD;
const SWIMMABLE=1.1,SHALLOW=.72; // where a moving swimmer starts, and where knees find the bed
const hit={depth:0,nx:0,nz:0,px:0,pz:0},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),damp=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt);

/** Push of a breaststroke under water through its cycle (mean 1): the arms' pull, then the kick; the glide carries. */
const bump=(u,a,b)=>u>a && u<b?Math.sin((u-a)/(b-a)*Math.PI):0;
export const thrust=p=>{const u=p-Math.floor(p);return .6+2*bump(u,.1,.28)+2.2*bump(u,.42,.56);};
/** Speed factor of wading at a depth: knee deep slows a little, waist deep a lot. */
export const wadeFactor=depth=>depth<=WADE?1:1-.5*clamp((depth-WADE)/(CHEST-WADE),0,1);

/** Is a point inside a body's outline grown by r? */
function within(b,x,z,r) {
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw),dx=x-b.x,dz=z-b.z;
  return Math.abs(dx*c-dz*s)<b.width/2+r && Math.abs(dx*s+dz*c)<b.length/2+r;
}
/** Highest thing to climb on at a point, between `low` and `high`: dock, pool edge, boat, bank. */
export function ledgeAt(world,x,z,low,high,bodies=[]) {
  let best=null;
  const g=world.groundAt(x,z,high-.6);
  if (g && !g.provisional && g.y>low && g.y<=high && g.surface!=='water') best=g.y;
  for (const c of world.colliders(x,z,.4) ?? []) {
    if (c.gone || c.standin || c.y1<low || c.y1>high || best!==null && c.y1<=best) continue; // a piece's top is no ledge
    if (c.type==='cylinder'?c.r>.25 && (x-c.x)**2+(z-c.z)**2<c.r*c.r:c.kind!=='fence' && insideRing(c.ring,x,z)) best=c.y1;
  }
  for (const b of bodies) if (b.deck!==undefined && b.deck>low && b.deck<=high && (best===null || b.deck>best) && within(b,x,z,-.1)) best=b.deck;
  return best;
}
/** Room to stand up at a point. */
function roomAt(world,x,z,y) {
  for (const c of world.colliders(x,z,.35) ?? []) if (!c.gone && c.kind!=='car' && c.y1>y+.45 && c.y0<y+1.6 && discOverlap(c,x,z,.22,hit)) return false;
  return true;
}

/**
 * state: {x,y,z,vx,vy,vz,grounded,...} with y at the feet of an upright body (the hips HIP above it).
 * input: {moveX,moveY,sprint,jump,jumpHeld,crouch}; pitch of the view, down positive: under water one swims where one looks.
 * mode 'dry' leaves the state alone; 'wade' scales the walker's speed (read `factor`);
 * 'swim' owns the state: skip the walker's step while `active` is true.
 * Events since the last call: entered (impact speed), stroke (a stroke began), left, submerged, surfaced, gasp.
 * For the figure: prone 0..1, under (depth of the eyes), pitch (of the body), climb 0..1 or null.
 */
export function createSwim(world) {
  const s={mode:'dry',active:false,depth:0,level:0,factor:1,phase:0,prone:0,sub:false,under:0,pitch:0,breath:1,hoist:null,climb:null,entered:0,stroke:false,left:false,submerged:false,surfaced:false,gasp:false,kind:'',speed:0,sprint:false,bed:null};
  let wet=0,lost=0,last=null,push=0,still=0,winded=false;
  const known=(x,z)=>world.tileAt?world.tileAt(x,z)!==null:true;
  /** The water a body is in here; what it was in a moment ago across a crack or a tile still being made. */
  function waterFor(body,dt) {
    let w=world.waterAt?.(body.x,body.z) ?? null;
    // Ice that bears is a floor, not water; who is in the water as it closes is put up on it.
    if (w?.ice>=.05) {if (s.active) {body.y=w.y;body.vy=0;}return null;}
    // Beneath its bed is not in it: a tunnel, a cellar, the street under a pool deck.
    if (w && w.y-body.y>w.depth+HIP+.4) w=null;
    if (w) {lost=0;last=w;return w;}
    if (!s.active || !last) return null;
    if (!known(body.x,body.z)) return Object.assign(open,{y:last.y,kind:last.kind});
    return (lost+=dt)<.2?last:null;
  }
  const open={y:0,depth:4,kind:'lake',flowX:0,flowZ:0};
  function out() {
    const was=s.mode!=='dry';
    Object.assign(s,{mode:'dry',active:false,factor:1,depth:0,under:0,sub:false,hoist:null,climb:null,sprint:false,speed:0});
    s.prone=0;s.pitch=0;wet=0;push=0;still=0;
    if (was) s.left=true;
  }
  function update(dt,body,input,yaw,pitch=0,bodies=[]) {
    s.entered=0;s.stroke=s.left=s.submerged=s.surfaced=s.gasp=false;
    if (s.hoist) return climb(dt,body);
    const w=waterFor(body,dt),depth=w?w.y-body.y:0,before=s.mode;
    if (!w || depth<=0) {
      s.breath=Math.min(1,s.breath+dt/5);
      if (before!=='dry') {if (s.active) stand(body);out();}
      return s;
    }
    s.level=w.y;s.depth=depth;s.kind=w.kind;
    if (!wet && body.vy<-2) s.entered=-body.vy;
    else if (!wet && before==='dry') s.entered=Math.hypot(body.vx,body.vz)*.4;
    wet=1;
    const l=Math.hypot(input.moveX || 0,input.moveY || 0),mx=(input.moveX || 0)/Math.max(1,l),my=(input.moveY || 0)/Math.max(1,l),moving=l>.05;
    still=moving?0:still+dt;
    // Out of reach of the bed one swims. Short of that one swims who is moving, dives or runs in; who stops stands up.
    // Head first off a dock or a bank: under at once, streamlined, carried on by the dive.
    const dove=before!=='swim' && body.diving && w.depth>1.1 && body.vy<-1;
    const deep=dove || (before==='swim'?w.depth>CHEST-.1 || s.sub || w.depth>SHALLOW && still<.7:
      w.depth>CHEST && depth>CHEST-.32 || w.depth>SWIMMABLE && depth>SWIMMABLE-.2 && moving || w.depth>SHALLOW+.15 && depth>SHALLOW && (input.crouch || input.sprint && moving && w.depth>SHALLOW+.2));
    if (!deep) {
      if (before==='swim') stand(body);
      s.mode='wade';s.active=false;s.sub=false;s.under=0;s.prone=s.pitch=0;s.factor=wadeFactor(Math.min(depth,w.depth));
      s.breath=Math.min(1,s.breath+dt/5);
      // A wall or a pool's edge too high to step on from the shallows.
      if (w.depth>.15 && body.grounded!==false) reachOut(dt,body,input,Math.sin(yaw),Math.cos(yaw),my,w,bodies,body.y+.44,body.y+(input.jump?MANTLE:1.62));
      return s;
    }
    if (before!=='swim') {s.prone=0;push=0;still=0;}
    if (dove) {body.diving=null;s.prone=1;s.sub=true;s.submerged=true;s.phase=.56;s.carry=1;s.pitch=Math.atan2(-body.vy,Math.max(.6,Math.hypot(body.vx,body.vz)));}
    s.mode='swim';s.active=true;s.factor=0;
    const fx=Math.sin(yaw),fz=Math.cos(yaw),bed=w===open?null:world.groundAt(body.x,body.z,w.y-.5),floor=bed?bed.y:w.y-w.depth;
    s.bed=floor;
    let hip=body.y+HIP;
    const eyes=w.y-hip-(.66-.5*s.prone);
    // --- under or on the surface
    if (input.crouch && !winded && w.depth>.95 && !s.sub) {s.sub=true;s.submerged=true;body.vy=Math.min(body.vy,-1.1);}
    if (!s.sub && body.vy<-2.2 && eyes>.2) {s.sub=true;s.submerged=true;s.phase=.56;} // carried under by the fall, streamlined
    const look=clamp(pitch,-1.2,1.2),wantsDown=input.crouch || moving && my>.2 && look>.3;
    s.carry=Math.max(0,(s.carry ?? 0)-dt);
    if (s.sub && !s.carry && hip>w.y-TREAD-.02 && (!wantsDown || winded) && body.vy>-.6) {s.sub=false;s.surfaced=true;if (s.breath<.45) s.gasp=true;}
    s.under=s.sub?Math.max(0,eyes):0;
    if (s.sub && eyes>0) s.breath=Math.max(0,s.breath-dt/BREATH*(input.sprint && moving?1.5:1)); else s.breath=Math.min(1,s.breath+dt/5);
    if (s.breath<=0) winded=true; else if (winded && s.breath>.3) winded=false;
    s.prone=damp(s.prone,moving || s.sub?1:0,moving?3.2:2.2,dt);
    // --- along
    const top=s.sub?(input.sprint?DIVE*1.35:DIVE):input.sprint && my>.2?SPRINT:STROKE,cp=s.sub?Math.cos(look):1,pulse=s.sub?thrust(s.phase):1+.16*Math.sin(s.phase*12.57);
    const wx=(fx*my*cp-fz*mx)*top*pulse+(w.flowX ?? 0),wz=(fz*my*cp+fx*mx)*top*pulse+(w.flowZ ?? 0),rate=moving?2.8:1.6;
    body.vx=damp(body.vx,wx,s.carry?.9:rate,dt);body.vz=damp(body.vz,wz,s.carry?.9:rate,dt);
    s.sprint=Boolean(input.sprint && moving);
    // --- up and down
    if (s.sub) {
      let vy=.16+(moving?0:1.25*Math.min(1,still))-(moving?Math.sin(look)*my*top:0);
      if (input.crouch) vy=-1.35;
      if (input.jump || input.jumpHeld) vy=1.5;
      if (winded) vy=Math.max(vy,2);
      body.vy=damp(body.vy,vy,s.carry?1.1:2.6,dt); // a dive carries down a moment before it levels out
      s.pitch=damp(s.pitch,moving || Math.abs(body.vy)>.4?clamp(Math.atan2(-body.vy,Math.max(.6,Math.hypot(body.vx,body.vz))),-1.2,1.2):.25,4,dt);
    } else {
      const rest=w.y-(TREAD+(PRONE-TREAD)*s.prone)+(moving?.03:.04)*Math.sin(s.phase*6.283),gap=rest-hip;
      body.vy+=(clamp(gap*14,-9,12)-body.vy*4.4)*dt*1.5;
      if (hip>rest+.45) body.vy-=9.8*dt;
      if (input.jump && Math.abs(gap)<.2) body.vy=1.7;
      s.pitch=damp(s.pitch,0,5,dt);
    }
    const ox=body.x,oy=body.y,oz=body.z;
    body.x+=body.vx*dt;body.y+=body.vy*dt;body.z+=body.vz*dt;
    hip=body.y+HIP;
    // The bed, and whatever roofs the water: the underside of a dock, a hull, a culvert.
    const g=w===open?null:world.groundAt(body.x,body.z,w.y-.5),low=(g && !g.provisional?g.y:floor)+(s.prone>.5?.26:.42);
    if (hip<low) {body.y=low-HIP;body.vy=Math.max(0,body.vy);hip=low;}
    const near=world.colliders(body.x,body.z,1.6) ?? [];
    let lid=Infinity;
    for (const c of near) if (!c.gone && c.kind!=='car' && c.y0>hip-.1 && c.y0<w.y+.2 && (c.type==='cylinder'?(body.x-c.x)**2+(body.z-c.z)**2<c.r*c.r:insideRing(c.ring,body.x,body.z))) lid=Math.min(lid,c.y0);
    for (const b of bodies) if (b.kind==='boat' && hip<b.y+.1 && within(b,body.x,body.z,0)) lid=Math.min(lid,b.y-.25);
    if (hip>lid-.34 && lid-.34>low-.05) {body.y=lid-.34-HIP;body.vy=Math.min(0,body.vy);hip=lid-.34;}
    // --- sides: what stands in the water at the height the body is
    const head=s.sub?hip+.3:Math.min(hip+.75,w.y+.12),foot=hip-.28-.3*(1-s.prone);
    for (let pass=0;pass<2;pass++) for (const c of near) if (!c.gone && c.kind!=='car' && c.y1>foot+.2 && c.y0<head && discOverlap(c,body.x,body.z,.3,hit)) shove(body,dt);
    for (const b of bodies) aside(body,b,hip,dt);
    // A step in the level is a wall from below (a weir, a lock).
    const after=world.waterAt?.(body.x,body.z);
    if (after && after.y>w.y+.55 && after.y-body.y>0) {body.x=ox;body.z=oz;body.vx*=-.2;body.vz*=-.2;}
    void oy;
    const old=s.phase;
    s.speed=Math.hypot(body.vx-(w.flowX ?? 0),s.sub?body.vy:0,body.vz-(w.flowZ ?? 0));
    // Strokes keep time with the speed made: about 2.1 m a cycle of both arms at the surface, a breaststroke and glide below.
    s.phase+=(s.sub?moving?input.sprint?.8:.62:Math.abs(body.vy)>.5?.5:.3:moving?clamp(s.speed/(s.sprint?2.5:2.15),.4,1.05):.42)*dt;
    s.stroke=moving && !s.sub && Math.floor(s.phase*2)!==Math.floor(old*2);
    body.grounded=false;body.airTime=0;
    if (!s.sub || hip>w.y-1) reachOut(dt,body,input,fx,fz,my,w,bodies);
    return s;
  }
  /** Reach for a dock, a pool edge, a ladder, a boat or the bank. */
  function reachOut(dt,body,input,fx,fz,my,w,bodies,low=w.y-.5,high=w.y+(input.jump?MANTLE:HOIST)) {
    if (!(my>.3 || input.jump)) {push=0;return;}
    push+=dt;
    // A ladder ahead is the way out: up its rungs to the deck behind it.
    for (const c of world.colliders(body.x+fx*.6,body.z+fz*.6,.7) ?? []) {
      if (c.gone || !/ladder/i.test(c.instance?.kind ?? c.kind ?? '') || c.y1<w.y) continue;
      const cx=c.ring?c.ring.reduce((t,p)=>t+p[0],0)/c.ring.length:c.x,cz=c.ring?c.ring.reduce((t,p)=>t+p[1],0)/c.ring.length:c.z;
      if ((cx-body.x)*fx+(cz-body.z)*fz<0 || Math.hypot(cx-body.x,cz-body.z)>1.3) continue;
      const x1=cx+fx*.75,z1=cz+fz*.75,g=world.groundAt(x1,z1,w.y+2);
      if (!g || g.y<w.y || g.y>w.y+1.6 || world.waterAt(x1,z1) && !(world.waterAt(x1,z1).ice>=.05) || !roomAt(world,x1,z1,g.y)) continue;
      if (push<.15) return;
      s.hoist={t:0,time:1.6,ladder:true,x0:body.x,y0:body.y,z0:body.z,x1,y1:g.y,z1};
      return;
    }
    for (const d of [.45,.7,.95]) {
      const px=body.x+fx*d,pz=body.z+fz*d,y=ledgeAt(world,px,pz,low,high,bodies);
      if (y===null || y<w.y-.12 && world.waterAt(px,pz)) continue;
      // Low edges as one arrives; higher ones after a moment of holding on, or at once with a jump.
      if (!input.jump && push<(y-w.y>.6?.55:.12)) return;
      const x1=body.x+fx*(d+.22),z1=body.z+fz*(d+.22);
      if (!roomAt(world,x1,z1,y)) continue;
      s.hoist={t:0,time:y-w.y>.9?1.15:.85,x0:body.x,y0:body.y,z0:body.z,x1,y1:y,z1};
      return;
    }
  }
  function climb(dt,body) {
    const h=s.hoist,u=Math.min(1,(h.t+=dt/h.time)),rise=Math.min(1,u*1.45),over=Math.max(0,(u-.42)/.58);
    body.x=h.x0+(h.x1-h.x0)*over;body.z=h.z0+(h.z1-h.z0)*over;body.y=h.y0+(h.y1-h.y0)*(rise*rise*(3-2*rise));
    body.vx=body.vy=body.vz=0;body.grounded=false;
    s.active=true;s.mode='swim';s.prone=damp(s.prone,0,9,dt);s.climb=u;s.ladder=Boolean(h.ladder);s.sub=false;s.under=0;
    if (u>=1) {const y=h.y1;out();body.grounded=true;body.y=y;}
    return s;
  }
  /** Feet down on the bed. */
  function stand(body) {
    const g=world.groundAt(body.x,body.z,body.y+HIP+.3);
    // The feet find the bed at once; the figure rises to them over a moment (lag).
    if (g && Math.abs(body.y-g.y)<1.3) {body.lag=(body.lag ?? 0)+body.y-g.y;body.y=g.y;body.vy=0;body.grounded=true;}
  }
  function shove(body,dt) {
    const k=Math.min(hit.depth,.1+3*dt); // eased out of what one surfaced inside
    body.x+=hit.nx*k;body.z+=hit.nz*k;
    const vn=body.vx*hit.nx+body.vz*hit.nz;
    if (vn<0) {body.vx-=vn*hit.nx;body.vz-=vn*hit.nz;}
  }
  /** Hulls and other swimmers: pushed aside, carried along by what is moving. */
  function aside(body,b,hip,dt) {
    if (b.kind!=='boat' && b.kind!=='swimmer' && hip<b.y-.4) return;
    if (hip+.25<b.y-.15 || hip-.4>b.y+(b.height ?? 1)) return;
    const c=Math.cos(b.yaw),sn=Math.sin(b.yaw),dx=body.x-b.x,dz=body.z-b.z,lx=dx*c-dz*sn,lz=dx*sn+dz*c,hx=b.width/2*(lz>b.length*.2?.7:.95),hz=b.length/2,qx=clamp(lx,-hx,hx),qz=clamp(lz,-hz,hz);
    let ex=lx-qx,ez=lz-qz,d=Math.hypot(ex,ez);
    if (d>=.3) return;
    if (d<1e-5) {const px=hx-Math.abs(lx),pz=hz-Math.abs(lz);if (px<pz) {ex=Math.sign(lx) || 1;ez=0;d=-px;} else {ex=0;ez=Math.sign(lz) || 1;d=-pz;}} else {ex/=d;ez/=d;}
    const nx=ex*c+ez*sn,nz=-ex*sn+ez*c,bv=(b.vx || 0)*nx+(b.vz || 0)*nz;
    const k=Math.min(.3-d,.1+3*dt+Math.max(0,bv)*dt);
    body.x+=nx*k;body.z+=nz*k;
    const vn=body.vx*nx+body.vz*nz-bv;
    if (vn<0) {body.vx-=vn*nx;body.vz-=vn*nz;}
    if (bv>2.5) {s.entered=Math.max(s.entered,bv*.5);body.pushed=Math.max(body.pushed ?? 0,bv);}
  }
  return {state:s,update,reset() {out();s.left=false;s.breath=1;last=null;winded=false;}};
}

/**
 * A car in water. memory: {} kept per car. car: {x,y,z,vx,vy,vz} with y at the wheels' contact height.
 * Returns null when dry, else {lift: upward acceleration, drag: fraction of velocity lost per second,
 * power: engine factor 0..1, flood: 0..1, entered: impact speed or 0, sunk, level, depth}.
 */
export function carInWater(world,car,memory,dt) {
  const w=world.waterAt?.(car.x,car.z),depth=w?w.y-car.y:0;
  if (!w || depth<.06 || w.ice>=.2) {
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
  if (w?.ice>=.05) {memory.down=false;memory.under=0;return {event:null,level:w.y};}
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
