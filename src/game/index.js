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
import {createVehicle} from './vehicle.js';
import {createWalker} from './walker.js';
import {createDrone} from './drone.js';
import {createCharacter} from './character/character.js';
import {createCameraRig} from './camera.js';
import {createFleet} from './vehicles/fleet.js';
import {createTraffic} from './traffic.js';
import {createPeople} from './people.js';
import {createCombat} from './combat/combat.js';
import {createFirstPerson} from './combat/first-person.js';
import {createHud} from './hud.js';
import {createAudio} from './audio.js';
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
  const tier=tierOf(options.quality),events=emitter(),container=options.container ?? dom.parentElement ?? document.body;
  const assets=createAssets(renderer,{base:options.assetBase});
  const effects=createEffects(scene,world,{detail:tier.detail});
  const audio=createAudio({enabled:options.audio!==false});
  const input=createInput(dom,{onGesture:()=>audio.unlock()});
  const fleet=createFleet(scene,{scale:tier.fleet});
  const rig=createCameraRig(camera,world);
  if (options.fov) rig.fov=options.fov;
  const vehicle=createVehicle({scene,world,assets,effects,events});
  const walker=createWalker(world),character=createCharacter(scene,assets),drone=createDrone({scene,world,assets});
  const traffic=createTraffic({world,fleet,effects,events,camera,density:tier.traffic});
  const people=createPeople({scene,world,assets,effects,events,camera,traffic,density:tier.people});
  const firstPerson=createFirstPerson(scene,assets);
  let mode='drive',paused=false,person='car',droneOut=false,prompt='',lookX=0,lookY=0,tick=0,busy=null,time=0,lastSteps=0,frameState=null,spawned=false,flightYaw=0;
  const focus={x:0,y:0,z:0},playerBody=Object.assign(Object.create(null),{isPlayer:true,height:1.35,mass:1480}),reach=[],marks={car:null,person:null,drone:null,target:null,radius:23},overlap={depth:0,nx:0,nz:0,px:0,pz:0};
  const fade=document.createElement('div');
  fade.style.cssText='position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .22s;z-index:9';
  container.append(fade);

  const targets={
    vehicles:()=>reach,
    people:()=>people.people,
    damageVehicle(v,amount,h) {
      if (v.isPlayer) {
        vehicle.health=Math.max(6,vehicle.health-amount*.35);
        const k=h.force ?? 0;
        vehicle.car.impulse(h.dx*k*.6,h.blast?k*.75:0,h.dz*k*.6,vehicle.state.x-h.dx*.3,vehicle.state.y,vehicle.state.z-h.dz*.3);
        return;
      }
      if (h.blast) traffic.free(v);
      traffic.damage(v,amount,h);
    },
    hitPerson:(p,h)=>people.hit(p,h),
  };
  const combat=createCombat({scene,world,effects,events,camera,cameraRig:rig,targets});
  const hud=options.hud===false?null:createHud({container,world,index:traffic.index,units:options.units,onMap:onMapClick});

  // --- sounds and reactions -------------------------------------------------
  events.on('crash',e=>{
    const kind=/tree|fence|bench|wood/.test(e.kind)?'wood':/sign|pole|signal|hydrant|lamp/.test(e.kind)?'pole':e.kind==='building'?'wall':'crash';
    audio.play(kind,{gain:clamp(e.speed/12,.15,1.2),x:e.x,y:e.y,z:e.z});
    if (e.speed>5) audio.play('crash',{gain:clamp(e.speed/16,.2,1),x:e.x,y:e.y,z:e.z});
    rig.shake(clamp(e.speed/18,0,.9)*(Math.hypot(e.x-focus.x,e.z-focus.z)<6?1:.1));
  });
  events.on('land',e=>{audio.play('land',{gain:clamp(e.speed/6,.25,1.2)});rig.shake(clamp(e.speed/14,0,.5));});
  events.on('shot',e=>{audio.play('shot',{x:e.x,y:e.y,z:e.z});people.scare(e.x,e.z,60);traffic.scare(e.x,e.z,7);});
  events.on('impact',e=>audio.play(e.kind==='vehicle' || e.kind==='metal'?'ping':e.kind==='ground' && !isPaved(e.surface) || e.kind==='person'?'thud':'stone',{x:e.x,y:e.y,z:e.z}));
  events.on('dry',()=>audio.play('dry'));
  events.on('rocket',e=>audio.play('rocket',{x:e.x,y:e.y,z:e.z}));
  events.on('boom',e=>{audio.play('boom',{gain:e.big?1.3:1,rate:e.big?.85:1,x:e.x,y:e.y,z:e.z});people.scare(e.x,e.z,110,12);traffic.scare(e.x,e.z,10);});
  events.on('strike',e=>{audio.play('confirm');audio.play('incoming',{x:e.x,y:e.y+40,z:e.z});});
  events.on('target',()=>audio.play('tick'));
  events.on('cancel',()=>audio.play('tick',{rate:.8}));
  events.on('horn',e=>audio.play('honk',{x:e.x,y:e.y,z:e.z}));
  events.on('bump',e=>{audio.play('body',{gain:clamp(e.speed/10,.3,1),x:e.x,y:e.y,z:e.z});});

  const offTile=world.onTile?.(()=>{people.clearPaths();hud?.invalidateMap();});

  // --- modes -----------------------------------------------------------------
  const carBody=()=>Object.assign(playerBody,vehicle.body());
  function activeYaw() {return mode==='drive'?vehicle.heading():rig.look.yaw;}
  /** Run an action behind a short fade (travel). */
  function behindFade(action) {
    if (busy) return false;
    busy={t:0,action,done:false};
    fade.style.opacity='1';
    return true;
  }
  function exitSpot() {
    const s=vehicle.state,yaw=vehicle.heading(),c=Math.cos(yaw),sn=Math.sin(yaw);
    for (const [side,back] of [[1.5,0],[-1.5,0],[1.6,-1.6],[-1.6,-1.6],[0,-3],[0,3]]) {
      const x=s.x+c*side+sn*back,z=s.z-sn*side+c*back,g=world.groundAt(x,z,s.y+.5);
      if (!g || g.surface==='water' || Math.abs(g.y-(s.y-.5))>1.4) continue;
      let free=true;
      for (const q of world.colliders(x,z,1) ?? []) if (!q.gone && q.y1>g.y+.4 && q.y0<g.y+1.6 && discOverlap(q,x,z,.32,overlap)) free=false;
      if (free) return {x,z,y:g.y};
    }
    return {x:s.x+c*1.5,z:s.z-sn*1.5,y:s.y};
  }
  function enterMode(next,{instant=false}={}) {
    const previous=mode;
    if (next===previous) return false;
    if (combat.targeting) combat.cancel();
    if (next==='walk') {
      if (person==='car') {
        const p=exitSpot();
        walker.place(p.x,p.z,p.y);
        character.facing=vehicle.heading();
        person='foot';
        audio.play('door');
      }
      mode='walk';
      rig.setMode('walk',{yaw:previous==='drive'?vehicle.heading():character.facing,time:instant?0.01:.75});
    } else if (next==='drive') {
      if (person==='foot') {person='car';audio.play('door');audio.play('ignition',{gain:.8});combat.carbine.holster();}
      mode='drive';
      rig.setMode('drive',{yaw:vehicle.heading(),time:instant?.01:.85});
    } else {
      const from=previous==='drive'?vehicle.state:walker.state,yaw=previous==='drive'?vehicle.heading():rig.look.yaw;
      const d=drone.state;
      if (!droneOut || Math.hypot(d.x-from.x,d.z-from.z)>160) {
        let y=(previous==='drive'?from.y+1.4:from.y+2.4);
        drone.place(from.x+Math.sin(yaw)*.6,y,from.z+Math.cos(yaw)*.6,yaw);
        d.vy=4;
      }
      droneOut=true;flightYaw=yaw;
      mode='fly';
      rig.setMode('fly',{yaw,time:instant?.01:.9});
      combat.carbine.holster();
    }
    input.setMode(mode);
    events.emit('mode',{mode,previous});
    return true;
  }
  function requestMode(next) {
    if (next===mode || busy || !MODES.includes(next)) return false;
    if (mode==='drive' && next==='walk' && vehicle.state.speed>EXIT_SPEED) {hud?.note('Slow down to get out');return false;}
    const to=next==='drive'?vehicle.state:next==='walk' && person==='foot'?walker.state:focus;
    if (Math.hypot(to.x-focus.x,to.z-focus.z)>45) return behindFade(()=>{enterMode(next,{instant:true});rig.snap();});
    return enterMode(next);
  }
  const nearCar=()=>person==='foot' && Math.hypot(walker.state.x-vehicle.state.x,walker.state.z-vehicle.state.z)<3.4 && Math.abs(walker.state.y-vehicle.state.y)<2;

  function spawn(x,z,heading=0) {
    vehicle.place(x,z,heading);vehicle.repair();
    person='car';droneOut=false;
    walker.place(x,z);
    mode='drive';
    input.setMode('drive');
    rig.setMode('drive',{yaw:heading,time:.01});
    traffic.reset();people.reset();
    rig.look.orbit=0;
    setFocus();spawned=true;
    for (let k=0;k<30;k++) rig.update(1/30,{vehicle,walker,drone,input:{}});
    rig.snap();
  }
  /** Move the active body to the nearest road point. */
  function travel(x,z) {
    const n=traffic.index.nearest(x,z,120,l=>!l.isLink);
    if (!n) return false;
    return behindFade(()=>{
      const yaw=Math.atan2(n.dx,n.dz);
      if (mode==='drive') vehicle.place(n.x,n.z,yaw);
      else if (mode==='walk') walker.place(n.x,n.z);
      else {const g=world.groundAt(n.x,n.z);drone.place(n.x,(g?g.y:0)+14,n.z,rig.look.yaw);}
      if (mode==='drive') rig.setMode('drive',{yaw,time:.01});
      setFocus();
      traffic.reset();people.reset();
      for (let k=0;k<20;k++) rig.update(1/30,{vehicle,walker,drone,input:{}});
      rig.snap();
    });
  }
  function onMapClick({x,z,target,travel:go}) {
    if (target) combat.setTarget(x,z);
    else if (go) travel(x,z);
  }
  function setFocus() {
    const s=mode==='drive'?vehicle.state:mode==='walk'?walker.state:drone.state;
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
      else if (mode==='walk' && nearCar()) requestMode('drive');
    }
    if (i.view) rig.toggleView();
    if (i.wheel) rig.zoomBy(Math.exp(i.wheel*.001));
    const locked=input.locked,aimSlow=mode==='walk' && combat.carbine.state.aiming?.55:1,k=mode==='drive'?.005:locked?.0021*aimSlow:.004;
    lookX=i.lookX*k+i.stickX*2.7*dt*aimSlow;lookY=i.lookY*k*.9+i.stickY*2.0*dt*aimSlow;
    if (!(combat.targeting && i.gamepad)) rig.turn(lookX,lookY); else rig.turn(i.stickX*2.7*dt,i.stickY*2*dt);
    if (mode==='drive') {
      if (i.attack) combat.fireRocket(vehicle);
      if (i.lights) vehicle.toggleLights();
      if (i.right) {vehicle.right();vehicle.repair();}
    } else if (mode==='walk') {
      if (i.attack) {combat.carbine.toggle();audio.play('tick');}
      if (i.reload && combat.carbine.state.drawn && combat.carbine.state.ammo<30 && !combat.carbine.state.reloading) audio.play('reload');
    } else {
      if (i.attack) combat.toggleTargeting(drone);
      if (combat.targeting) {
        combat.moveTarget(dt,i.moveX,i.moveY,rig.look.yaw);
        if (i.confirm) combat.confirm();
        if (i.cancel) combat.cancel();
      }
    }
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
    time=now;tick++;
    const mapped=hud?.mapOpen;
    handle(i,dt);
    const idle=mapped || busy?{moveX:0,moveY:0}:null;
    const driving=mode==='drive';
    const s=vehicle.state;
    const close=traffic.near(s.x,s.z,14);
    vehicle.update(dt,idle?{brake:mapped?0:1}:i,driving && !idle,close);
    if (mode==='walk') {
      const w=walker.state,bodies=traffic.near(w.x,w.z,9).slice();
      bodies.push(carBody());
      walker.update(dt,idle ?? {moveX:i.moveX,moveY:i.moveY,sprint:i.boost,jump:i.jump,jumpHeld:input.raw.keys.has('Space') || i.gamepad,aim:combat.carbine.state.drawn && i.aim},rig.look.yaw,bodies);
      if (w.landed>2) {audio.play('land',{gain:clamp(w.landed/9,.2,.9)});rig.shake(clamp((w.landed-5)/12,0,.5));}
      w.landed=0;
      if (w.pushed>3) {rig.shake(.5);audio.play('body',{gain:.7});}
      w.pushed=0;
      if (w.steps!==lastSteps) {lastSteps=w.steps;const step=walker.step();audio.play(step==='wood'?'step_wood':step,{gain:clamp(.45+w.speed*.1,.4,1.1)});}
    }
    if (mode==='fly') {drone.update(dt,idle ?? i,rig.look.yaw,{hover:combat.targeting});if (drone.state.bump>1) audio.play('bump',{gain:clamp(drone.state.bump/10,.2,1)});drone.state.bump=0;}
    drone.setVisible(droneOut);
    drone.render(dt,mode==='fly');
    setFocus();
    rig.update(dt,{vehicle,walker,drone,input:i,shake:driving?vehicle.shake:0});
    // Reachable targets this frame.
    reach.length=0;
    for (const v of traffic.reachable(focus.x,focus.z,310)) reach.push(v);
    if (!driving) reach.push(carBody());
    const c=combat.carbine.state,aimed=mode==='walk' && c.drawn && (c.aiming || c.hot>0),eyes=rig.eyes;
    if (mode==='walk') combat.updateCarbine(dt,idle?{}:i,walker.state,out=>eyes?firstPerson.muzzle(out):character.muzzle(out),{view:eyes?'first':'third'});
    else c.kickImpulse=0;
    combat.update(dt,time);
    // Bodies on screen.
    character.setVisible(person==='foot');
    if (person==='foot') {
      character.update(dt,walker.state,{facing:rig.look.yaw,pitch:rig.look.pitch,weapon:c,strafe:aimed || eyes});
      character.setGhost(eyes);
    }
    if (mode==='walk' && eyes) firstPerson.update(dt,camera,c,walker.state,lookX,lookY,combat.blocked); else firstPerson.hide();
    const shown=traffic.near(focus.x,focus.z,30).slice();
    if (shown.indexOf(playerBody)<0) shown.push(carBody());
    const onRoad=people.onRoad();
    const pl=Math.hypot(s.x-focus.x,s.z-focus.z)<300?carBody():null;
    traffic.update(dt,time,{playerCar:pl,driving,walker:person==='foot'?walker.body():null,people:onRoad});
    people.update(dt,{vehicles:shown,walker:mode==='walk'?walker.body():null,playerDriving:driving});
    fleet.update(camera,dt,time);
    effects.update(dt,camera);
    prompt=mode==='walk' && nearCar()?'<kbd>E</kbd>Drive':'';
    frameState=state();
    hud?.update(dt,frameState);
    audio.update(dt,soundState(i));
  }
  function soundState(i) {
    const s=vehicle.state,w=walker.state,d=drone.state,g=world.groundAt(focus.x,focus.z,focus.y);
    camera.getWorldDirection(dirV);
    return {mode,time,listener:{x:camera.position.x,y:camera.position.y,z:camera.position.z,fx:dirV.x,fz:dirV.z},speed:mode==='drive'?s.speed:mode==='walk'?w.speed:Math.hypot(d.vx,d.vy,d.vz),rpm:s.rpm,throttle:s.throttle,boosting:s.boosting,
      slide:vehicle.slideAmount(),grounded:s.grounded>0,paved:isPaved(vehicle.surface),surface:vehicle.surface,inCar:rig.inCar,horn:i.horn,vy:mode==='walk'?w.vy:0,
      effort:mode==='fly'?clamp(Math.hypot(d.ax,d.az)/18+Math.abs(d.vy)/14,0,1):0,altitude:g?focus.y-g.y:0,carDistance:Math.hypot(s.x-focus.x,s.z-focus.z),droneDistance:Math.hypot(d.x-focus.x,d.y-focus.y,d.z-focus.z),droneOn:droneOut,
      town:clamp(traffic.cars.length/40,0,1),green:clamp(1-(surfaceOf(g?.surface).grip-.6)*1.6,.3,1)};
  }
  const dirV=new THREE.Vector3();
  function state() {
    const s=vehicle.state,w=walker.state,d=drone.state,g=world.groundAt(focus.x,focus.z,focus.y);
    marks.car=mode==='drive'?null:{x:s.x,z:s.z};marks.person=person==='foot' && mode!=='walk'?{x:w.x,z:w.z}:null;marks.drone=droneOut && mode!=='fly'?{x:d.x,z:d.z}:null;
    const cs=combat.state();
    marks.target=cs.target;
    return {mode,paused,time,focus,yaw:activeYaw(),speed:mode==='drive'?s.speed:mode==='walk'?Math.hypot(w.vx,w.vz):Math.hypot(d.vx,d.vz),altitude:g?Math.max(0,focus.y-g.y):0,
      surface:mode==='drive'?vehicle.surface:w.surface,firstPerson:rig.eyes,view:mode==='drive'?rig.driveView:rig.walkView,prompt,
      car:{x:s.x,y:s.y,z:s.z,yaw:vehicle.heading(),forward:s.forward,rpm:s.rpm,gear:s.gear,throttle:s.throttle,brake:s.brake,nitro:s.nitro,boosting:s.boosting,health:vehicle.health,grounded:s.grounded,airTime:s.airTime,upY:s.upY,slide:vehicle.slideAmount(),holding:s.holding},
      walker:{x:w.x,y:w.y,z:w.z,vx:w.vx,vy:w.vy,vz:w.vz,grounded:w.grounded,phase:w.phase,surface:w.surface},drone:{x:d.x,y:d.y,z:d.z,vx:d.vx,vy:d.vy,vz:d.vz},
      combat:cs,marks,traffic:traffic.cars.length,people:people.people.length,particles:effects.particles.live};
  }
  return {
    update,spawn,travel,state,focus,fleet,events,traffic,people,audio,controls,vehicle,walker,drone,rig,combat,effects,hud,
    get mode() {return mode;},
    setMode:requestMode,
    setPaused(v) {paused=!!v;input.setEnabled(!paused);audio.setPaused(paused);events.emit('paused',{paused});},
    get paused() {return paused;},
    get spawned() {return spawned;},
    /** Called with {x,y,z,hit} for every shot. Returns an unsubscribe function. */
    onShot:f=>events.on('shot',f),
    ready:Promise.all([vehicle.model.loading,character.loading]),
    dispose() {
      offTile?.();input.dispose();hud?.dispose();fade.remove();audio.dispose();combat.dispose();firstPerson.dispose();people.dispose();traffic.dispose();fleet.dispose();
      drone.dispose();character.dispose();vehicle.dispose();effects.dispose();assets.dispose();
    },
  };
}
