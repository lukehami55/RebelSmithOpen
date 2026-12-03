// The game: one object the app creates after the world exists.
//   const game=createGame({scene,camera,renderer,world,dom,options});
//   game.spawn(x,z,heading);              heading is yaw: 0 faces +z (south), forward=(sin,cos)
//   each frame: game.update(dt,time)      moves everything and the camera
// options: {quality:'low'|'balanced'|'high', container, units:'imperial'|'metric', audio:true, hud:true,
//           assetBase:'assets/game/', onPause(), fov}
import * as THREE from 'three';
import {createAssets} from './assets.js';
import {createInput,controls} from './input.js';
import {createEffects} from './fx/effects.js';
import {createBeams} from './fx/beams.js';
import {createHaze} from './fx/haze.js';
import {createGarage} from './garage.js';
import {createBurner} from './vehicles/burn.js';
import {createDestruction} from './destruction/index.js';
import {createWalker} from './walker.js';
import {createDrone} from './drone.js';
import {createBoats} from './boats.js';
import {createCharacter} from './character/character.js';
import {createCameraRig} from './camera.js';
import {createFleet} from './vehicles/fleet.js';
import {createTraffic} from './traffic.js';
import {createPeople} from './people.js';
import {createCombat} from './combat/combat.js';
import {createFirstPerson} from './combat/first-person.js';
import {createHud} from './hud.js';
import {createAudio} from './audio.js';
import {createTransit} from './transit.js';
import {wireSounds} from './sounds.js';
import {waterKit} from './core/water-kit.js';
import {tierOf} from './settings.js';
import {isPaved,surfaceOf} from './physics/surfaces.js';
import {discOverlap} from './physics/shapes.js';
import {clamp} from './core/math.js';
import {worldView} from './core/world-view.js';

export {controls};
export {createFleet} from './vehicles/fleet.js';
export {signalState} from './traffic/signals.js';
const MODES=['drive','walk','fly'],EXIT_SPEED=5;

function emitter() {
  const map=new Map();
  return {
    on(type,f) {if (!map.has(type)) map.set(type,new Set());map.get(type).add(f);return ()=>map.get(type).delete(f);},
    emit(type,data) {for (const f of map.get(type) ?? []) f(data);for (const f of map.get('*') ?? []) f(type,data);},
  };
}

export function createGame({scene,camera,renderer,world:source,dom,options={}}) {
  const world=worldView(source);
  world.water=waterKit;
  const tier=tierOf(options.quality),events=emitter(),container=options.container ?? dom.parentElement ?? document.body;
  const assets=createAssets(renderer,{base:options.assetBase});
  const effects=createEffects(scene,world,{detail:tier.detail,lights:tier.lights});
  const audio=createAudio({enabled:options.audio!==false});
  const input=createInput(dom,{onGesture:()=>audio.unlock()});
  const fleet=createFleet(scene,{scale:tier.fleet}),beams=createBeams(scene);
  const rig=createCameraRig(camera,world);
  if (options.fov) rig.fov=options.fov;
  const burner=createBurner({effects,events});
  const destruct=createDestruction({scene,world,effects,events,renderer,camera,detail:tier.detail});
  if (source.tiles) {world.damage=destruct.damage;world.blast=destruct.blast;}
  const waterFx=waterKit.createWaterFx?.({scene,world}) ?? null,swim=waterKit.createSwim?.(world) ?? null;
  const walker=createWalker(world),character=createCharacter(scene,assets),drone=createDrone({scene,world,assets});
  walker.external=Boolean(swim);
  const traffic=createTraffic({world,fleet,effects,events,camera,burner,density:tier.traffic});
  const people=createPeople({scene,world,assets,effects,events,camera,traffic,density:tier.people});
  const garage=createGarage({scene,world,assets,effects,events,fleet,traffic,burner}),boats=createBoats({scene,world,effects,events,kit:waterKit,destruct});
  const firstPerson=createFirstPerson(scene,assets),haze=tier.lights?createHaze():null;
  const focus={x:0,y:0,z:0},reach=[],marks={car:null,person:null,drone:null,target:null,radius:23},overlap={depth:0,nx:0,nz:0,px:0,pz:0},dirV=new THREE.Vector3();
  let mode='drive',paused=false,person='car',droneOut=false,prompt='',lookX=0,lookY=0,busy=null,time=0,lastSteps=0,frameState=null,spawned=false,found=null,stroke=0;
  const fade=document.createElement('div');
  fade.style.cssText='position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .22s;z-index:9';
  container.append(fade);
  /** What the player drives: a boat, or the garage's active vehicle. */
  const ride=()=>boats.active ?? garage.active;

  const targets={
    vehicles:()=>reach,
    people:()=>people.people,
    damageVehicle(v,amount,h) {
      if (v.isPlayer) {
        const k=h.force ?? 0,own=v.vehicle;
        own.damage(amount*(h.blast?.8:.5));
        if (h.blast) own.crush?.(own.state.x-h.dx*3,own.state.z-h.dz*3,Math.min(24,amount*.12));
        own.car.impulse(h.dx*k*.6,h.blast?k*.75:0,h.dz*k*.6,own.state.x-h.dx*.3,own.state.y,own.state.z-h.dz*.3);
        own.still=0;
        return;
      }
      if (h.blast) traffic.free(v);
      traffic.damage(v,amount,h);
    },
    hitPerson:(p,h)=>people.hit(p,h),
  };
  const combat=createCombat({scene,world,effects,events,camera,cameraRig:rig,targets});
  const hud=options.hud===false?null:createHud({container,world,index:traffic.index,units:options.units,onMap:onMapClick});
  const transit=createTransit({garage,walker,character,rig,audio,events});
  wireSounds({events,audio,rig,people,traffic,focus});

  events.on('reset',()=>{garage.reset();boats.reset();transit.stop();traffic.clear();people.reset();fleet.forget();effects.clear();chain.length=0;});
  // --- chain reactions ---------------------------------------------------------
  const chain=[];
  events.on('wreck',e=>chain.push({t:.06,x:e.x,y:e.y,z:e.z,spec:{radius:8.5,power:165}}));
  events.on('fuel',e=>chain.push({t:.12,x:e.x,y:e.y,z:e.z,spec:{radius:e.radius,power:e.power}}));
  events.on('driver',e=>people.eject(e.x,e.y,e.z,e.yaw,e.fromX,e.fromZ));
  events.on('collapse',e=>{
    const r=e.size*.5+3;
    for (const v of traffic.reachable(e.x,e.z,r+4)) {const d=Math.hypot(v.x-e.x,v.z-e.z);if (d<r+1) traffic.damage(v,60*(1-d/(r+4)),{x:e.x,y:e.y,z:e.z,dx:(v.x-e.x)/(d || 1),dz:(v.z-e.z)/(d || 1),force:900});}
    for (const p of people.near(e.x,e.z,r)) people.hit(p,{dx:(p.x-e.x)/r,dz:(p.z-e.z)/r,power:2});
    people.scare(e.x,e.z,120,14);traffic.scare(e.x,e.z,10);
  });
  destruct.onCrush=(x,z,r,amount)=>{
    for (const v of traffic.reachable(x,z,r+3)) if (Math.hypot(v.x-x,v.z-z)<r+1) traffic.damage(v,amount,{x,z,dx:0,dz:0});
    for (const p of people.near(x,z,r)) people.hit(p,{dx:(p.x-x)/r,dz:(p.z-z)/r,power:2});
  };
  // The player's vehicle burns: out, before it goes.
  events.on('wreck',e=>{if (e.vehicle && e.vehicle===garage.active && mode==='drive' && !boats.active) bail(true);});
  function bail(blown=false) {
    const v=garage.active,p=exitSpot();
    if (!p) return;
    walker.place(p.x,p.z,p.y);
    if (blown) {const a=v.heading()+Math.PI/2;Object.assign(walker.state,{vx:Math.sin(a)*5,vz:Math.cos(a)*5,vy:4,grounded:false});rig.shake(1);}
    character.facing=v.heading();
    person='foot';
    setMode('walk',{yaw:v.heading(),time:.5});
    hud?.note(blown?'Your vehicle is destroyed':'Fire! Get clear');
  }
  if (waterFx) {
    events.on('splash',e=>{waterFx.splash(e.x,e.z,clamp((e.size ?? 1)*(e.speed ?? 3)*.16,.2,5),e.y);audio.play('splash',{gain:clamp((e.speed ?? 3)/9,.25,1.2),x:e.x,y:e.y,z:e.z});});
    events.on('wake',e=>waterFx.wake(e.id ?? 'wake',e.x,e.z,Math.atan2(e.vx,e.vz),e.speed,e.size,e.y));
  } else events.on('splash',e=>{effects.splash(e.x,e.y,e.z,clamp((e.speed ?? 3)*.4,.4,5));audio.play('splash',{gain:clamp((e.speed ?? 3)/9,.25,1.2),x:e.x,y:e.y,z:e.z});});

  // --- tiles arriving --------------------------------------------------------------
  const rescue=(x,z)=>{const n=traffic.index.nearest(x,z,60,l=>!l.isLink);return n?{x:n.x,z:n.z,yaw:Math.atan2(n.dx,n.dz)}:null;};
  const offTile=world.onTile?.((kind,tile)=>{
    people.clearPaths();hud?.invalidateMap();
    if (kind!=='add' || !spawned) return;
    traffic.tileAdded(tile);
    traffic.index.refresh(world.network);
    garage.settle(tile,rescue);
    const [w,n,e,s]=tile.bounds,inside=b=>b.x>w && b.x<e && b.z>n && b.z<s;
    if (person==='foot' && inside(walker.state)) walker.settle(()=>rescue(walker.state.x,walker.state.z));
    if (droneOut && inside(drone.state)) drone.settle();
  });

  // --- modes -----------------------------------------------------------------
  function activeYaw() {return mode==='drive'?ride().heading():rig.look.yaw;}
  /** Run an action behind a short fade (travel). */
  function behindFade(action) {
    if (busy) return false;
    busy={t:0,action,done:false};
    fade.style.opacity='1';
    return true;
  }
  function exitSpot() {
    const v=ride(),s=v.state,yaw=v.heading(),c=Math.cos(yaw),sn=Math.sin(yaw),w=v.spec.width/2+.55,l=v.spec.length/2+.7,foot=s.y-v.spec.cg;
    for (const [side,back] of [[w,-.2],[-w,-.2],[w,-1.4],[-w,-1.4],[0,-l],[0,l],[w+1,0],[-w-1,0]]) {
      const x=s.x+c*side+sn*back,z=s.z-sn*side+c*back,g=world.floorAt(x,z,foot+.6);
      if (!g || Math.abs(g.y-foot)>1.5 && !boats.active) continue;
      let free=true;
      for (const q of world.colliders(x,z,1) ?? []) if (!q.gone && q.kind!=='car' && q.y1>g.y+.4 && q.y0<g.y+1.6 && discOverlap(q,x,z,.32,overlap)) free=false;
      if (free) for (const b of traffic.near(x,z,5)) if (Math.hypot(b.x-x,b.z-z)<b.width/2+.35) free=false;
      if (free) return {x,z,y:g.y};
    }
    return {x:s.x+c*w,z:s.z-sn*w,y:foot};
  }
  function setMode(next,view) {
    const previous=mode;
    mode=next;
    rig.setMode(next,view);
    input.setMode(mode);
    for (const v of garage.live) v.model.setInside?.(false);
    events.emit('mode',{mode,previous});
  }
  function enterMode(next,{instant=false}={}) {
    const previous=mode;
    if (next===previous) return false;
    if (combat.targeting) combat.cancel();
    if (next==='walk') {
      if (person==='car') {
        const p=exitSpot(),v=ride();
        walker.place(p.x,p.z,p.y);
        character.facing=v.heading();
        person='foot';
        if (boats.active) {boats.leave();walker.state.vx=v.state.vx;walker.state.vz=v.state.vz;}
        else transit.leave(v,{fast:instant});
      }
      setMode('walk',{yaw:previous==='drive'?ride().heading():character.facing,time:instant?0.01:.75});
    } else if (next==='drive') {
      if (person==='foot') {person='car';combat.carbine.holster();if (combat.carbine.resupply() && garage.active.hero) hud?.note('Ammunition restocked');audio.play('door');if (!garage.active.wrecked) audio.play('ignition',{gain:.8});}
      setMode('drive',{yaw:ride().heading(),time:instant?.01:.85});
    } else {
      const from=previous==='drive'?ride().state:walker.state,yaw=previous==='drive'?ride().heading():rig.look.yaw,d=drone.state;
      if (!droneOut || Math.hypot(d.x-from.x,d.z-from.z)>160) {
        drone.place(from.x+Math.sin(yaw)*.6,previous==='drive'?from.y+1.4+Math.max(0,(ride().spec.height ?? 1.4)-1.5):from.y+2.4,from.z+Math.cos(yaw)*.6,yaw);
        d.vy=4;
      }
      droneOut=true;
      setMode('fly',{yaw,time:instant?.01:.9});
      combat.carbine.holster();
    }
    return true;
  }
  function requestMode(next) {
    if (next===mode || busy || transit.busy || !MODES.includes(next)) return false;
    if (mode==='drive' && next==='walk' && ride().state.speed>EXIT_SPEED) {hud?.note('Slow down to get out');return false;}
    if (next==='drive' && person==='foot') {
      if (mode==='walk' && found && !found.moving) return board(found);
      if (!boats.active && garage.active.wrecked) return behindFade(()=>{ // a fresh car on the nearest road
        const h=garage.hero,w=walker.state,n=rescue(w.x,w.z);
        garage.use(h);h.repair();
        h.place(n?.x ?? w.x+3,n?.z ?? w.z,n?.yaw ?? 0);
        enterMode('drive',{instant:true});rig.snap();
      });
    }
    const to=next==='drive'?ride().state:next==='walk' && person==='foot'?walker.state:focus;
    if (Math.hypot(to.x-focus.x,to.z-focus.z)>45) return behindFade(()=>{enterMode(next,{instant:true});rig.snap();});
    return enterMode(next);
  }
  /** Get into what stands here: door, seat, engine. */
  function board(target) {
    if (transit.busy) return false;
    if (target.boat) {
      boats.board(target.boat);
      person='car';combat.carbine.holster();
      setMode('drive',{yaw:boats.active.heading(),time:.8});
      return true;
    }
    const v=garage.board(target);
    combat.carbine.holster();
    transit.enter(v,{
      seated() {person='car';if (combat.carbine.resupply()) hud?.note('Ammunition restocked');},
      look() {setMode('drive',{yaw:v.heading(),time:.85});},
    });
    return true;
  }

  function spawn(x,z,heading=0) {
    garage.reset();boats.leave();transit.stop();
    const h=garage.hero;
    h.repair();h.place(x,z,heading);
    person='car';droneOut=false;
    walker.place(x,z);
    mode='drive';
    input.setMode('drive');
    rig.setMode('drive',{yaw:heading,time:.01});
    traffic.reset();people.reset();
    rig.look.orbit=0;
    setFocus();spawned=true;
    for (let k=0;k<60;k++) world.solids.update(x,z);
    for (let k=0;k<30;k++) rig.update(1/30,{vehicle:h,walker,drone,input:{}});
    rig.snap();
  }
  /** Move the active body to the nearest road point. */
  function travel(x,z) {
    const n=traffic.index.nearest(x,z,120,l=>!l.isLink);
    if (!n) return false;
    return behindFade(()=>{
      const yaw=Math.atan2(n.dx,n.dz);
      if (mode==='drive') {if (boats.active) {boats.leave();garage.use(garage.hero);}garage.active.place(n.x,n.z,yaw,n.y+.5);}
      else if (mode==='walk') walker.place(n.x,n.z,n.y);
      else {const g=world.groundAt(n.x,n.z);drone.place(n.x,(g?g.y:0)+14,n.z,rig.look.yaw);}
      if (mode==='drive') rig.setMode('drive',{yaw,time:.01});
      setFocus();
      traffic.reset();people.reset();
      for (let k=0;k<20;k++) rig.update(1/30,{vehicle:ride(),walker,drone,input:{}});
      rig.snap();
    });
  }
  function onMapClick({x,z,target,travel:go}) {
    if (target) combat.setTarget(x,z);
    else if (go) travel(x,z);
  }
  function setFocus() {
    const s=mode==='drive'?ride().state:mode==='walk'?walker.state:drone.state;
    focus.x=s.x;focus.y=s.y;focus.z=s.z;
  }

  // --- frame ------------------------------------------------------------------
  function handle(i,dt) {
    if (i.mute) {audio.toggleMute();hud?.note(audio.muted?'Sound off':'Sound on');}
    if (i.help) hud?.toggleHelp();
    if (i.map) {const open=hud?.toggleMap();if (open) input.releasePointer();}
    if (i.pause) {
      if (hud?.helpOpen) hud.toggleHelp(false);
      else if (hud?.mapOpen) hud.setMap(false);
      else {events.emit('pause',{});options.onPause?.();}
    }
    if (i.mode) requestMode(i.mode);
    if (i.cycle) requestMode(MODES[(MODES.indexOf(mode)+1)%3]);
    if (i.enter) {
      if (mode==='drive') requestMode('walk');
      else if (mode==='walk' && found) {if (found.moving) hud?.note('It has to stop first'); else board(found);}
    }
    if (i.view) rig.toggleView();
    if (i.wheel) rig.zoomBy(Math.exp(i.wheel*.001));
    const locked=input.locked,aimSlow=mode==='walk' && combat.carbine.state.aiming?.55:1,k=mode==='drive'?.005:locked?.0021*aimSlow:.004;
    lookX=i.lookX*k+i.stickX*2.7*dt*aimSlow;lookY=i.lookY*k*.9+i.stickY*2.0*dt*aimSlow;
    if (!(combat.targeting && i.gamepad)) rig.turn(lookX,lookY); else rig.turn(i.stickX*2.7*dt,i.stickY*2*dt);
    if (mode==='drive') {
      const v=ride();
      if (i.attack) {if (v.hero && !v.wrecked) {destruct.warm();combat.fireRocket(v);} else hud?.note('Only your own car carries the launcher');}
      if (i.lights) v.toggleLights?.();
      if (i.right) {v.right?.();if (v.hero && !v.wrecked) v.repair();}
    } else if (mode==='walk') {
      if (i.attack && !walker.state.swimming) {combat.carbine.toggle();destruct.warm();}
    } else {
      if (i.attack) {combat.toggleTargeting(drone);destruct.warm();}
      if (combat.targeting) {
        combat.moveTarget(dt,i.moveX,i.moveY,rig.look.yaw);
        if (i.confirm) combat.confirm();
        if (i.cancel) combat.cancel();
      }
    }
  }
  function onFoot(dt,i,idle) {
    const w=walker.state,bodies=traffic.near(w.x,w.z,9).slice();
    bodies.push(...garage.bodies());
    const move=idle ?? {moveX:i.moveX,moveY:i.moveY,sprint:i.boost,jump:i.jump,jumpHeld:input.raw.keys.has('Space') || i.gamepad,crouch:i.crouch,aim:combat.carbine.state.drawn && i.aim};
    const sw=swim?.update(dt,w,move,rig.look.yaw);
    if (sw?.entered>.6) {events.emit('splash',{x:w.x,y:sw.level,z:w.z,speed:1.2+sw.entered,size:.9});rig.shake(clamp(sw.entered/16,0,.5));}
    if (sw?.stroke) {audio.play('stroke',{gain:.6+sw.speed*.2});waterFx?.ring(w.x+Math.sin(rig.look.yaw)*.6,w.z+Math.cos(rig.look.yaw)*.6,1.1,sw.level);}
    if (sw) {w.swimming=sw.active;w.swimPhase=sw.phase;w.wade=sw.mode==='wade'?clamp(sw.depth/1.28,0,1):0;w.factor=sw.active?0:sw.factor;w.waterY=sw.level;}
    if (!sw?.active) walker.update(dt,move,rig.look.yaw,bodies);
    else {w.speed=sw.speed;combat.carbine.holster();}
    if (!swim && w.splash>.5) {events.emit('splash',{x:w.x,y:w.waterY,z:w.z,speed:w.splash,size:.9});w.splash=0;}
    if (w.wade>0 && Math.hypot(w.vx,w.vz)>.6) {stroke+=dt;if (stroke>.34) {stroke=0;waterFx?.ring(w.x,w.z,.7+w.wade*.5,w.waterY);audio.play('stroke',{gain:.35+w.wade*.3});}}
    if (w.landed>2) {audio.play('land',{gain:clamp(w.landed/9,.2,.9)});rig.shake(clamp((w.landed-5)/12,0,.5));}
    w.landed=0;
    if (w.pushed>3) {rig.shake(.5);audio.play('body',{gain:.7});}
    w.pushed=0;
    if (w.steps!==lastSteps) {lastSteps=w.steps;const step=walker.step();audio.play(step==='wood'?'step_wood':step,{gain:clamp(.45+w.speed*.1,.4,1.1)});}
    found=transit.busy?null:garage.near(w.x,w.y,w.z) ?? boats.near(w.x,w.y,w.z);
  }
  function update(dt,now=time+dt) {
    dt=clamp(dt,0,.1);
    if (busy) {
      busy.t+=dt;
      if (!busy.done && busy.t>.26) {busy.done=true;busy.action();}
      if (busy.t>.5) {busy=null;fade.style.opacity='0';}
    }
    const i=input.poll(combat.targeting);
    if (paused) return;
    time=now;
    world.solids.update(focus.x,focus.z);
    const mapped=hud?.mapOpen;
    handle(i,dt);
    const idle=mapped || busy || transit.busy?{moveX:0,moveY:0}:null,driving=mode==='drive',aboard=driving && !boats.active;
    garage.update(dt,idle?{brake:mapped?0:1}:i,aboard && !idle,focus);
    boats.update(dt,idle?{}:i,driving && !!boats.active);
    transit.update(dt);
    found=null;
    if (mode==='walk') onFoot(dt,i,idle);
    if (mode==='fly') {
      const d=drone.state,near=traffic.near(d.x,d.z,12).slice();
      near.push(...garage.bodies());
      drone.update(dt,idle ?? i,rig.look.yaw,{hover:combat.targeting,vehicles:near});
      if (d.bump>1) {
        audio.play(d.bumpKind==='wire'?'zap':'bump',{gain:clamp(d.bump/10,.2,1)});
        if (d.bump>6) {effects.sparks(d.bx,d.by,d.bz,0,0,.6,d.bumpKind==='wire'?16:8);rig.shake(clamp(d.bump/40,.05,.35));}
      }
      if (d.brush>.12) {if (Math.random()<dt*16*d.brush) {effects.leaves(d.x,d.y,d.z,.35,[.13,.23,.06],.4);audio.play('rustle',{gain:d.brush});}}
      if (d.wet>0) {events.emit('splash',{x:d.x,y:d.y-.3,z:d.z,speed:clamp(d.wet,1,7),size:.6});d.wet=0;}
      d.bump=0;
    }
    drone.setVisible(droneOut);
    drone.render(dt,mode==='fly');
    setFocus();
    const v=ride(),s=v.state;
    rig.update(dt,{vehicle:v,walker,drone,input:i,shake:driving?v.shake ?? 0:0});
    v.model?.setInside?.(driving && rig.driveView==='cockpit' && !rig.blending);
    // Reachable targets this frame.
    reach.length=0;
    for (const t of traffic.reachable(focus.x,focus.z,310)) reach.push(t);
    for (const b of garage.bodies(driving?garage.active:null)) reach.push(b);
    const c=combat.carbine.state,aimed=mode==='walk' && c.drawn && (c.aiming || c.hot>0),eyes=rig.eyes;
    if (mode==='walk') combat.updateCarbine(dt,idle?{}:i,walker.state,out=>eyes?firstPerson.muzzle(out):character.muzzle(out),{view:eyes?'first':'third'});
    else c.kickImpulse=0;
    combat.update(dt,time);
    for (let k=chain.length-1;k>=0;k--) if ((chain[k].t-=dt)<=0) {const q=chain.splice(k,1)[0];combat.blast(q.x,q.y,q.z,q.spec,'fuel');}
    destruct.update(dt);
    // Bodies on screen.
    character.setVisible(person==='foot');
    if (person==='foot') {
      character.update(dt,walker.state,{facing:rig.look.yaw,pitch:rig.look.pitch,weapon:c,strafe:aimed || eyes});
      character.setGhost(eyes);
    }
    if (mode==='walk' && eyes && !walker.state.swimming) firstPerson.update(dt,camera,c,Object.assign(walker.state,{strafe:i.moveX}),lookX,lookY,combat.blocked); else firstPerson.hide();
    const shown=traffic.near(focus.x,focus.z,30).slice(),mine=garage.bodies();
    shown.push(...mine);
    const onRoad=people.onRoad();
    traffic.update(dt,time,{own:mine.filter(b=>Math.hypot(b.x-focus.x,b.z-focus.z)<300),driving,walker:person==='foot'?walker.body():null,people:onRoad});
    people.update(dt,{vehicles:shown,walker:mode==='walk'?walker.body():null,playerDriving:driving});
    fleet.update(camera,dt,time);
    beams.update(lampList(),camera,world);
    effects.update(dt,camera);
    if (haze?.pass) haze.update(haze.pass,camera,effects.glow.hot);
    waterFx?.update(dt,camera);
    prompt=found?`<kbd>E</kbd>${found.moving?'Wait for it to stop':found.boat?'Take the boat':found.name?`Drive ${found.name==='suv'?'SUV':found.name}`:'Drive'}`:'';
    if (driving && !boats.active && garage.active.fire.lit>.25 && !garage.active.wrecked) prompt='<kbd>E</kbd>Fire, get out';
    frameState=state();
    hud?.update(dt,frameState);
    audio.update(dt,soundState(i));
  }
  const lamps=[];
  function lampList() { // who shows lights tonight
    lamps.length=0;
    for (const v of garage.live) {const h=(v.lights || v===garage.active && mode==='drive') && !v.wrecked;if (h) lamps.push({x:v.state.x,y:v.state.y-v.spec.cg,z:v.state.z,yaw:v.heading(),front:v.spec.length/2+v.spec.zc-(v.spec.cgz ?? 0)*0,rear:-v.spec.length/2+v.spec.zc,width:v.spec.width,head:1,brake:v.state.brake>.08?1:0,lamp:Math.min(1,v.spec.height*.46)});}
    for (const t of traffic.cars) if (t.fleet?.lights.head>0) lamps.push({x:t.x,y:t.y,z:t.z,yaw:t.yaw,front:t.spec.front,rear:t.spec.cargo?t.spec.cargo[0]:t.spec.rear,width:t.width,head:t.fleet.lights.head,brake:t.fleet.lights.brake,lamp:(t.spec.light[0]+t.spec.light[1])/2});
    return lamps;
  }
  function soundState(i) {
    const v=ride(),s=v.state,w=walker.state,d=drone.state,g=world.groundAt(focus.x,focus.z,focus.y);
    camera.getWorldDirection(dirV);
    return {mode,time,listener:{x:camera.position.x,y:camera.position.y,z:camera.position.z,fx:dirV.x,fz:dirV.z},speed:mode==='drive'?s.speed:mode==='walk'?w.speed:Math.hypot(d.vx,d.vy,d.vz),rpm:s.rpm,throttle:s.throttle,boosting:s.boosting,voice:v.spec.voice,dead:v.wrecked,
      slide:v.slideAmount(),grounded:s.grounded>0,paved:isPaved(v.surface),surface:v.surface,inCar:rig.inCar,horn:i.horn,vy:mode==='walk'?w.vy:0,
      effort:mode==='fly'?clamp(Math.hypot(d.ax,d.az)/18+Math.abs(d.vy)/14,0,1):0,altitude:g?focus.y-g.y:0,carDistance:Math.hypot(s.x-focus.x,s.z-focus.z),droneDistance:Math.hypot(d.x-focus.x,d.y-focus.y,d.z-focus.z),droneOn:droneOut,
      town:clamp(traffic.cars.length/40,0,1),green:clamp(1-(surfaceOf(g?.surface).grip-.6)*1.6,.3,1)};
  }
  function state() {
    const v=ride(),s=v.state,w=walker.state,d=drone.state,g=world.groundAt(focus.x,focus.z,focus.y);
    marks.car=mode==='drive'?null:{x:s.x,z:s.z};marks.person=person==='foot' && mode!=='walk'?{x:w.x,z:w.z}:null;marks.drone=droneOut && mode!=='fly'?{x:d.x,z:d.z}:null;
    const cs=combat.state();
    marks.target=cs.target;
    return {mode,paused,time,focus,yaw:activeYaw(),speed:mode==='drive'?s.speed:mode==='walk'?Math.hypot(w.vx,w.vz):Math.hypot(d.vx,d.vz),altitude:g?Math.max(0,focus.y-g.y):0,
      surface:mode==='drive'?v.surface:w.surface,firstPerson:rig.eyes,view:mode==='drive'?rig.driveView:rig.walkView,prompt,sprinting:w.sprinting,
      car:{x:s.x,y:s.y,z:s.z,yaw:v.heading(),forward:s.forward,rpm:s.rpm,gear:s.gear,throttle:s.throttle,brake:s.brake,nitro:s.nitro,boosting:s.boosting,health:v.health,fire:v.fire?.lit ?? 0,wrecked:v.wrecked,own:v.hero,type:v.type ?? 'own',grounded:s.grounded,airTime:s.airTime,upY:s.upY,slide:v.slideAmount(),recovered:s.recovered ?? 0},
      walker:{x:w.x,y:w.y,z:w.z,vx:w.vx,vy:w.vy,vz:w.vz,grounded:w.grounded,phase:w.phase,surface:w.surface,swimming:w.swimming},drone:{x:d.x,y:d.y,z:d.z,vx:d.vx,vy:d.vy,vz:d.vz,recovered:d.recovered},
      combat:cs,marks,traffic:traffic.cars.length,people:people.people.length,particles:effects.particles.live,ruins:destruct.state()};
  }
  return {
    update,spawn,travel,state,focus,fleet,events,assets,waterFx,traffic,people,audio,controls,walker,drone,rig,combat,effects,hud,haze,garage,boats,destruct,world,burner,
    get vehicle() {return ride();},
    get mode() {return mode;},
    get person() {return person;},
    get near() {return found;},
    setMode:requestMode,board,
    setPaused(v) {paused=!!v;input.setEnabled(!paused);audio.setPaused(paused);events.emit('paused',{paused});},
    get paused() {return paused;},
    get spawned() {return spawned;},
    /** Called with {x,y,z,hit} for every shot. Returns an unsubscribe function. */
    onShot:f=>events.on('shot',f),
    ready:Promise.all([garage.hero.model.loading,character.loading]),
    dispose() {
      offTile?.();input.dispose();hud?.dispose();fade.remove();audio.dispose();combat.dispose();firstPerson.dispose();people.dispose();traffic.dispose();beams.dispose();fleet.dispose();boats.dispose();
      destruct.dispose();world.solids.dispose();drone.dispose();character.dispose();garage.dispose();waterFx?.dispose();effects.dispose();assets.dispose();
    },
  };
}
