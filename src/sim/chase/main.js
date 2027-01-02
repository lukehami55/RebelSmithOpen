// simulator.html?mode=chase — the player rides in the bed. The driver handles the route.
import '../sim.css';
import {loadSettings,TIERS} from '../../settings.js';
import {tierOf} from '../../game/settings.js';
import {computeWorldOrigin,toGeo} from '../../data/geography.js';
import {createMapSource} from '../../game/nav/map-source.js';
import {createArrival} from '../../ui/arrival.js';
import {startFailed} from '../../ui/startup.js';
import {reduced} from '../../ui/dom.js';
import {createSetup} from '../setup.js';
import {createLink} from '../link.js';
import {distanceText} from '../rules.js';
import {createHud} from './hud.js';
import {createSound} from './sound.js';
import {planRoute} from './route.js';
import {chaseCorridor} from './corridor.js';
import {discOverlap} from '../../game/physics/shapes.js';
import {createPursuit} from './pursuit.js';
import {createHighlight,createPlayback,trackHighlight} from './highlight.js';
import {chooseScene,placeOf} from './scene.js';
import {createOpening,planLook} from './opening.js';
import {createEnding} from './ending.js';
import {rayOf,readThrow} from './throws.js';
import {townAmong,townIn} from './where.js';
import {placesAbout} from '../../ui/place-local.js';
import {stateName} from '../../ui/places.js';

document.title='Getaway | RebelSmith Simulator';
const params=new URLSearchParams(location.search),settings=loadSettings(params);
const canvas=document.getElementById('scene'),sound=createSound({enabled:settings.sound!=='off'});
const link=createLink(receive),arriving=createArrival({onCancel:toSetup});
document.body.append(arriving.root);
const setup=createSetup({ball:{name:'Getaway'},title:'Getaway',heading:'Select a route',plan,onPlay:open});
const hud=createHud({hosted:link.hosted,onPause:pause,onResume:resume,onRetry:retry,onSetup:toSetup,onReplay:replay,onExitReplay:endReplay});
/** Too little to see: the truck is drawn with its cabin and the driver's window down. */
const AJAR=.006;
let state='setup',unveiled=0,building,stage,arena,source,visuals,impacts,game,pins,route;
let visit=0,last=0,start=null,placedAt=0,pose=null,glide=0,elapsed=0,thrown=false,waiting=0;
let highlight,playback,transitionAt=0,slow=0,slowDuration=.65,slowCooldown=0;
let ending=null,calm=1,corridor;
let even=0,cast,rehearse,scene=null,van=null,opening=null,ready=null,late=[],arms=[];

async function plan({start,target,signal}) {
  // Fetch the renderer and effects while the street worker finds the route.
  // Creating the GPU scene still waits for the player to confirm the pins.
  loadScene().catch(()=>{});
  nameOf(start);
  const route=await planRoute({start,target,signal,net:stage?.world.net});
  const origin=computeWorldOrigin(start.lat,start.lon),path=[],n=Math.ceil(route.run/6);
  for (let i=0;i<=n;i++) {
    const {x,z}=route.at(route.lead+route.run*i/n);
    const [lat,lon]=toGeo(x,z,origin);
    path.push([lon,lat]);
  }
  const seconds=Math.round(route.run/20+2);
  const duration=seconds<60?seconds+' sec':Math.floor(seconds/60)+' min'+(seconds%60?' '+seconds%60+' sec':'');
  const pressure=seconds<25?'Sprint':seconds<70?'Pursuit':'Endurance';
  return {route,path,summary:`${distanceText(route.run)} by road · About ${duration} · ${pressure}`};
}

/** The town a start lies in, "Telluride, Colorado", or '' if nobody knows. Asked for with the route, so that it is there when the loading starts. */
let town={at:'',name:Promise.resolve('')};
function nameOf({lat,lon,name}) {
  const at=`${lat},${lon}`,known=townIn(name),say=t=>t?`${t.town}, ${stateName(t.state)}`:'';
  if (known) return Promise.resolve(say(known));
  if (town.at!==at) town={at,name:placesAbout({lat,lon}).then(list=>say(townAmong(list)),()=>'')};
  return town.name;
}

function loadScene() {
  return Promise.all([
    import('../stage.js'),import('../arena.js'),import('./visuals.js'),import('./impacts.js'),import('./people.js'),import('./rehearse.js'),import('../../game/assets.js')]);
}
async function build() {
  const [{createStage},{createArena},{createVisuals},{createImpacts},{createCast},own,{createAssets}]=await loadScene();
  const made=await createStage({canvas,settings,tier:TIERS[settings.quality],base:import.meta.env.BASE_URL,
    initialRadius:350,rest:()=>game?.truck.speed>10});
  rehearse=own.rehearse;
  // The grass rests at speed; when the truck is slowed down it is read over a few pictures, not in one long one.
  made.grass.cap=4;
  arena=createArena(made.world);
  source=createMapSource(made.world);
  visuals=createVisuals({stage:made,arena});
  impacts=createImpacts({stage:made,arena,detail:tierOf(settings.quality).detail,visuals,sound,hud,onExplosion});
  // No house number, no name and no emblem of a real shop: nobody's own door is robbed.
  for (const [name,m] of Object.entries(made.world.materials)) if (/^bldg(Sign|Emblem)/.test(name) && m?.isMaterial) m.visible=false;
  sound.load();
  cast=createCast({scene:made.scene,emit:(name,e)=>sound.event(name,e),assets:createAssets(made.renderer,{base:`${import.meta.env.BASE_URL}assets/game/`}),view:arena.view});
  stage=made;
}

// The camera of the room is asked for as soon as a route is chosen: it needs a moment, and the first throw must find it awake.
const WATCHED=['building','loading','opening','arrival','playing','restarting'],HEARD=['opening','arrival','playing','aftermath'];
function syncTracker() {
  if (WATCHED.includes(state) && !document.hidden) link.connect();else link.pause();
  sound.setPaused(!HEARD.includes(state) || document.hidden || Boolean(waiting));
}
function become(next) {state=next;syncTracker();}

function onExplosion(e) {
  if (!['playing','arrival','aftermath'].includes(state)) return;
  game.blast(e);
  if (state==='arrival' || e.car?.kind!=='police') return;
  highlight.mark('explosion',e);
  slowWreck();
}
function slowWreck(car) {
  // Give a big wreck a beat, but never delay the player's next defence.
  if (!reduced() && !game.finale && slowCooldown<=0 && (!game.focus || game.truck.s-game.focus.s>25)) {
    slowDuration=car?.halfTurns>=4?1.15:.65;
    slow=slowDuration;slowCooldown=7;
  }
}
/** What is robbed, and where the truck waits. */
function setScene() {
  const near=route.at(route.lead ?? 0);
  arms=[];
  for (const tile of stage.world.tiles.values()) for (const {kind,count,data} of tile.instances ?? []) if (kind==='signal.mast' && data) for (let i=0;i<count;i++) {
    // Along the arm over the road, with its lights (gen/props/index.js).
    const [x,y,z,yaw,,,,reach]=data.subarray(i*12,i*12+12);
    if (Math.hypot(x-near.x,z-near.z)<170) for (let r=0;r<=reach+1;r+=1.5) arms.push([x-Math.cos(yaw)*r,y+5.8,z+Math.sin(yaw)*r]);
  }
  const place=placeOf({world:stage.world,arena,route,fleet:stage.fleet,overlap:discOverlap});
  // How well the look can show it from where the truck would stand.
  const judge=plan=>{
    const p=route.at(plan.s),x=p.x-p.dz*plan.side,z=p.z+p.dx*plan.side;
    return planLook({plan,truck:{x,y:ground(x,z,p.y),z,yaw:Math.atan2(p.dx,p.dz)},ground,see:between,open:roomy,sightOnly:true}).sight ?? 12;
  };
  scene=Object.assign(chooseScene({route,place,judge}),{free:place.free});
  if (!scene.van) return;
  const {x,z,yaw}=scene.van,y=ground(x,z),paint=[.62,.64,.66];
  van=stage.fleet.add({type:'van',paint,basePaint:paint,x,y,z,yaw});
}
/** Every vehicle that stands about a place, the van among them. */
function near(x,z,r,visit) {
  stage.fleet.parkedNear(x,z,r,visit);
  if (van && Math.hypot(van.x-x,van.z-z)<r) visit(van);
}
/** The van at the roadside is as solid as anything that is parked. */
function obstacle(x,y,z,radius) {
  const hit=impacts.obstacle(x,y,z,radius);
  if (hit || !van) return hit;
  const dx=x-van.x,dz=z-van.z,s=Math.sin(van.yaw),c=Math.cos(van.yaw),along=dx*s+dz*c,out=dx*c-dz*s;
  const a=van.spec.length/2+radius-Math.abs(along),b=van.spec.width/2+radius-Math.abs(out);
  if (a<=0 || b<=0) return null;
  const [k,m]=a<b?[Math.sign(along) || 1,0]:[0,Math.sign(out) || 1];
  return {collider:{kind:'car'},depth:Math.min(a,b),nx:k*s+m*c,nz:k*c-m*s,px:x,pz:z};
}
const seen=(x,z)=>{const y=ground(x,z)+1.1,eye=stage.camera.position;return !between(eye,{x,y,z});};
function beginRun(first=false) {
  slow=slowCooldown=elapsed=waiting=0;thrown=false;ending=null;calm=1;late=[];
  const home=route.at(scene.s);
  stage.world.setAnchors([home]);
  highlight=createHighlight(spot=>stage.world.setAnchors([home,spot]));
  game=createPursuit({route,lead:scene.s,opening:first,kerb:scene.side,ground,obstacle,seen,parked:impacts.parkedContact,near,emit(type,e) {
    highlight.mark(type,e);
    if (type==='roll') slowWreck(e.car);
    impacts.emit(type,e);
  }});
  opening=null;
  if (!first) return;
  const look=planLook({plan:scene,truck:game.truck,ground,see:between,open:roomy});
  opening=createOpening({plan:scene,look,cast,game,camera:stage.camera,ground,emit:(name,e)=>sound.event(name,e),still:reduced()});
}

// Keep the start and the selected incident resident. A retry replaces every
// actor and clears temporary effects without rebuilding the entire location.
function moveTo(at,next) {
  transitionAt=performance.now();
  hud.hide();hud.cover();
  become(next);
  visuals.reset();impacts.clearTransient();cast.clear(stage.camera);
  stage.world.summon(at.x,at.z);
}
function retry() {
  if (state!=='paused' && state!=='finished') return;
  arriving.cut();
  moveTo(route.at(scene.s),'restarting');
}
function replay() {
  if (state!=='finished' || !highlight?.clip) return;
  moveTo(highlight.clip.spot,'seeking');
}
function endReplay() {
  if (state!=='replay' && state!=='seeking') return;
  playback=null;
  become('finished');hud.hide();hud.endReplay();
}
function transition(now,dt) {
  const again=state==='restarting',at=again?route.at(scene.s):highlight.clip.spot;
  stage.update(at,dt,true,{x:0,z:0});
  arena.prepare(at.x,at.z,5);
  const ready=stage.world.tileAt(at.x,at.z)?.shown && (!again || corridor.progress(stage.world,now).ready);
  if (!ready || (stage.world.arriving(at.x,at.z) && now-transitionAt<350)) {
    if (now-transitionAt>3500) {
      if (again) open(pins,route);else endReplay();
    }
    return;
  }
  if (again) {
    beginRun();pose=null;glide=1;
    become('playing');
  } else {
    playback=createPlayback(highlight.clip,arena);hud.replay();
    become('replay');sound.replay();
  }
  hud.reveal();
}
function playHighlight(dt) {
  const shot=playback.step(dt,e=>{impacts.replayExplosion(e);sound.replayBlast();},impacts.landing);
  trackHighlight(stage.camera,arena.view,shot);
  visuals.update(shot.dt,shot,null,1,false);
  impacts.updateReplay(shot.dt,shot);
  cast.update(shot.dt,shot,stage.camera);
  stage.update(shot.focus,dt,false,{x:0,z:0});
  stage.draw(shot.dt);
  hud.scrub(shot.progress);
  if (shot.done) endReplay();
}

function finish() {
  become('finished');
  hud.finish(game,game.run,Boolean(highlight.clip));
  sound.finish(game.result);
}
// The same picture goes on behind the title and comes to rest there: no cut, no still.
function aftermath(dt) {
  const over=state==='finished',{truck}=game;
  if (over) calm=Math.max(0,calm-dt/2.4);
  dt*=calm*calm*(3-2*calm);
  if (over && calm===0) ending=null;
  game.aftermath(dt);
  ending?.step(dt);
  // The window is down and he sits at the wheel: the truck is seen from outside now.
  cast.seat(truck);visuals.door(truck,AJAR);
  visuals.update(dt,game,null,1,false);
  cast.update(dt,game,stage.camera);
  impacts.update(dt,game);
  arena.prepare(truck.x,truck.z);
  stage.update(truck,Math.max(dt,.001),false,{x:truck.vx,z:truck.vz});
  stage.draw(dt);
  if (over) return;
  highlight.record(dt,game);
  sound.update(dt,game,stage.camera);
  if (ending.over) finish();
}

async function open(chosen,path) {
  const id=++visit;
  pins=chosen;route=path;
  become('building');
  game=start=pose=opening=ending=ready=scene=null;glide=elapsed=waiting=0;thrown=false;
  const {lat,lon}=chosen.start,name=nameOf(chosen.start);
  const place={lat,lon,name:await Promise.race([name,new Promise(done=>setTimeout(done,250,''))]) || 'The start'};
  if (id!==visit) return;
  hud.hide();setup.show(false);
  name.then(late=>{if (late && id===visit && arriving.on) arriving.rename(late);});
  arriving.begin(place,{fov:stage?.camera.fov ?? settings.fov});
  try {
    await (building ??= build());
    if (id!==visit) return;
    clearScene();visuals.reset();impacts.reset();
    stage.open(place);
    corridor=chaseCorridor(route);
    stage.world.reserved=corridor.cells;
    source.open(stage.origin);
    become('loading');
  } catch (error) {
    building=null;
    if (id===visit) {toSetup();startFailed(error);}
  }
}
function clearScene() {
  ready?.end();ready=null;
  if (van) stage.fleet.remove(van);
  van=null;cast.clear(stage.camera);
}
function toSetup(message) {
  visit++;become('setup');
  if (stage) {stage.world.reserved=null;clearScene();}
  corridor=null;
  highlight=playback=null;
  arriving.cut();hud.hide();setup.show(true);
  if (message) setup.say(message,true);
}
function pause() {
  if (state!=='playing') return;
  become('paused');hud.menu(game,game.run);
}
function resume() {
  if (state!=='paused' || document.hidden) return;
  become('playing');hud.hide();
}
// Every throw is a strip: two at once, in slow motion, while the road is waited for. During the opening it means that the player wants to play.
function launch(shot={}) {
  if (document.hidden) return;
  if (state==='opening') opening.skip();
  else if (state!=='playing' && state!=='arrival') return;
  else if (waiting) late.push(shot);
  // Until the look has come down into the bed it does not say where the player aims.
  else if (game.throwStrip({...shot,ray:state==='playing' && Number.isFinite(shot.x)?rayOf(stage.camera,shot):null})) thrown=true;
}
function receive(data) {
  const shot=readThrow(data);
  if (shot) launch(shot);
}

for (const type of ['pointerdown','keydown']) addEventListener(type,sound.unlock,{capture:true});
addEventListener('keydown',event=>{
  if (/^(INPUT|TEXTAREA)$/.test(event.target.tagName)) return;
  if (event.code==='Space' && ['opening','arrival','playing'].includes(state)) {
    event.preventDefault();
    if (!event.repeat) launch();
  } else if (event.code==='Escape' && !event.repeat) {
    if (state==='paused') resume();
    else if (state==='replay' || state==='seeking') endReplay();
    else if (state==='opening') opening.skip();
    else if (state==='building' || state==='loading' || state==='restarting') toSetup();
    else pause();
  }
});
document.addEventListener('visibilitychange',()=>{if (document.hidden) pause();syncTracker();});
addEventListener('pagehide',()=>{pause();link.pause();});
canvas.addEventListener('webglcontextlost',()=>toSetup('The graphics card was reset. Reload to play again.'));

function ground(x,z,y) {
  const g=arena.view.groundAt(x,z,y===undefined?undefined:y+1);
  return Number.isFinite(g?.y)?g.y:y ?? 0;
}

/** Is anything between two points: a wall, the ground, a crown? */
function between(a,b) {
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz) || 1;
  if (arena.view.raycast(a.x,a.y,a.z,dx/d,dy/d,dz/d,d-.2,{ground:true})) return true;
  for (let t=1;t<d-1;t+=2.2) if (arena.env.leaves(a.x+dx*t/d,a.y+dy*t/d,a.z+dz*t/d)) return true;
  return false;
}
/** Room for an eye: under the open sky, out of the leaves. */
function roomy({x,y,z}) {
  const top=arena.topAt(x,z);
  // (The lights over a junction are no solid, but nobody wants them in the face.)
  return Boolean(top) && top.y<y-.7 && !arena.env.leaves(x,y,z) && !arms.some(a=>Math.abs(a[0]-x)<3 && Math.abs(a[2]-z)<3 && Math.abs(a[1]-y)<2.6);
}

function loading(now,dt) {
  const home=route.at(route.lead);
  stage.update({x:0,z:0},dt,true);
  arena.prepare(home.x,home.z,5);
  const road=corridor.progress(stage.world,now);
  sound.prepare();
  let fraction=1,note='';
  if (!game) {
    const p=stage.loading(now,home,true);
    if (p.dead) {toSetup(p.note);return;}
    if (road.dead) {toSetup('Part of the route could not load. Try again or choose another route.');return;}
    fraction=Math.min(.9,.4*p.fraction+.5*road.done/road.total);
    note=road.ready?p.note:`Preparing route · ${road.done} of ${road.total} sections`;
    if (p.ready && road.ready && !stage.world.fresh && !arena.view.solids.pending && cast.ready() && sound.ready) {
      setScene();beginRun(true);
      // Before anything moves, all that the chase can show is drawn once behind the loading screen.
      ready=Object.assign(rehearse({stage,visuals,impacts,cast,ground}),{frames:0,at:now});
    }
  }
  if (ready) {
    // A frame of it costs more than one of play.
    ready.step(dt);
    if (stage.settle(now)) {
      stage.draw(dt);
      if (++ready.frames>=6) {
        ready.end();ready=null;
        ({first:start}=opening);placedAt=now;even=unveiled=0;
      }
    } else fraction=.94;
  }
  if (start) {
    // The first view stands as it will be seen; it opens once the picture runs evenly.
    visuals.update(dt,game,null,1,false);
    cast.update(dt,game,stage.camera);
    stage.draw(dt);
    even=dt<.034?even+1:0;
  }
  arriving.progress({fraction:start?1:Math.min(.97,fraction),note});
  arriving.draw(now,dt,{world:stage.world,horizon:stage.horizon,source,start,settling:Boolean(start)});
  if (!start) return;
  // Down at the first view, the model gives way to the world itself, still behind the words. It stands there until it runs evenly.
  if (!unveiled) {
    if (!arriving.ready && now-placedAt<7000) return;
    arriving.unveil();unveiled=now;even=0;
    return;
  }
  if ((even<20 || now-unveiled<500) && now-placedAt<10000) return;
  arriving.leave();become('opening');
}

// Defensive guard if a loaded tile ever goes missing during play.
function roadReady() {
  for (const distance of [0,4,10]) {
    const p=route.at(game.truck.s+distance);
    if (!stage.world.tileAt(p.x,p.z)) return false;
  }
  return true;
}
function frame(now) {
  requestAnimationFrame(frame);
  let dt=Math.min(.1,Math.max(.001,(now-last)/1000));
  last=now;
  if (!stage || document.hidden || !['loading','opening','arrival','playing','seeking','restarting','replay','aftermath'].includes(state) && !(state==='finished' && ending)) return;
  stage.tick(now);
  if (state==='aftermath' || state==='finished') {aftermath(dt);return;}
  if (state==='seeking' || state==='restarting') {
    transition(now,dt);
    if (state!=='playing' && state!=='replay') return;
  }
  if (state==='replay') {playHighlight(dt);return;}
  if (state==='loading') {loading(now,dt);return;}
  const {truck}=game;
  if (!roadReady()) {
    const first=!waiting;
    waiting+=dt;
    if (waiting>45) {toSetup('The next stretch of road could not load. Please try the route again.');return;}
    if (first) syncTracker();
  } else {
    if (waiting) {
      waiting=0;syncTracker();
      for (const shot of late.splice(0)) launch(shot);
    }
    if (state==='opening') {
      dt=opening.step(dt);
      if (opening.done) {pose=opening.pose();glide=reduced()?1:0;game.go();become('arrival');}
    } else if (state==='arrival') glide=reduced()?1:Math.min(1,glide+dt/(opening.hurried || thrown?1.5:2.4));
    else {
      elapsed+=dt;slowCooldown-=dt;
      if (slow>0) {
        slow=Math.max(0,slow-dt);
        if (game.focus && truck.s-game.focus.s<22) slow=0;
        dt*=1-.55*Math.sin(Math.PI*slow/slowDuration);
      }
    }
    game.update(dt);
    if (state==='opening') {visuals.update(dt,game,null,1,false);visuals.door(truck,Math.max(AJAR,opening.door));}
    else {
      visuals.update(dt,game,pose,glide);
      opening?.linger(dt,glide>.8);
    }
    if (arriving.on) arriving.track(stage.camera);
    cast.update(dt,game,stage.camera);
    impacts.update(dt,game);
    highlight.record(dt,game);
    sound.update(dt,game,stage.camera,state==='opening');
    if (state==='arrival' && glide===1) {pose=null;become('playing');}
  }
  if (state==='playing' || waiting>.35) {
    hud.show(game,game.run,!thrown && elapsed<8,waiting>.35);
    if (game.result) {
      ending=createEnding({camera:stage.camera,game,route,fov:settings.fov,leaves:arena.env.leaves,ground,see:between,
        ceiling:(x,y,z)=>arena.view.raycast(x,y,z,0,1,0,6,{ground:false})?.t ?? Infinity});
      hud.hide();become('aftermath');
    }
  }
  arena.prepare(truck.x,truck.z);
  stage.update(truck,dt,false,{x:truck.vx,z:truck.vz,road:corridor.ahead(truck.s)});
  stage.draw(dt);
}
requestAnimationFrame(frame);
if (params.has('qa')) window.chase={setup,link,sound,get stage(){return stage;},get arena(){return arena;},get game(){return game;},get state(){return state;},get route(){return route;},get scene(){return scene;},get opening(){return opening;},get cast(){return cast;},get clip(){return highlight?.clip;}};
