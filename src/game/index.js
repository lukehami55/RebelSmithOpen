// The game: one object the app creates after the world exists.
//   const game=createGame({scene,camera,renderer,world,dom,options});
//   game.spawn(x,z,heading);              heading is yaw: 0 faces +z (south), forward=(sin,cos)
//   each frame: game.update(dt,time)      moves everything and the camera
// options: {quality:'low'|'balanced'|'high', container, units:'imperial'|'metric', audio:true, hud:true,
//           assetBase:'assets/game/', onPause(), fov}
import {toGeo,withinLower48} from '../data/geography.js';
import * as THREE from 'three';
import {createAssets} from './assets.js';
import {createRecovery} from './core/recovery.js';
import {roadFrom,dryFrom} from './core/road.js';
import {createInput,controls,kidsControls,suppressCombat} from './input.js';
import {createEffects} from './fx/effects.js';
import {createBeams} from './fx/beams.js';
import {createHaze} from './fx/haze.js';
import {createGarage} from './garage.js';
import {createBurner} from './vehicles/burn.js';
import {createDestruction} from './destruction/index.js';
import {createWalker} from './walker.js';
import {createDrone} from './drone.js';
import {NAMES as CAR_NAMES} from './vehicles/specs.js';
import {createBoats} from './boats.js';
import {createCharacter} from './character/character.js';
import {createCameraRig} from './camera.js';
import {createFleet} from './vehicles/fleet.js';
import {createCarDust} from './vehicles/dust.js';
import {createTraffic} from './traffic.js';
import {createPeople} from './people.js';
import {createCombat} from './combat/combat.js';
import {createZombies} from './zombies/index.js';
import {warmReel} from './zombies/mix.js';
import {createEvacuation} from './zombies/evacuation.js';
import {createFirstPerson} from './combat/first-person.js';
import {createHud} from './hud.js';
import {createWaypoint} from './nav/waypoint.js';
import {createBeacon} from './nav/beacon.js';
import {createAudio} from './audio.js';
import {createTransit} from './transit.js';
import {wireSounds} from './sounds.js';
import {createUnderwater} from './water/underwater.js';
import {createBeneath} from './water/beneath.js';
import {createGear} from './water/oars.js';
import {paddleOf} from './character/seated.js';
import {createActors} from './core/actors.js';
import {waterKit} from './core/water-kit.js';
import {tierOf} from './settings.js';
import {isPaved,surfaceOf} from './physics/surfaces.js';
import {discOverlap} from './physics/shapes.js';
import {clamp} from './core/math.js';
import {createTrains} from './trains.js';
import {env} from '../render/environment.js';
import {worldView} from './core/world-view.js';
import {prepare} from '../render/prepare.js';
import {heldBack,heldFlight} from '../world/leash.js';
import {BOOST,CRUISE} from './physics/flight.js';

export {controls};
export {createFleet} from './vehicles/fleet.js';
export {signalState} from './traffic/signals.js';
const BOAT_NAMES={runabout:'runabout',pontoon:'pontoon boat',fishing:'fishing boat',rowboat:'rowing boat',sailboat:'sailboat',cruiser:'cruiser',jetski:'jet ski',kayak:'kayak',canoe:'canoe',paddleboard:'paddleboard'};
const MODES=['drive','walk','fly'],EXIT_SPEED=5;

function emitter() {
  const map=new Map();
  return {
    on(type,f) {if (!map.has(type)) map.set(type,new Set());map.get(type).add(f);return ()=>map.get(type).delete(f);},
    emit(type,data) {for (const f of map.get(type) ?? []) f(data);for (const f of map.get('*') ?? []) f(type,data);},
  };
}

export function createGame({scene,camera,renderer,world:source,dom,options={}}) {
  let zombies=null;
  const world=worldView(source);
  world.water=waterKit;
  const actors=createActors(source);
  const tier=tierOf(options.quality),events=emitter(),container=options.container ?? dom.parentElement ?? document.body;
  const assets=createAssets(renderer,{base:options.assetBase});
  const effects=createEffects(scene,world,{detail:tier.detail,lights:tier.lights});
  let showHands=true,glovedModel=null;
  const audio=createAudio({enabled:options.audio!==false,world,hour:options.hour});
  const input=createInput(dom,{onGesture:()=>audio.unlock(),onUnlock:()=>askPause(),onLost:()=>askPause('Controller disconnected')});
  const fleet=createFleet(scene,{scale:tier.fleet,cull:options.cull}),beams=createBeams(scene);
  const rig=createCameraRig(camera,world);
  if (options.fov) rig.fov=options.fov;
  const burner=createBurner({effects,events});
  // Destruction's looks are linked in the background after arrival (render/prepare.js), not before play.
  // Destruction's looks are linked while the place is made, not in play (?looksearly=0: after arrival, in the slow lane, as before).
  const destruct=createDestruction({scene,world,effects,events,renderer,camera,detail:tier.detail,link:prepare,early:new URLSearchParams(location.search).get('looksearly')!=='0'});
  if (source.tiles) {
    world.damage=hit=>!world.kidsMode && !zombies && destruct.damage(hit);
    world.blast=(...args)=>!world.kidsMode && destruct.blast(...args);
  }
  const waterFx=waterKit.createWaterFx?.({scene,world}) ?? null,swim=waterKit.createSwim?.(world) ?? null;
  const walker=createWalker(world),character=createCharacter(scene,assets,{ground:(x,z,y)=>walker.standAt(x,z,y)}),drone=createDrone({scene,world,assets});
  walker.external=Boolean(swim);
  const traffic=createTraffic({world,fleet,effects,events,camera,burner,density:tier.traffic,hour:options.hour,lanes:options.lanes});
  const trains=createTrains({scene,world:source,traffic});
  const people=createPeople({scene,world,assets,effects,events,camera,traffic,density:tier.people,hour:options.hour});
  const garage=createGarage({scene,world,assets,effects,events,fleet,traffic,burner,afloat:(x,z,r)=>actors.near(x,z,r,{without:'land'}).filter(b=>b.kind==='boat')}),boats=createBoats({scene,world,effects,events,kit:waterKit,actors,camera});
  actors.join('land',(x,z,r,push)=>{if (zombies) return;for (const b of traffic.near(x,z,r)) push(b);for (const b of garage.bodies()) if ((b.x-x)**2+(b.z-z)**2<(r+b.length/2)**2) push(b);});
  // The player in the water is seen by hulls like any other swimmer.
  const swimmer={kind:'swimmer',player:true,x:0,y:0,z:0,yaw:0,vx:0,vz:0,wy:0,length:1.2,width:.55,height:.5,mass:78,give(dx,dz,dvx,dvz) {const w=walker.state;w.x+=dx;w.z+=dz;w.vx+=dvx;w.vz+=dvz;w.pushed=Math.max(w.pushed,Math.hypot(dvx,dvz));}};
  actors.join('player',(x,z,r,push)=>{
    const w=walker.state;
    if (person!=='foot' || !w.swimming || w.swim?.under>1.2 || Math.hypot(w.x-x,w.z-z)>r+.6) return;
    Object.assign(swimmer,{x:w.x,y:w.y+.7,z:w.z,yaw:Math.atan2(w.vx,w.vz),vx:w.vx,vz:w.vz});
    push(swimmer);
  });
  // People on foot are bodies too: the player, the drone and hulls meet them and they give way.
  actors.join('people',(x,z,r,push)=>{
    for (const p of people.people) {
      if (p.state==='down' || (p.x-x)**2+(p.z-z)**2>(r+.5)**2) continue;
      const b=p.body ??={kind:'person',r:.28,length:.56,width:.56,mass:72,wy:0,give:(dx,dz,dvx,dvz,dw,scare)=>people.nudge(p,dx,dz,dvx,dvz,scare)};
      b.x=p.x;b.y=p.y;b.z=p.z;b.yaw=p.yaw;b.vx=Math.sin(p.yaw)*p.speed;b.vz=Math.cos(p.yaw)*p.speed;b.height=1.72*p.scale;
      push(b);
    }
  });
  const beneath=createBeneath({scene,world,camera}),underwater=createUnderwater({scene,camera,world,audio}),gear=createGear(scene,paddleOf);
  const firstPerson=createFirstPerson(scene,assets),haze=tier.lights?createHaze():null;
  const focus={x:0,y:0,z:0},reach=[],marks={car:null,person:null,drone:null,target:null,radius:23},overlap={depth:0,nx:0,nz:0,px:0,pz:0},dirV=new THREE.Vector3();
  let mode='drive',paused=false,person='car',droneOut=false,prompt='',lookX=0,lookY=0,busy=null,time=0,lastSteps=0,frameState=null,spawned=false,found=null,stroke=0,ripple=0,warned=false,swum=0,hold=0;
  const fade=document.createElement('div');
  fade.style.cssText='position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .22s;z-index:9';
  container.append(fade);
  /** What the player drives: a boat, or the garage's active vehicle. */
  const ride=()=>boats.active ?? garage.active;

  const targets={
    vehicles:()=>zombies?[]:reach,
    people:()=>zombies?zombies.targets:people.people,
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
    hitPerson:(p,h)=>zombies?zombies.hit(p):people.hit(p,h),
  };
  const combat=createCombat({scene,world,effects,events,camera,cameraRig:rig,targets});
  const hud=options.hud===false?null:createHud({container,camera,world,index:traffic.index,units:options.units,onMap:onMapClick});
  const waypoint=createWaypoint({onArrive:m=>hud?.note(`You have arrived: ${m.title}`),onChange(m,why) {if (why==='set') hud?.note(`Waypoint set: ${m.title}`);else if (why==='cleared') hud?.note('Waypoint cleared');events.emit('waypoint',{mark:m,why});}});
  const beacon=createBeacon(scene,world);
  const askPause=(why='')=>{if (paused || !spawned) return;hud?.hints.learn('pause');events.emit('pause',{why});options.onPause?.(why);};
  const transit=createTransit({garage,walker,character,rig,audio,events,world});
  const heard=wireSounds({events,audio,rig,people,traffic,focus,survival:()=>zombies?.sounds});

  events.on('reset',()=>{garage.reset();boats.reset();actors.clear();swim?.reset();transit.stop();trains.reset();traffic.clear();people.reset();fleet.forget();effects.clear();carDust.clear();chain.length=0;});
  // What a blast raises comes down on the cars about it.
  const carDust=createCarDust({fleet,own:()=>garage.live,weather:()=>({wet:env.uWet.value,snow:env.uSnow.value}),water:(x,z)=>world.waterAt(x,z),
    cars:(x,z,r,visit)=>{fleet.parkedNear(x,z,r,visit);for (const c of traffic.cars) if (c.mode!=='parked' && (c.x-x)**2+(c.z-z)**2<r*r) visit(c.fleet);}});
  events.on('explosion',e=>carDust.blast(e.x,e.y,e.z,e.radius));
  // --- chain reactions ---------------------------------------------------------
  const chain=[];
  events.on('wreck',e=>chain.push({t:.06,x:e.x,y:e.y,z:e.z,spec:{radius:8.5,power:165}}));
  events.on('fuel',e=>chain.push({t:.12,x:e.x,y:e.y,z:e.z,spec:{radius:e.radius,power:e.power}}));
  traffic.setBusBoard(e=>people.busBoard(e));
  events.on('parkWalk',e=>people.parkWalk(e));
  events.on('driver',e=>people.eject(e.x,e.y,e.z,e.yaw,e.fromX,e.fromZ));
  events.on('pump',e=>people.pump(e));events.on('pumpboard',e=>people.pumpBoard(e));events.on('pumped',e=>people.pumped(e.key));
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
  events.on('wreck',e=>{if (e.vehicle && e.vehicle===ride() && person==='car') bail(true);});
  function bail(blown=false) {
    const v=ride(),p=exitSpot();
    if (!p) return;
    transit.stop();
    if (boats.active) boats.leave();
    setWalker(p.x,p.z,p.y);
    if (blown) {const a=v.heading()+Math.PI/2;Object.assign(walker.state,{vx:Math.sin(a)*5,vz:Math.cos(a)*5,vy:4,grounded:false});rig.shake(1);}
    character.facing=v.heading();
    person='foot';
    if (mode==='drive') setMode('walk',{yaw:v.heading(),time:.5});
    hud?.note(blown?v.boat?'Your boat is sinking':'Your vehicle is destroyed':'Fire! Get clear');
  }
  if (waterFx) {
    events.on('splash',e=>{waterFx.splash(e.x,e.z,clamp((e.size ?? 1)*(e.speed ?? 3)*.16,.2,5),e.y);audio.play('splash',{gain:clamp((e.speed ?? 3)/9,.25,1.2),x:e.x,y:e.y,z:e.z});});
    events.on('wake',e=>waterFx.wake(e.id ?? 'wake',e.x,e.z,Math.atan2(e.vx,e.vz),e.speed,e.size,e.y,e.hull));
  } else events.on('splash',e=>{effects.splash(e.x,e.y,e.z,clamp((e.speed ?? 3)*.4,.4,5));audio.play('splash',{gain:clamp((e.speed ?? 3)/9,.25,1.2),x:e.x,y:e.y,z:e.z});});

  // --- tiles arriving --------------------------------------------------------------
  const rescue=(x,z)=>{const n=traffic.index.nearest(x,z,60,l=>!l.isLink);return n?{x:n.x,z:n.z,yaw:Math.atan2(n.dx,n.dz)}:null;};
  const roadAbout=(x,z)=>roadFrom(traffic.index,x,z,{water:(px,pz)=>world.waterAt(px,pz)});
  const offTile=world.onTile?.((kind,tile)=>{
    people.clearPaths();hud?.invalidateMap(kind,tile);
    if (kind!=='add' || !spawned) return;
    traffic.tileAdded(tile);
    traffic.index.refresh(world.network);
    actors.apply(tile);boats.settle(tile);
    garage.settle(tile,rescue);
    const [w,n,e,s]=tile.bounds,inside=b=>b.x>w && b.x<e && b.z>n && b.z<s;
    if (person==='foot' && inside(walker.state) && !walker.state.swimming) walker.settle(()=>rescue(walker.state.x,walker.state.z));
    if (droneOut && inside(drone.state)) drone.settle();
  });

  // --- modes -----------------------------------------------------------------
  function activeYaw() {return mode==='drive'?ride().heading():rig.look.yaw;}
  /** Run an action behind a short fade (travel). at {x,z}: a leap there; the fade lifts once the world says its ground is ready. */
  function behindFade(action,at=null) {
    if (busy) return false;
    busy={t:0,action,done:false,at};
    if (at) {
      events.emit('leap',at);
      const from=focus.x,fz=focus.z,go=action;
      // Far from where they were, the street had no cars: it fills as it would at a start, unseen.
      busy.action=()=>{go();if (Math.hypot(at.x-from,at.z-fz)>400) {traffic.reset();people.reset();}};
    }
    fade.style.opacity='1';
    return true;
  }
  /** Put the person somewhere new; nothing they were in the middle of follows. */
  function setWalker(x,z,y) {
    swim?.reset();
    walker.place(x,z,y);
  }
  /** Is there room to stand at a point, and nothing solid between it and (fx,fz)? Returns the floor or null. */
  function standing(x,z,y,fx,fz,drop=1.5) {
    const g=world.floorAt(x,z,y+.6);
    if (!g || Math.abs(g.y-y)>drop) return null;
    for (const q of world.colliders(x,z,1) ?? []) if (!q.gone && q.kind!=='car' && q.y1>g.y+.4 && q.y0<g.y+1.6 && discOverlap(q,x,z,.32,overlap)) return null;
    for (const b of actors.near(x,z,6)) if (b!==ride().body && b.vehicle!==ride() && Math.abs(b.y-g.y)<1.6) {
      const c=Math.cos(b.yaw),sn=Math.sin(b.yaw),dx=x-b.x,dz=z-b.z;
      if (Math.abs(dx*c-dz*sn)<b.width/2+.33 && Math.abs(dx*sn+dz*c)<b.length/2+.33) return null;
    }
    const dx=x-fx,dz=z-fz,d=Math.hypot(dx,dz);
    if (d>.3 && world.raycast?.(fx,Math.max(y,g.y)+1,fz,dx/d,0,dz/d,d,{posts:false,ground:false})) return null;
    return g;
  }
  function exitSpot() {
    const v=ride(),s=v.state,yaw=v.heading(),c=Math.cos(yaw),sn=Math.sin(yaw),w=v.spec.width/2+.55,l=v.spec.length/2+.7,foot=s.y-v.spec.cg;
    if (v.boat) return boatExit(v);
    const at=(side,back)=>[s.x+c*side+sn*back,s.z-sn*side+c*back];
    for (const drop of [.9,2.2]) for (const dry of [true,false]) for (const [side,back] of [[w,-.2],[-w,-.2],[w,-1.4],[-w,-1.4],[w,1.2],[-w,1.2],[0,-l],[0,l],[w+1,0],[-w-1,0],[w+1,-2],[-w-1,-2]]) {
      const [x,z]=at(side,back),g=standing(x,z,foot,s.x,s.z,drop);
      if (!g) continue;
      const wet=world.waterAt(x,z);
      if (dry && wet && wet.y>g.y+.5) continue;
      return {x,z,y:g.y};
    }
    // Hemmed in or over a drop: out through the top.
    return {x:s.x,z:s.z,y:foot+v.spec.height+.1,top:true};
  }
  /** From a boat: the dock or bank beside it, else over the side. */
  function boatExit(v) {
    const s=v.state,yaw=v.heading(),c=Math.cos(yaw),sn=Math.sin(yaw),level=v.hull.state.level ?? s.y;
    let best=null;
    for (let k=0;k<20;k++) for (const out of [.6,1.2,1.9]) {
      const a=k/20*6.283,ux=Math.sin(a),uz=Math.cos(a),lx=ux*c-uz*sn,lz=ux*sn+uz*c,edge=Math.min(v.spec.width/2/Math.max(1e-3,Math.abs(lx)),v.spec.length/2/Math.max(1e-3,Math.abs(lz)))+out,x=s.x+ux*edge,z=s.z+uz*edge;
      let y=null;
      for (const q of world.colliders(x,z,.2) ?? []) if (!q.gone && q.kind==='dock' && q.ring && q.y1>level-.2 && q.y1<level+1.6 && discOverlap(q,x,z,.05,overlap)) y=Math.max(y ?? -1e9,q.y1);
      const g=world.groundAt(x,z,level+1);
      if (y===null && g && !g.provisional && g.surface!=='water' && Math.abs(g.y-level)<1.6 && !(world.waterAt(x,z)?.depth>.2)) y=g.y;
      if (y===null || !standing(x,z,y,s.x,s.z,1)) continue;
      const score=out+(y-level)*.2;
      if (!best || score<best.score) best={score,x,z,y};
    }
    if (best) return best;
    for (const [side,back] of [[1,0],[-1,0],[1,-1],[-1,-1],[0,-1.3],[0,1.3]]) {
      const d=side*(v.spec.width/2+.6),b=back*(v.spec.length/2-.2+(side?0:.8)),x=s.x+c*d+sn*b,z=s.z-sn*d+c*b,q=world.waterAt(x,z);
      if (q && standing(x,z,q.y-q.depth,x,z,9)) return {x,z,y:Math.max(q.y-q.depth,q.y-1.1),wet:true};
    }
    return {x:s.x,z:s.z,y:s.y+.5,wet:true};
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
        setWalker(p.x,p.z,p.y);
        if (p.top || p.wet) Object.assign(walker.state,{y:p.y,grounded:false});
        character.facing=v.heading();
        person='foot';
        if (v.boat) {boats.leave();if (p.wet) {walker.state.vx=v.state.vx*.6;walker.state.vz=v.state.vz*.6;}audio.play('body',{gain:.3});}
        else transit.leave(v,{fast:instant});
      }
      setMode('walk',{yaw:previous==='drive'?ride().heading():character.facing,time:instant?0.01:.75});
    } else if (next==='drive') {
      garage.recall();
      if (person==='foot') {person='car';swim?.reset();combat.carbine.holster();if (!world.kidsMode && combat.carbine.resupply() && garage.active.hero) hud?.note('Ammunition restocked');audio.play('door');if (!garage.active.wrecked) audio.play('ignition',{gain:.8});}
      setMode('drive',{yaw:ride().heading(),time:instant?.01:.85});
    } else {
      const from=previous==='drive'?ride().state:walker.state,yaw=previous==='drive'?ride().heading():rig.look.yaw,d=drone.state;
      if (!droneOut || Math.hypot(d.x-from.x,d.z-from.z)>160) {
        drone.place(from.x+Math.sin(yaw)*.6,previous==='drive'?from.y+1.4+Math.max(0,(ride().spec.height ?? 1.4)-1.5):from.y+2.4,from.z+Math.cos(yaw)*.6,yaw);
        d.vy=4;
      } else drone.launch();
      droneOut=true;
      setMode('fly',{yaw,time:instant?.01:.9});
      combat.carbine.holster();
    }
    return true;
  }
  function requestMode(next) {
    if (zombies) return false;
    if (next===mode || busy || transit.busy || !MODES.includes(next)) return false;
    if (mode==='drive' && next==='walk' && ride().state.speed>EXIT_SPEED) {hud?.note('Slow down to get out');return false;}
    if (next==='drive' && person==='foot') {
      if (mode==='walk' && found && !found.moving) return board(found);
      if (!boats.active && garage.recall().wrecked) return behindFade(()=>{ // a fresh car on the nearest road
        const h=garage.hero,w=walker.state,n=roadAbout(w.x,w.z) ?? dryAt.at;
        garage.use(h);h.repair();
        h.place(n?.x ?? w.x+3,n?.z ?? w.z,n?.yaw ?? 0,n?n.y+.5:undefined);
        enterMode('drive',{instant:true});rig.snap();
      });
    }
    const to=next==='drive'?ride().state:next==='walk' && person==='foot'?walker.state:focus;
    if (Math.hypot(to.x-focus.x,to.z-focus.z)>45) return behindFade(()=>{enterMode(next,{instant:true});rig.snap();},{x:to.x,z:to.z});
    return enterMode(next);
  }
  /** Get into what stands here: door, seat, engine. */
  function board(target) {
    if (zombies) return false;
    if (transit.busy) return false;
    // Nobody wades to the door of a drowned car: both are taken out.
    if (target.vehicle?.drowned) return towed(target.vehicle,()=>{garage.use(target.vehicle);enterMode('drive',{instant:true});});
    if (target.boat) {
      const boat=boats.board(target.boat);
      if (!boat) {hud?.note('That boat cannot be taken');return false;}
      person='car';combat.carbine.holster();swim?.reset();
      events.emit('boarded',{vehicle:boat});
      setMode('drive',{yaw:boats.active.heading(),time:.8});
      return true;
    }
    const v=garage.board(target);
    swim?.reset();
    combat.carbine.holster();
    transit.enter(v,{
      seated() {person='car';if (!world.kidsMode && combat.carbine.resupply()) hud?.note('Ammunition restocked');},
      look() {setMode('drive',{yaw:v.heading(),time:.85});},
      lost() {if (mode==='drive') setMode('walk',{yaw:character.facing,time:.5});},
    });
    return true;
  }

  // Have the final light counts in place for the world's asynchronous
  // shader warm-up. Changing them on the first playable frame recompiles
  // every lit material while both peers wait.
  let prepared=null;
  function prepareZombies() {
    warmReel();
    if (!zombies) prepared ??= createEvacuation(scene,fleet);
  }
  function endZombies() {
    prepared?.dispose();prepared=null;
    if (!zombies) return;
    zombies.dispose();zombies=null;
    traffic.setEnabled(true);
    garage.hero.model.setVisible(true);
  }
  function spawn(x,z,heading=0,match=null,arrivalMode='drive') {
    if (world.kidsMode) match=null;
    // Never run a pending local move in the new coordinate frame.
    busy=null;fade.style.opacity='0';
    if (combat.targeting) combat.cancel();
    recovery.reset();tried.t=-9;dryAt.at=null;
    const evacuation=match?prepared:null;
    if (match) prepared=null;
    endZombies();
    garage.reset();boats.leave();transit.stop();
    const h=garage.hero;
    h.repair();h.place(x,z,heading);
    person='car';droneOut=false;
    setWalker(x,z);
    mode='drive';
    input.setMode('drive');
    rig.setMode('drive',{yaw:heading,time:.01});
    traffic.reset();people.reset();
    if (match) {
      h.model.setVisible(false);
      traffic.clear();traffic.setEnabled(false);
      person='foot';
      zombies=createZombies({room:match.room,world,scene,evacuation:evacuation ?? createEvacuation(scene,fleet),assets,container,camera,walker,character,combat,people,rig,audio,hud,effects,events,respawn() {
        setWalker(x,z,match.room?.spawn?.y);
        character.facing=heading;
        setMode('walk',{yaw:heading,time:.01});
        rig.snap();
      }});
    }
    if (!match && arrivalMode!=='drive') enterMode(arrivalMode,{instant:true});
    rig.look.orbit=0;
    setFocus();spawned=true;
    for (let k=0;k<60;k++) world.solids.update(x,z);
    for (let k=0;k<30;k++) rig.update(1/30,{vehicle:h,walker,drone,input:{}});
    rig.snap();
  }
  /** Move the active body to the nearest road point. */
  function travel(x,z) {
    if (zombies || !withinLower48(...toGeo(x,z,source.origin))) return false;
    const n=traffic.index.nearest(x,z,120,l=>!l.isLink) ?? (mode!=='drive' && world.groundAt(x,z)?{x,z,y:world.groundAt(x,z).y,dx:0,dz:1}:null);
    if (!n || !withinLower48(...toGeo(n.x,n.z,source.origin))) return false;
    return behindFade(()=>{
      const yaw=Math.atan2(n.dx,n.dz);
      if (mode==='drive') {if (boats.active) {boats.leave();garage.use(garage.hero);}garage.recall().place(n.x,n.z,yaw,n.y+.5);}
      else if (mode==='walk') setWalker(n.x,n.z,n.y);
      else {const g=world.groundAt(n.x,n.z);drone.place(n.x,(g?g.y:0)+14,n.z,rig.look.yaw);}
      if (mode==='drive') rig.setMode('drive',{yaw,time:.01});
      setFocus();
      traffic.reset();people.reset();
      for (let k=0;k<20;k++) rig.update(1/30,{vehicle:ride(),walker,drone,input:{}});
      rig.snap();
    },{x:n.x,z:n.z});
  }
  function onMapClick(p) {
    if (p.target) combat.setTarget(p.x,p.z);
    else if (withinLower48(...toGeo(p.x,p.z,source.origin))) options.onMapPoint?.(p);
  }
  function setFocus() {
    const s=mode==='drive'?ride().state:mode==='walk'?walker.state:drone.state;
    focus.x=s.x;focus.y=s.y;focus.z=s.z;
  }

  const recovery=createRecovery();
  let lookRate=1,lookSign=1;
  const tried={t:-9,x:0,z:0};
  /** Righted twice in one place: it is stuck there, and goes back to the road. */
  function wedged(v) {
    const s=v.state,again=time-tried.t<6 && Math.hypot(s.x-tried.x,s.z-tried.z)<3;
    tried.t=time;tried.x=s.x;tried.z=s.z;
    if (!again || v.boat) return false;
    const n=roadAbout(s.x,s.z);
    if (!n) return false;
    tried.t=-9;
    return behindFade(()=>{v.place(n.x,n.z,n.yaw,n.y+.5);if (v.hero && !v.wrecked) v.repair();rig.snap();},Math.hypot(n.x-s.x,n.z-s.z)>45?{x:n.x,z:n.z}:null);
  }
  /** A drowned car is towed out: to the nearest road however far, else to where it last stood dry, else to any dry ground. */
  const dryAt={at:null,t:0};
  function towed(v,aboard=null) {
    const s=v.state,n=roadAbout(s.x,s.z) ?? dryAt.at ?? dryFrom(world,s.x,s.z);
    if (!n) {hud?.note('No dry ground is near');return false;}
    return behindFade(()=>{
      aboard?.();
      v.dry();
      if (v.hero && !v.wrecked) v.repair();
      v.place(n.x,n.z,n.yaw,n.y+.5);
      tried.t=-9;
      if (mode==='drive') rig.setMode('drive',{yaw:n.yaw,time:.01});
      setFocus();rig.snap();
      hud?.note('Back on dry land');
    },Math.hypot(n.x-s.x,n.z-s.z)>45?{x:n.x,z:n.z}:null);
  }
  function rememberDry(dt) {
    if ((dryAt.t-=dt)>0) return;
    dryAt.t=1;
    const v=ride(),s=v.state;
    if (mode==='drive' && !v.boat && !v.wrecked && s.grounded>3 && s.upY>.9 && !world.waterAt(s.x,s.z)) dryAt.at={x:s.x,y:s.y-v.spec.cg,z:s.z,yaw:v.heading()};
  }
  // --- frame ------------------------------------------------------------------
  function handle(i,dt) {
    if (i.mute) {audio.toggleMute();hud?.note(audio.muted?'Sound off':'Sound on');}
    if (i.help) askPause('controls');
    if (i.map) {const open=hud?.toggleMap();if (open) input.releasePointer();}
    if (i.pause) {
      if (hud?.mapOpen) hud.setMap(false);
      else askPause();
    }
    hold=waypoint.press(i.mark,dt);
    if (hud?.mapOpen && !combat.targeting) {hud.steerMap(dt,i,input.raw.pad);return;}
    if (i.mode) requestMode(i.mode);
    if (i.cycle) requestMode(MODES[(MODES.indexOf(mode)+1)%3]);
    if (i.enter) {
      if (mode==='drive') requestMode('walk');
      else if (mode==='walk' && found) {if (found.moving) hud?.note('It has to stop first'); else board(found);}
    }
    if (i.view) {
      if (mode==='fly') hud?.toggleCapture();
      else rig.toggleView();
    }
    if (i.wheel) rig.zoomBy(Math.exp(i.wheel*.001));
    const locked=input.locked,aimSlow=mode==='walk' && combat.carbine.state.aiming?.55:1,k=mode==='drive'?.005:locked?.0021*aimSlow:.004;
    lookX=(i.lookX*k+i.stickX*2.7*dt*aimSlow)*lookRate;lookY=(i.lookY*k*.9+i.stickY*2.0*dt*aimSlow)*lookRate*lookSign;
    if (!(combat.targeting && i.gamepad)) rig.turn(lookX,lookY); else rig.turn(i.stickX*2.7*dt*lookRate,i.stickY*2*dt*lookRate*lookSign);
    if (mode==='drive') {
      const v=ride();
      if (i.attack) {if (v.hero && !v.wrecked) {destruct.warm();combat.fireRocket(v);} else hud?.note('Only your own car carries the launcher');}
      if (i.lights) v.toggleLights?.();
      recovery.update(v,dt);
      rememberDry(dt);
      if (i.right && !busy && v.drowned) towed(v);
      else if (i.right && !busy) {
        const reason=recovery.request(v);
        if (reason) hud?.note(reason);
        else {
          if (wedged(v)) return;
          v.right?.();
          if (v.hero && !v.wrecked) v.repair();
        }
      }
    } else if (mode==='walk') {
      if (!zombies && i.attack && !walker.state.swimming) {combat.carbine.toggle();destruct.warm();}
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
    const w=walker.state,bodies=actors.near(w.x,w.z,9,{without:'player'});
    const move=idle ?? {moveX:i.moveX,moveY:i.moveY,sprint:i.boost,jump:i.jump,jumpHeld:input.raw.keys.has('Space') || Boolean(input.raw.pad?.held?.[0]),crouch:i.crouch,aim:combat.carbine.state.drawn && i.aim};
    const sw=swim?.update(dt,w,move,rig.look.yaw,rig.look.pitch,bodies);
    if (sw?.entered>.6) {events.emit('splash',{x:w.x,y:sw.level,z:w.z,speed:1.2+sw.entered,size:.9});rig.shake(clamp(sw.entered/16,0,.5));}
    if (sw?.stroke) {
      const a=Math.atan2(w.vx,w.vz),side=Math.floor(sw.phase*2)%2?1:-1,hx=w.x+Math.sin(a)*.75+Math.cos(a)*.3*side,hz=w.z+Math.cos(a)*.75-Math.sin(a)*.3*side;
      audio.play('stroke',{gain:.55+sw.speed*.18});
      waterFx?.drops?.(hx,hz,sw.sprint?.2:.08,sw.level);waterFx?.ring(hx,hz,.7+sw.speed*.15,sw.level,{alpha:.16});
    }
    if (sw?.active && !sw.sub && !sw.hoist) {
      if (sw.sprint && sw.speed>1.2) events.emit('wake',{id:'swimmer',x:w.x,y:sw.level,z:w.z,speed:.7,size:.2,vx:w.vx,vz:w.vz});
      if ((ripple-=dt)<0) {ripple=sw.speed>.4?.5:1.1;waterFx?.ring(w.x,w.z,sw.speed>.4?1.2:.9,sw.level,{alpha:.13});}
      if (sw.sprint && Math.random()<dt*12) {const a=Math.atan2(w.vx,w.vz);waterFx?.drops?.(w.x-Math.sin(a)*.8,w.z-Math.cos(a)*.8,.16,sw.level);}
    }
    if (sw?.submerged || sw?.surfaced) {waterFx?.splash(w.x,w.z,sw.submerged?.5:.35,sw.level);waterFx?.ring(w.x,w.z,1.6,sw.level);audio.play('stroke',{gain:1,rate:sw.submerged?.7:1.1});}
    if (sw?.gasp) audio.play('gasp',{gain:.7});
    if (sw && sw.breath<.16 && sw.sub && !warned) {warned=true;hud?.note('Out of breath, coming up');}
    if (sw?.breath>.5) warned=false;
    if (sw?.active) w.diving=null;
    if (sw) {w.swimming=sw.active;w.swimPhase=sw.phase;w.wade=sw.mode==='wade'?clamp(sw.depth/1.28,0,1):0;w.factor=sw.active?0:sw.factor;w.waterY=sw.level;w.waterKind=sw.kind;w.swim=sw.active?sw:null;w.time+=sw.active?dt:0;}
    if (!sw?.active) walker.update(dt,move,rig.look.yaw,bodies);
    else {w.speed=sw.speed;combat.carbine.holster();}
    if (!swim && w.splash>.5) {events.emit('splash',{x:w.x,y:w.waterY,z:w.z,speed:w.splash,size:.9});w.splash=0;}
    if (w.wade>0 && Math.hypot(w.vx,w.vz)>.6) {stroke+=dt;if (stroke>.34) {stroke=0;waterFx?.ring(w.x,w.z,.7+w.wade*.5,w.waterY);audio.play('stroke',{gain:.35+w.wade*.3});}}
    if (w.landed>2) {audio.play('land',{gain:clamp(w.landed/9,.2,.9)});rig.shake(clamp((w.landed-5)/12,0,.5));}
    w.landed=0;
    if (!world.kidsMode && w.pushed>3) {rig.shake(.5);audio.play('body',{gain:.7});}
    w.pushed=0;
    if (w.steps!==lastSteps) {lastSteps=w.steps;audio.footstep(w);effects.footstep(w);}
    found=zombies || transit.busy?null:garage.near(w.x,w.y,w.z) ?? boats.near(w.x,w.y,w.z);
  }
  // Where the machine cannot keep ahead, the car and the drone go no faster than the world is made (world/leash.js).
  let reinedAt=0;
  function reined(i) {
    if (!world.pace) return i;
    const flying=mode==='fly',s=flying?drone.state:ride().state,speed=Math.hypot(s.vx,s.vz),yaw=flying?rig.look.yaw:ride().heading(),sin=Math.sin(yaw),cos=Math.cos(yaw);
    // Whoever flies goes where the stick points, whoever drives where the car does.
    let dx=sin,dz=cos;
    if (flying) {
      const mx=i.moveX || 0,my=i.moveY || 0,l=Math.hypot(mx,my);
      if (l<.05) return i;
      dx=(sin*my-cos*mx)/l;dz=(cos*my+sin*mx)/l;
    } else if (speed>2) {dx=s.vx/speed;dz=s.vz/speed;}
    const push=Math.min(1,Math.hypot(i.moveX || 0,i.moveY || 0)),most=world.pace(s.x,s.z,dx,dz,flying?push*(i.boost?BOOST:CRUISE):(i.throttle ?? 0)>.1?Math.max(speed,CRUISE*.6):speed);
    if (!(most<Infinity)) return i;
    const out=flying?heldFlight(i,most,CRUISE,BOOST):heldBack(i,s.forward,most);
    if (out!==i && speed>most-3 && time-reinedAt>20) {reinedAt=time;hud?.note('Still building the way ahead');}
    return out;
  }
  function update(dt,now=time+dt) {
    dt=clamp(dt,0,.1);
    if (busy) {
      busy.t+=dt;
      if (!busy.done && busy.t>.26) {busy.done=true;busy.action();}
      if (busy.t>.5 && !(busy.at && busy.t<8 && world.arriving?.(busy.at.x,busy.at.z))) {busy=null;fade.style.opacity='0';}
    }
    const i=input.poll(combat.targeting);
    if (paused) return;
    if (world.kidsMode) suppressCombat(i);
    time=now;
    world.solids.update(focus.x,focus.z);
    const mapped=hud?.mapOpen;
    if (!mapped && spawned) hud?.hints.used(i,mode,input.locked);
    handle(i,dt);
    if (paused) return; // A controller map pick may have opened a new world.
    const stopped=zombies?.update(dt,mapped?{}:i);
    const idle=mapped || busy || transit.busy || stopped?{moveX:0,moveY:0}:null,driving=mode==='drive',aboard=driving && !boats.active;
    if (!zombies) garage.update(dt,idle?{brake:mapped?0:1}:aboard?reined(i):i,aboard && !idle,focus);
    boats.update(dt,idle?{}:i,driving && !!boats.active);
    transit.update(dt);
    found=null;
    if (mode==='walk') onFoot(dt,i,idle);
    if (mode==='fly') {
      const d=drone.state,near=actors.near(d.x,d.z,14);
      drone.update(dt,idle ?? reined(i),rig.look.yaw,{hover:combat.targeting,vehicles:near});
      if (d.bump>1 && !(world.kidsMode && d.bumpKind==='person')) {
        audio.play(d.bumpKind==='wire'?'zap':'bump',{gain:clamp(d.bump/10,.2,1)});
        if (d.bump>6) {effects.sparks(d.bx,d.by,d.bz,0,0,.6,d.bumpKind==='wire'?16:8);rig.shake(clamp(d.bump/40,.05,.35));}
      }
      if (d.brush>.12) {if (Math.random()<dt*16*d.brush) {effects.leaves(d.x,d.y,d.z,.35,[.13,.23,.06],.4);audio.play('rustle',{gain:d.brush});}}
      if (d.wet>0) {events.emit('splash',{x:d.x,y:d.y-.3,z:d.z,speed:clamp(d.wet,1,7),size:.6});d.wet=0;}
      d.bump=0;
    }
    // Left behind it lands by itself, where the world under it is there.
    if (droneOut && mode!=='fly' && Math.hypot(drone.state.x-focus.x,drone.state.z-focus.z)<220) drone.leave(dt,actors.near(drone.state.x,drone.state.z,4));
    drone.setVisible(droneOut && !(mode==='fly' && hud?.capturing));
    drone.render(dt,mode==='fly');
    setFocus();
    const v=ride(),s=v.state;
    rig.update(dt,{vehicle:v,walker,drone,input:i,shake:driving?v.shake ?? 0:0});
    if (driving && rig.driveView==='cockpit' && v.model!==glovedModel) {
      glovedModel=v.model;
      glovedModel?.setHands?.(showHands);
    }
    v.model?.setInside?.(rig.inCar && rig.driveView==='cockpit' && !rig.blending);
    const c=combat.carbine.state,aimed=mode==='walk' && c.drawn && (c.aiming || c.hot>0),eyes=rig.eyes;
    if (!world.kidsMode) {
      // Reachable targets this frame.
      reach.length=0;
      for (const t of traffic.reachable(focus.x,focus.z,310)) reach.push(t);
      for (const b of garage.bodies(aboard?garage.active:null)) reach.push(b);
      for (const b of boats.list) if (b!==(driving?boats.active:null) && !b.wrecked && Math.hypot(b.state.x-focus.x,b.state.z-focus.z)<310) reach.push(b.body);
      if (mode==='walk') combat.updateCarbine(dt,idle?{}:i,walker.state,out=>eyes?firstPerson.muzzle(out):character.muzzle(out),{view:eyes?'first':'third'});
      else c.kickImpulse=0;
      combat.update(dt,time);
      for (let k=chain.length-1;k>=0;k--) if ((chain[k].t-=dt)<=0) {const q=chain.splice(k,1)[0];combat.blast(q.x,q.y,q.z,q.spec,'fuel');}
      ramAhead();
      destruct.update(dt);
      carDust.update(dt);
    }
    // Bodies on screen.
    const helm=person==='car' && boats.active && !boats.active.wrecked?boats.active:null;
    // At the wheel of a car with a cabin to see into (movement): the player sits in it.
    const cabin=person==='car' && !helm && !garage.active?.wrecked && typeof garage.active?.model?.hideStandIn==='function'?garage.active:null;
    character.setVisible(person==='foot' || Boolean(helm) || Boolean(cabin));
    if (cabin) {character.drive(cabin.model,{steer:-(cabin.state.steer ?? 0),time});character.setGhost(rig.inCar && !rig.blending);}
    gear.update(helm,helm?.stroke ?? 0);
    if (helm) {
      character.sit(helm.seat,helm.state,{phase:helm.stroke,steer:-helm.steer,lean:clamp(helm.state.speed*.012,0,.2),time});
      character.setGhost(rig.inCar && !rig.blending);
    }
    if (person==='foot') {
      character.update(dt,walker.state,{facing:rig.look.yaw,pitch:rig.look.pitch,weapon:world.kidsMode?null:c,strafe:aimed || eyes});
      character.setGhost(eyes);
    }
    if (!world.kidsMode && mode==='walk' && eyes && !walker.state.swimming && !walker.state.downed) firstPerson.update(dt,camera,c,Object.assign(walker.state,{strafe:i.moveX}),lookX,lookY,combat.blocked); else firstPerson.hide();
    const shown=traffic.near(focus.x,focus.z,30).slice(),mine=garage.bodies();
    shown.push(...mine);
    const onRoad=people.onRoad();
    trains.update(dt,focus);
    traffic.update(dt,time,{own:mine.filter(b=>Math.hypot(b.x-focus.x,b.z-focus.z)<300),driving,walker:person==='foot' && !walker.state.swimming?walker.body():null,people:onRoad,hazards:burning()});
    if (!zombies) people.update(dt,{vehicles:shown,walker:mode==='walk'?walker.body():null,playerDriving:driving,hazards:hazards,aim:mode==='walk' && c.drawn && c.aiming?{x:focus.x,z:focus.z,dx:Math.sin(rig.look.yaw),dz:Math.cos(rig.look.yaw)}:null});
    fleet.update(camera,dt,time);
    beams.update(lampList(),camera,world);
    effects.update(dt,camera);
    if (haze?.pass) haze.update(haze.pass,camera,effects.glow.hot,effects.glow.blasts);
    waterFx?.update(dt,camera);
    underwater.update(dt);
    beneath.update(dt,underwater.on);
    prompt=found?`{enter}${found.moving?'Wait for it to stop':found.vehicle?.drowned?'Take the car back to the road':found.boat?found.boat.life?'Take the boat':`Board the ${BOAT_NAMES[found.name] ?? 'boat'}`:found.name?`Drive ${CAR_NAMES[found.name] ?? found.name}`:'Drive'}`:'';
    if (driving && !boats.active && garage.active.fire.lit>.25 && !garage.active.wrecked) prompt='{enter}Fire, get out';
    else if (driving && !boats.active && garage.active.drowned && !garage.active.wrecked && !busy) prompt='{right}Back to the road';
    // The first swim says how to dive; under water, how to come up.
    const sw=mode==='walk' && walker.state.swimming?walker.state.swim:null;
    if (sw) swum+=dt;
    if (sw && !prompt && !sw.hoist) {if (sw.sub && sw.breath<.4) prompt='{jump}Come up for air';else if (!sw.sub && swum<9) prompt='{crouch}Dive';}
    waypoint.update(focus,mode);
    frameState=state();
    hud?.update(dt,frameState);
    audio.update(dt,soundState(i));heard.update(dt);
  }
  // What a moving nose meets that has no body to stop it: plants, netting, slight pieces.
  let ramAt=0;
  function ramAhead() {
    if (++ramAt&1) return;
    const push=(x,y,z,vx,vz,mass,half,wide)=>{const s=Math.hypot(vx,vz);if (s>2.5) destruct.ram(x+vx/s*half,y+.45,z+vz/s*half,vx/s,vz/s,s,mass,wide);};
    if (mode==='drive' && !boats.active) {const v=garage.active,s=v.state;push(s.x,s.y-v.spec.cg,s.z,s.vx,s.vz,v.spec.mass,v.spec.length*.5,v.spec.width*.5);}
    for (const t of traffic.cars) if (t.mode==='loose' && Math.hypot(t.x-focus.x,t.z-focus.z)<120) push(t.x,t.y,t.z,t.vx,t.vz,t.mass,t.length*.5,t.width*.5);
    if (mode==='walk' && !walker.state.swimming) {const w=walker.state,s=Math.hypot(w.vx,w.vz);if (s>1.2) destruct.ram(w.x+w.vx/s*.3,w.y-.25,w.z+w.vz/s*.3,w.vx/s,w.vz/s,s,80,.35);if (s>.3) destruct.nudge?.(w.x,w.y,w.z,w.vx,w.vz,80,.3);} // feet kick what lies loose
    if (destruct.bodies?.list.length) { // people and traffic push what lies in their way
      for (const p of people.people) if (p.speed>.3 && !p.down && (p.x-focus.x)**2+(p.z-focus.z)**2<4900) destruct.nudge(p.x,p.y,p.z,Math.sin(p.yaw)*p.speed,Math.cos(p.yaw)*p.speed,72,.3);
      for (const t of traffic.cars) if (t.mode!=='loose' && t.v>1 && (t.x-focus.x)**2+(t.z-focus.z)**2<14400) destruct.nudge(t.x+Math.sin(t.yaw)*t.length*.4,t.y,t.z+Math.cos(t.yaw)*t.length*.4,Math.sin(t.yaw)*t.v,Math.cos(t.yaw)*t.v,t.mass ?? 1500,t.width*.5,1.2);
    }
  }
  destruct.alight=()=>{
    const out=[];
    for (const t of traffic.cars) {const f=t.fire;if (f && (f.lit>.4 || f.after>0 && f.after<26)) out.push({id:t,x:t.x,y:t.y+.4,z:t.z,size:t.length*.55,k:f.after?Math.max(0,1-f.after/30):f.lit});}
    for (const v of garage.live) {const f=v.fire;if (f && (f.lit>.4 || f.after>0 && f.after<26)) out.push({id:v,x:v.state.x,y:v.state.y,z:v.state.z,size:2.4,k:f.after?Math.max(0,1-f.after/30):f.lit});}
    return out;
  };
  destruct.vehicles=(x,z,r)=>{
    const out=[];
    for (const t of traffic.reachable(x,z,r)) if (t.mode!=='wreck' && t.fire && !t.fire.lit && !t.fire.after) out.push({x:t.x,y:t.y,z:t.z,ignite:()=>{traffic.free(t);burner.ignite(t.fire,14);}});
    for (const v of garage.live) if (!v.wrecked && v.fire && !v.fire.lit && Math.hypot(v.state.x-x,v.state.z-z)<r) out.push({x:v.state.x,y:v.state.y,z:v.state.z,ignite:()=>burner.ignite(v.fire,16)});
    return out;
  };
  const hazards=[];
  /** Fires big enough to keep away from. */
  function burning() {
    hazards.length=0;
    for (const f of destruct.fires ?? []) if ((f.k ?? 1)>.2 && Math.hypot(f.x-focus.x,f.z-focus.z)<160) hazards.push({x:f.x,y:f.y,z:f.z,r:Math.min(5,1+(f.length ?? 2)*.5),vx:0,vz:0});
    return hazards;
  }
  const lamps=[];
  function lampList() { // who shows lights tonight
    lamps.length=0;
    if (zombies) lamps.push(...zombies.lamps);
    for (const v of garage.live) {const h=(v.lights || v===garage.active && mode==='drive') && !v.wrecked;if (h) lamps.push({x:v.state.x,y:v.state.y-v.spec.cg,z:v.state.z,yaw:v.heading(),model:v.model,front:v.spec.length/2+v.spec.zc,rear:-v.spec.length/2+v.spec.zc,width:v.spec.width,head:1,brake:v.state.brake>.08?1:0,lamp:Math.min(1,v.spec.height*.46)});}
    if (env.uNight.value>.25) for (const t of traffic.cars) if (t.fleet?.lights.head>0) lamps.push({x:t.x,y:t.y,z:t.z,yaw:t.yaw,front:t.spec.front,rear:t.spec.end,width:t.width,head:t.fleet.lights.head,brake:t.fleet.lights.brake,lamp:(t.spec.light[0]+t.spec.light[1])/2,spec:t.spec,towing:t.trailer?.mode==='towed'});
    return lamps;
  }
  function soundState(i) {
    const v=ride(),s=v.state,w=walker.state,d=drone.state,g=world.groundAt(focus.x,focus.z,focus.y);
    camera.getWorldDirection(dirV);
    return {mode,time,listener:{x:camera.position.x,y:camera.position.y,z:camera.position.z,fx:dirV.x,fz:dirV.z},speed:mode==='drive'?s.speed:mode==='walk'?w.speed:Math.hypot(d.vx,d.vy,d.vz),rpm:s.rpm,gear:s.gear,throttle:s.throttle,boosting:s.boosting,voice:v.spec.voice,dead:v.wrecked,
      slide:v.slideAmount(),grounded:s.grounded>0,paved:isPaved(v.surface),surface:v.surface,inCar:rig.inCar && rig.driveView==='cockpit',horn:i.horn,vy:mode==='walk'?w.vy:0,
      effort:mode==='fly'?clamp(Math.hypot(d.ax,d.az)/18+Math.abs(d.vy)/14,0,1):0,rotor:d.motor,altitude:g?focus.y-g.y:0,carDistance:Math.hypot(s.x-focus.x,s.z-focus.z),droneDistance:Math.hypot(d.x-focus.x,d.y-focus.y,d.z-focus.z),droneOn:droneOut,
      trains,traffic:traffic.cars,wheels:s.wheels,
      rain:env.weather?.localRain ?? env.uRain?.value ?? 0,wet:env.uWet?.value ?? 0,shelter:env.weather?.shelter ?? 0,
      town:clamp(traffic.cars.length/40,0,1),green:zombies?0:clamp(1-(surfaceOf(g?.surface).grip-.6)*1.6,.3,1)};
  }
  function state() {
    const v=ride(),s=v.state,w=walker.state,d=drone.state,g=world.groundAt(focus.x,focus.z,focus.y);
    marks.car=mode==='drive'?null:{x:s.x,z:s.z};marks.person=person==='foot' && mode!=='walk'?{x:w.x,z:w.z}:null;marks.drone=droneOut && mode!=='fly'?{x:d.x,z:d.z}:null;
    const cs=combat.state();
    if (zombies) marks.car=null;
    marks.squad=zombies?.map ?? null;
    marks.target=cs.target;
    return {mode,paused,time,focus,locked:input.locked,yaw:activeYaw(),speed:mode==='drive'?s.speed:mode==='walk'?Math.hypot(w.vx,w.vz):Math.hypot(d.vx,d.vz),altitude:g?Math.max(0,focus.y-g.y):0,
      surface:mode==='drive'?v.surface:w.surface,firstPerson:rig.eyes,view:mode==='drive'?rig.driveView:rig.walkView,prompt,sprinting:w.sprinting,
      car:{x:s.x,y:s.y,z:s.z,yaw:v.heading(),forward:s.forward,rpm:s.rpm,gear:s.gear,throttle:s.throttle,brake:s.brake,nitro:s.nitro,boosting:s.boosting,health:v.health,fire:v.fire?.lit ?? 0,wrecked:v.wrecked,own:v.hero,dashboard:!!(v.hero && v.model?.ready),type:v.type ?? 'own',grounded:s.grounded,airTime:s.airTime,upY:s.upY,slide:v.slideAmount(),recovered:s.recovered ?? 0},
      walker:{x:w.x,y:w.y,z:w.z,vx:w.vx,vy:w.vy,vz:w.vz,grounded:w.grounded,phase:w.phase,surface:w.surface,swimming:w.swimming,under:w.swim?.under ?? 0,breath:swim?.state.breath ?? 1},drone:{x:d.x,y:d.y,z:d.z,vx:d.vx,vy:d.vy,vz:d.vz,recovered:d.recovered},
      combat:cs,marks,traffic:traffic.cars.length,people:people.people.length,particles:effects.particles.live,ruins:destruct.state(),waypoint:waypoint.mark,hold};
  }
  return {
    update,spawn,travel,state,focus,fleet,events,character,assets,waterFx,trains,traffic,people,audio,walker,drone,rig,combat,effects,hud,haze,garage,boats,destruct,world,burner,waypoint,actors,swim,underwater,
    get controls() {return world.kidsMode?kidsControls:controls;},
    /** The player's own settings (settings.js), as percentages. */
    prefer({volume=80,engine=100,around=100,look=100,invert='off',shake=100}) {
      audio.setLevel(volume/100);audio.setShares({engine:engine/100,around:around/100});
      lookRate=look/100;lookSign=invert==='on'?-1:1;rig.shaking=shake/100;
    },
    setKidsMode(enabled) {
      world.kidsMode=enabled;
      if (!enabled) return;
      combat.reset();
      firstPerson.hide();
      reach.length=chain.length=0;
      busy=found=null;
      fade.style.opacity='0';
    },
    /** The craft and bathers of the lake share the registry (main.js). */
    linkLife(life) {life.link(actors);boats.life=life;},
    showHands(enabled) {showHands=enabled;glovedModel=null;},
    get vehicle() {return ride();},
    get zombies() {return zombies;},
    prepareZombies,endZombies,
    get mode() {return mode;},
    get person() {return person;},
    get near() {return found;},
    setMode:requestMode,board,
    /** What shows over the world whether or not time passes. */
    overlay(dt,now) {
      if (mode==='fly' && hud?.capturing) beacon.group.visible=false;
      else beacon.update(dt,camera,spawned?waypoint.mark:null,focus,now);
    },
    /** After a menu closes by a gesture: the mouse steers again. */
    grab() {if (!paused) input.relock();},
    setPaused(v) {paused=!!v;zombies?.pause(paused);waypoint.cancel();input.setEnabled(!paused);audio.setPaused(paused);events.emit('paused',{paused});},
    get paused() {return paused;},
    get spawned() {return spawned;},
    /** Called with {x,y,z,hit} for every shot. Returns an unsubscribe function. */
    onShot:f=>events.on('shot',f),
    ready:Promise.all([garage.hero.model.loading,character.loading]),
    dispose() {
      endZombies();
      offTile?.();input.dispose();hud?.dispose();fade.remove();audio.dispose();combat.dispose();firstPerson.dispose();people.dispose();trains.dispose();traffic.dispose();beams.dispose();fleet.dispose();boats.dispose();
      destruct.dispose();world.solids.dispose();beacon.dispose();drone.dispose();character.dispose();garage.dispose();waterFx?.dispose();underwater.dispose();beneath.dispose();gear.dispose();effects.dispose();assets.dispose();
    },
  };
}
