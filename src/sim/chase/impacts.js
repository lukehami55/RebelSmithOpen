// Use the same colliders, breakable scenery, loose pieces and parked cars as Destruction.
import {createEffects} from '../../game/fx/effects.js';
import {createDestruction} from '../../game/destruction/index.js';
import {discOverlap} from '../../game/physics/shapes.js';
import {createWrecks} from '../sandbox/wrecks.js';
import {SPECS} from '../../game/vehicles/specs.js';
import {PARTS} from '../../game/vehicles/wear.js';
import {contact} from './contact.js';
import {support} from './tumble.js';
import {BIKE} from './motorcycles.js';

// Remember how hard the wreck hit, but wait for the last bounce before
// deciding whether it burns. Repeated contacts get no extra lottery draws.
export function ignition(car,impactSpeed=0,random=Math.random) {
  if (car.exploded || !car.wreck || car.kind!=='police' || car.variant==='motorcycle') return false;
  if (impactSpeed>=12) {
    car.impactAt ??= car.wreckTime;
    car.impactSpeed=Math.max(car.impactSpeed ?? 0,impactSpeed);
  }
  if (car.tumbling) {
    if (!car.landed || car.wreckTime-car.landedAt<.18 || car.lift>.08 || car.vy>0) return false;
  } else {
    if (car.impactAt===undefined || car.wreckTime-car.impactAt<.22) return false;
    if (Number.isFinite(car.tripAt) && !car.crashed && car.speed>=12) return false;
  }
  const hard=car.impactSpeed>18;
  const chance=car.tumbling
    ? .28+Math.min(.16,car.strikeSpeed*.025)+(car.halfTurns>=4?.09:0)+(hard?.06:0)
    : hard?.26:.12;
  car.burns ??= random()<chance;
  if (!car.burns) return false;
  car.exploded=true;
  car.parts=PARTS.bonnet | PARTS.screen | (car.spin<0?PARTS.leftFront:PARTS.rightFront);
  if (car.tumbling) car.parts|=PARTS.boot | (car.spin<0?PARTS.rightRear:PARTS.leftRear);
  return true;
}

export function createImpacts({stage,arena,detail,visuals,sound,hud,onExplosion}) {
  const {scene,renderer,camera,fleet}=stage,{view}=arena;
  const effects=createEffects(scene,view,{detail}),fires=[],fuel=[];
  let settling=false;
  const wrecks=createWrecks({view,fleet,effects,sound:(kind,gain,rate,x,y,z)=>{if (!settling) sound.event(kind,{x,y,z});}});
  function clearTransient() {
    // On warm retry let any airborne parked cars settle, keeping their
    // damaged bodies where they land. A full world reset removes them.
    settling=true;
    for (let i=0;i<190 && wrecks.list.some(w=>!w.rest);i++) wrecks.update(.05);
    settling=false;
    fires.length=fuel.length=0;
    effects.clear();effects.skids.clear();
  }
  function reset() {
    wrecks.reset();clearTransient();
  }
  function heard(type,e) {
    if (type==='reset') {reset();return;}
    if (type==='fuel') fuel.push({...e,t:.12});
    sound.event(type,e);
  }
  const destruct=createDestruction({scene,world:view,effects,renderer,camera,detail,events:{on() {},emit:heard}});

  function obstacle(x,y,z,radius) {
    const contact={};
    for (const c of view.colliders(x,z,radius)) {
      if (c.gone || c.y1<y+.24 || c.y0>y+1.45 || c.kind==='span') continue;
      if (discOverlap(c,x,z,radius,contact)) return {collider:c,...contact};
    }
    return null;
  }
  function parkedContact(car) {
    let best=null;
    fleet.parkedNear(car.x,car.z,8,f=>{
      const h=contact(car,f);
      if (h && (!best || h.depth>best.depth)) best={...h,f};
    });
    return best;
  }
  function dislodge(f,dx,dz,speed) {
    const {x,y,z,yaw}=f;
    for (const c of view.colliders(x,z,1)) {
      if (c.kind==='car' && !c.gone && c.y1>y && c.y0<y+1 && discOverlap(c,x,z,.1,{})) c.gone=true;
    }
    wrecks.hit({f,x,z,y0:y,ux:Math.sin(yaw),uz:Math.cos(yaw)},dx,dz,speed,1);
  }
  function parked(hit,dx,dz,speed) {
    const ring=hit.collider.ring;
    if (!ring) return;
    const x=ring.reduce((s,p)=>s+p[0],0)/ring.length,z=ring.reduce((s,p)=>s+p[1],0)/ring.length;
    let found=null,best=2.5;
    fleet.parkedNear(x,z,4,f=>{
      const d=Math.hypot(x-f.x,z-f.z);
      if (d<best) {best=d;found=f;}
    });
    if (!found) return;
    hit.collider.gone=true;
    dislodge(found,dx,dz,speed);
  }
  // Replays rebuild the spectacle without applying another blast to the world.
  function replayExplosion({car}) {
    const {x,z,vx,vz,parts,paint,yaw}=car,{length,width,radius}=SPECS[car.bodyType] ?? SPECS.police;
    const y=car.y+(car.lift ?? 0);
    effects.explosion(x,y+.7,z,car.vault?7:car.tumbling?5.9:Math.min(5,length),{kind:'fuel',vx,vz});
    if (car.tumbling) effects.glass(x,y+1,z,0,1,0,1.6,28);
    effects.wreckage(x,y+.6,z,{vx,vz,parts,paint,length,width,radius,fx:Math.sin(yaw),fz:Math.cos(yaw)});
    fires.push({car,t:4});
  }
  function explode(car,impactSpeed=0) {
    if (!ignition(car,impactSpeed)) return;
    const {x,z}=car,y=car.y+(car.lift ?? 0),e={car,x,y,z,speed:impactSpeed || car.speed};
    replayExplosion(e);
    sound.event('explosion',e);
    fuel.push({x,y:y+.7,z,radius:5,power:125,t:.12});
    visuals.impact(car.tumbling?.38:.22);
    onExplosion?.(e);
  }
  function landing({car,strike=false}) {
    const {x,y,z,vx,vz}=car,v=Math.max(1,Math.hypot(vx,vz)),dx=-vx/v,dz=-vz/v;
    if (strike) effects.glass(x,y+.65,z,dx,.5,dz,1.25,18);
    effects.crash(x,y+.2,z,dx,dz,strike?1.45:.85,'vehicle');
    effects.sparks(x,y+.12,z,dx,dz,strike?1.8:1.1,strike?28:15);
    effects.dust(x,y+.12,z,strike?2.1:1.4,'concrete',16,dx,dz);
  }
  function emit(type,e) {
    sound.event(type,e);
    const {x,y,z,hit,speed}=e;
    if (type==='ram') {
      const force=.38+.62*(e.strength ?? .8);
      visuals.impact(force);hud.impact();
      effects.crash(x,y+.65,z,0,0,force,'vehicle');
    } else if (type==='collision' || type==='scrape') {
      const {dx,dz}=e,hard=type==='collision';
      if (e.parked) dislodge(e.parked,dx,dz,speed);
      effects.sparks(x,y+.46,z,-dx,-dz,hard?1.6:.75,hard?25:10);
      if (hard) {
        effects.crash(x,y+.66,z,-dx,-dz,1.45,'vehicle');
        effects.glass(x,y+1,z,-dx,.3,-dz,1.5,25);
        effects.tyreSmoke(x,y,z,dx*speed,dz*speed,1.2,'road');
        const distance=Math.hypot(camera.position.x-x,camera.position.z-z);
        visuals.impact(.46*Math.max(0,1-distance/45));
        explode(e.car,speed);
      }
    } else if (type==='buffet') {
      effects.tyreSmoke(x,y,z,e.car.vx,e.car.vz,.85,'road');
      effects.sparks(x,y+.15,z,0,0,.7,9);
    } else if (type==='strike' || type==='landing') {
      landing({car:e.car,strike:type==='strike'});
    } else if (type==='roll') {
      effects.sparks(x,y+.1,z,0,0,1.25,17);
      effects.tyreSmoke(x,y,z,e.car.vx,e.car.vz,1.3,'road');
    } else if (type==='spill') {
      effects.sparks(x,y+.2,z,0,0,1.1,14);
      effects.tyreSmoke(x,y,z,e.car.vx,e.car.vz,.8,'road');
    } else if (type==='spike') {
      effects.sparks(x,y+.1,z,0,0,1);
    } else if (type==='crash' && e.car?.variant==='motorcycle') {
      // It slides into something: a knock, and what is loose there goes over. Nothing bursts and nothing burns.
      const {dx,dz}=e,at={x:hit?.px ?? x,y:y+.35,z:hit?.pz ?? z};
      effects.sparks(at.x,at.y,at.z,-dx,-dz,1.1,14);effects.dust(at.x,y+.1,at.z,1,'concrete',8,-dx,-dz);
      if (hit?.collider && hit.collider.kind!=='car') destruct.damage({...at,...hit,dx,dz,speed,mass:BIKE.mass,weapon:'car'});
    } else if (type==='crash') {
      const {dx,dz}=e,at={x:hit?.px ?? x,y:y+.7,z:hit?.pz ?? z};
      effects.crash(at.x,at.y,at.z,-dx,-dz,1.4,'vehicle');
      effects.glass(x,y+1,z,-dx,.15,-dz,1,14);
      if (hit?.collider?.kind==='car') parked(hit,dx,dz,speed);
      else if (hit?.collider) destruct.damage({...at,...hit,dx,dz,speed,mass:1850,weapon:'car'});
      destruct.ram(at.x,at.y,at.z,dx,dz,speed,1850,1.35);
      explode(e.car,speed);
    }
  }
  function update(dt,game) {
    for (let i=fuel.length-1;i>=0;i--) if ((fuel[i].t-=dt)<=0) {
      const e=fuel.splice(i,1)[0];
      destruct.blast(e.x,e.y,e.z,e,'fuel');
    }
    for (const car of game.cars) if (car.wreck && !car.exploded) explode(car);
    destruct.update(dt);wrecks.update(dt);updateReplay(dt,game);
  }
  function updateReplay(dt,game) {
    for (let i=fires.length-1;i>=0;i--) {
      const f=fires[i],{x,y,z,yaw,vx,vz}=f.car;
      f.t-=dt;
      if (f.t<=0) fires.splice(i,1);
      else effects.blaze(f,{x,y:y+.4+(f.car.lift ?? 0),z,fx:Math.sin(yaw),fz:Math.cos(yaw),vx,vz,length:3.5,width:1.55,k:Math.min(1,f.t)},dt);
    }
    if (game.health<29 && Math.random()<dt*12) {
      const {x,y,z,vx,vz,yaw}=game.truck,s=Math.sin(yaw),c=Math.cos(yaw);
      effects.smoke({x:x-2.86*s+.82*c,y:y+1.1,z:z-2.86*c-.82*s,vx:vx*.46,vy:1.2,vz:vz*.46,
        size:.15,sizeEnd:1.2,r:.12,g:.13,b:.14,alpha:.36,life:.9,drag:1.4,lift:.4,spin:.6});
    }
    for (const car of game.cars) if (car.wreck && car.speed>2) {
      if (car.variant==='motorcycle') {
        // Pegs, bars and the crash bar on the road.
        if (car.wreckTime<.34) continue;
        const {x,y,z,yaw,vx,vz,speed,laid}=car,s=Math.sin(yaw),c=Math.cos(yaw),out=-laid*.55,px=x+out*c+.2*s,pz=z-out*s+.2*c;
        if (Math.random()<dt*42) effects.sparks(px,y+.05,pz,-vx/speed,-vz/speed,.9,5);
        if (Math.random()<dt*14) effects.tyreSmoke(px,y,pz,vx,vz,.45,'road');
        continue;
      }
      const {x,y,z,yaw,vx,vz}=car,dx=Math.sin(yaw),dz=Math.cos(yaw);
      if (car.tumbling && (!car.landed || Math.cos(car.roll)<0)) {
        if (car.struck && car.lift<=support(car)+.035 && Math.random()<dt*36)
          effects.sparks(x,y+.12,z,-vx/car.speed,-vz/car.speed,1,6);
        continue;
      }
      if (car.lift>.09) continue;
      const {track,axles}=SPECS[car.bodyType] ?? SPECS.police;
      const side=(car.spin<0?1:-1)*track*.5,tx=x+dx*axles[0]+dz*side,tz=z+dz*axles[0]-dx*side;
      if (Math.random()<dt*18) effects.sparks(tx,y+.08,tz,-vx/car.speed,-vz/car.speed,.92,4);
      if (Math.random()<dt*24) effects.tyreSmoke(tx,y,tz,vx,vz,.9,'road');
      for (const side of [-.8,.8]) {
        const px=x+dx*axles[1]+dz*side,pz=z+dz*axles[1]-dx*side,g=view.groundAt(px,pz,y+.6);
        if (g) effects.skids.add(side<0?car.leftTrack ??= {}:car.rightTrack ??= {},px,g.y,pz,g.nx,g.ny,g.nz,dx,dz,.2,.88);
      }
    }
    effects.update(dt,camera);
  }
  /** Every effect of a chase once, unheard. */
  function rehearse(car) {
    const {x,y,z}=car;
    replayExplosion({car});landing({car,strike:true});
    effects.crash(x,y+.6,z,1,0,1,'vehicle');effects.glass(x,y+1,z,0,.3,1,1.5,12);effects.tyreSmoke(x,y,z,4,0,1,'road');
    effects.sparks(x,y+.1,z,1,0,1,9);effects.dust(x,y+.1,z,1,'concrete',8,1,0);
    effects.skids.add({},x,y,z,0,1,0,1,0,.2,.88);
  }
  return {destruct,rehearse,obstacle,parkedContact,emit,update,reset,clearTransient,replayExplosion,landing,updateReplay};
}
