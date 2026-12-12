// Use the same colliders, breakable scenery, loose pieces and parked cars as Destruction.
import {createEffects} from '../../game/fx/effects.js';
import {createDestruction} from '../../game/destruction/index.js';
import {discOverlap} from '../../game/physics/shapes.js';
import {createWrecks} from '../sandbox/wrecks.js';

export function createImpacts({stage,arena,detail,visuals,sound,hud}) {
  const {scene,renderer,camera,fleet}=stage,{view}=arena;
  const effects=createEffects(scene,view,{detail}),fires=[],fuel=[];
  const wrecks=createWrecks({view,fleet,effects,sound:(kind,gain,rate,x,y,z)=>sound.event(kind,{x,y,z})});
  function reset() {
    fires.length=fuel.length=0;
    effects.clear();effects.skids.clear();wrecks.reset();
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
    wrecks.hit({f:found,x,z,y0:found.y,ux:Math.sin(found.yaw),uz:Math.cos(found.yaw)},dx,dz,speed,1);
  }
  function emit(type,e) {
    sound.event(type,e);
    const {x,y,z,hit,speed}=e;
    if (type==='ram') {
      visuals.impact(.9);hud.impact();
      effects.crash(x,y+.65,z,0,0,1,'vehicle');
    } else if (type==='spike') {
      effects.sparks(x,y+.1,z,0,0,1);
    } else if (type==='crash') {
      const {dx,dz}=e,at={x:hit?.px ?? x,y:y+.7,z:hit?.pz ?? z};
      effects.crash(at.x,at.y,at.z,-dx,-dz,1.4,'vehicle');
      effects.glass(x,y+1,z,-dx,.15,-dz,1,14);
      if (hit?.collider?.kind==='car') parked(hit,dx,dz,speed);
      else if (hit?.collider) destruct.damage({...at,...hit,dx,dz,speed,mass:1850,weapon:'car'});
      destruct.ram(at.x,at.y,at.z,dx,dz,speed,1850,1.35);
      // Only a hard secondary impact can start a fire.
      if (speed>12 && Math.random()<.32) {
        effects.explosion(x,y+.7,z,3.7,{kind:'fuel'});
        sound.event('explosion',e);
        fires.push({x,y:y+.45,z,t:4});
        fuel.push({x,y:y+.7,z,radius:5,power:125,t:.12});
        visuals.impact(.22);
      }
    }
  }
  function update(dt,game) {
    for (let i=fuel.length-1;i>=0;i--) if ((fuel[i].t-=dt)<=0) {
      const e=fuel.splice(i,1)[0];
      destruct.blast(e.x,e.y,e.z,e,'fuel');
    }
    for (let i=fires.length-1;i>=0;i--) {
      const f=fires[i];
      f.t-=dt;
      if (f.t<=0) fires.splice(i,1);
      else effects.blaze(f,{...f,k:Math.min(1,f.t)},dt);
    }
    for (const car of game.cars) if (car.wreck && car.speed>2) {
      const {x,y,z,yaw,vx,vz}=car,dx=Math.sin(yaw),dz=Math.cos(yaw);
      if (Math.random()<dt*24) effects.tyreSmoke(x,y,z,vx,vz,.9,'road');
      for (const side of [-.8,.8]) {
        const px=x-dx+dz*side,pz=z-dz-dx*side,g=view.groundAt(px,pz,y+.6);
        if (g) effects.skids.add(side<0?car.leftTrack ??= {}:car.rightTrack ??= {},px,g.y,pz,g.nx,g.ny,g.nz,dx,dz,.2,.88);
      }
    }
    destruct.update(dt);wrecks.update(dt);effects.update(dt,camera);
  }
  return {obstacle,emit,update,reset};
}
