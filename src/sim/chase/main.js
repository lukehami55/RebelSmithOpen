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
import {readShot} from '../shot.js';
import {distanceText} from '../rules.js';
import {createHud} from './hud.js';
import {createSound} from './sound.js';
import {planRoute} from './route.js';
import {chaseCorridor} from './corridor.js';
import {createPursuit} from './pursuit.js';
import {createHighlight,createPlayback,trackHighlight} from './highlight.js';

document.title='Getaway | RebelSmith Simulator';
const params=new URLSearchParams(location.search),settings=loadSettings(params);
const canvas=document.getElementById('scene'),sound=createSound({enabled:settings.sound!=='off'});
const link=createLink(receive),arriving=createArrival({onCancel:toSetup});
document.body.append(arriving.root);
const setup=createSetup({ball:{name:'Getaway'},title:'Getaway',heading:'Select a route',plan,onPlay:open});
const hud=createHud({hosted:link.hosted,onPause:pause,onResume:resume,onRetry:retry,onSetup:toSetup,onReplay:replay,onExitReplay:endReplay});
let state='setup',building,stage,arena,source,visuals,impacts,game,pins,route;
let visit=0,last=0,start=null,placedAt=0,pose=null,glide=0,elapsed=0,thrown=false,waiting=0;
let highlight,playback,transitionAt=0,slow=0,slowDuration=.65,slowCooldown=0;
let finalShot,corridor;

async function plan({start,target,signal}) {
  // Fetch the renderer and effects while the street worker finds the route.
  // Creating the GPU scene still waits for the player to confirm the pins.
  loadScene().catch(()=>{});
  const route=await planRoute({start,target,signal,net:stage?.world.net});
  const origin=computeWorldOrigin(start.lat,start.lon),path=[],n=Math.ceil(route.length/6);
  for (let i=0;i<=n;i++) {
    const {x,z}=route.at(route.length*i/n);
    const [lat,lon]=toGeo(x,z,origin);
    path.push([lon,lat]);
  }
  const seconds=Math.round(route.length/20+2);
  const duration=seconds<60?seconds+' sec':Math.floor(seconds/60)+' min'+(seconds%60?' '+seconds%60+' sec':'');
  const pressure=seconds<25?'Sprint':seconds<70?'Pursuit':'Endurance';
  return {route,path,summary:`${distanceText(route.length)} by road · About ${duration} · ${pressure}`};
}

function loadScene() {
  return Promise.all([
    import('../stage.js'),import('../arena.js'),import('./visuals.js'),import('./impacts.js')]);
}
async function build() {
  const [{createStage},{createArena},{createVisuals},{createImpacts}]=await loadScene();
  const made=await createStage({canvas,settings,tier:TIERS[settings.quality],base:import.meta.env.BASE_URL,
    initialRadius:350,rest:()=>game?.truck.speed>10});
  arena=createArena(made.world);
  source=createMapSource(made.world);
  visuals=createVisuals({stage:made,arena});
  impacts=createImpacts({stage:made,arena,detail:tierOf(settings.quality).detail,visuals,sound,hud,onExplosion});
  stage=made;
}

function syncTracker() {
  const live=state==='playing' && !waiting && !document.hidden;
  if (live) link.connect();else link.pause();
  sound.setPaused(!live && (state!=='arrival' && state!=='aftermath' || document.hidden || Boolean(waiting)));
}
function become(next) {state=next;syncTracker();}

function onExplosion(e) {
  if (state==='playing' || state==='arrival') game.blast(e);
  if ((state!=='playing' && state!=='aftermath') || e.car?.kind!=='police') return;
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
function beginRun() {
  slow=slowCooldown=elapsed=waiting=0;thrown=false;
  const home=route.at(0);
  stage.world.setAnchors([home]);
  highlight=createHighlight(spot=>stage.world.setAnchors([home,spot]));
  game=createPursuit({route,ground,obstacle:impacts.obstacle,parked:impacts.parkedContact,emit(type,e) {
    highlight.mark(type,e);
    if (type==='roll') slowWreck(e.car);
    impacts.emit(type,e);
  }});
}

// Keep the start and the selected incident resident. A retry replaces every
// actor and clears temporary effects without rebuilding the entire location.
function moveTo(at,next) {
  transitionAt=performance.now();
  hud.hide();hud.cover();
  become(next);
  visuals.reset();impacts.clearTransient();
  stage.world.summon(at.x,at.z);
}
function retry() {
  if (state!=='paused' && state!=='finished') return;
  arriving.cut();
  moveTo(route.at(0),'restarting');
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
  const again=state==='restarting',at=again?route.at(0):highlight.clip.spot;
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
  stage.update(shot.focus,dt,false,{x:0,z:0});
  stage.draw(shot.dt);
  hud.scrub(shot.progress);
  if (shot.done) endReplay();
}

function finish() {
  finalShot=null;
  become('finished');
  hud.finish(game,route.length,Boolean(highlight.clip));
  sound.finish(game.result);
}
function aftermath(dt) {
  const shot=finalShot;
  game.settleWrecks(dt);
  shot.age+=dt;
  if (shot.focus.landed) shot.tail+=dt;
  shot.progress=Math.min(1,shot.age/2);
  trackHighlight(stage.camera,arena.view,shot);
  visuals.update(dt,game,null,1,false);
  impacts.update(dt,game);
  highlight.record(dt,game);
  stage.draw(dt);
  if (shot.tail>.68 || shot.age>3.7) finish();
}

async function open(chosen,path) {
  const id=++visit;
  pins=chosen;route=path;
  become('building');
  game=start=pose=null;glide=elapsed=waiting=0;thrown=false;
  hud.hide();setup.show(false);
  const {lat,lon,name}=chosen.start;
  const place={lat,lon,name:name || `${lat.toFixed(5)}, ${lon.toFixed(5)}`};
  arriving.begin(place,{fov:stage?.camera.fov ?? settings.fov});
  try {
    await (building ??= build());
    if (id!==visit) return;
    visuals.reset();impacts.reset();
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
function toSetup(message) {
  visit++;become('setup');
  if (stage) stage.world.reserved=null;
  corridor=null;
  highlight=playback=null;
  arriving.cut();hud.hide();setup.show(true);
  if (message) setup.say(message,true);
}
function pause() {
  if (state!=='playing') return;
  become('paused');hud.menu(game,route.length);
}
function resume() {
  if (state!=='paused' || document.hidden) return;
  become('playing');hud.hide();
}
function launch(shot) {
  if (state==='playing' && !document.hidden && !waiting && game.throwStrip(shot)) thrown=true;
}
function receive(data) {
  const shot=readShot(data);
  if (shot) launch(shot);
}

for (const type of ['pointerdown','keydown']) addEventListener(type,sound.unlock,{capture:true});
addEventListener('keydown',event=>{
  if (/^(INPUT|TEXTAREA)$/.test(event.target.tagName)) return;
  if (event.code==='Space' && state==='playing') {
    event.preventDefault();
    if (!event.repeat) launch();
  } else if (event.code==='Escape' && !event.repeat) {
    if (state==='paused') resume();
    else if (state==='replay' || state==='seeking') endReplay();
    else if (state==='building' || state==='loading' || state==='arrival' || state==='restarting') toSetup();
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

function loading(now,dt) {
  const home=route.at(0);
  stage.update({x:0,z:0},dt,true);
  arena.prepare(home.x,home.z,5);
  const road=corridor.progress(stage.world,now);
  const p=stage.loading(now,home);
  if (p.dead) {toSetup(p.note);return;}
  if (road.dead) {toSetup('Part of the route could not load. Try again or choose another route.');return;}
  if (p.ready && road.ready && !stage.world.fresh && !game) {
    beginRun();
    const {x,y,z,yaw}=game.truck;
    start={x,y,z,yaw:yaw+Math.PI,back:14,up:8};
    placedAt=now;
  }
  const fraction=.45*p.fraction+.55*road.done/road.total;
  arriving.progress({fraction:game?1:Math.min(.93,fraction),
    note:road.ready?p.note:`Preparing route · ${road.done} of ${road.total} sections`});
  arriving.draw(now,dt,{world:stage.world,horizon:stage.horizon,source,start,settling:Boolean(game)});
  if (!game) return;
  pose=arriving.pose;
  visuals.update(dt,game,pose,0);
  stage.draw(dt);
  if (!arriving.ready && now-placedAt<7000) return;
  arriving.leave();become('arrival');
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
  if (!stage || document.hidden || !['loading','arrival','playing','seeking','restarting','replay','aftermath'].includes(state)) return;
  stage.tick(now);
  if (state==='aftermath') {aftermath(dt);return;}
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
    if (waiting) {waiting=0;syncTracker();}
    // Run the same simulation and audio under the fade as during play.
    // Only input and the HUD wait for the camera to reach the bed.
    if (state==='arrival') glide=reduced()?1:Math.min(1,glide+dt/2.2);
    else {
      elapsed+=dt;slowCooldown-=dt;
      if (slow>0) {
        slow=Math.max(0,slow-dt);
        if (game.focus && truck.s-game.focus.s<22) slow=0;
        dt*=1-.55*Math.sin(Math.PI*slow/slowDuration);
      }
    }
    game.update(dt);
    visuals.update(dt,game,pose,glide);
    if (state==='arrival') arriving.track(stage.camera);
    impacts.update(dt,game);
    highlight.record(dt,game);
    sound.update(dt,game,stage.camera);
    if (state==='arrival' && glide===1) become('playing');
  }
  if (state==='playing' || waiting>.35) {
    hud.show(game,route.length,!thrown && elapsed<8,waiting>.35);
    if (game.result) {
      const focus=game.airborne;
      if (focus) {
        finalShot={focus,age:0,tail:0,heading:truck.yaw,orbit:focus.side>0?1:-1};
        hud.hide();become('aftermath');
      } else finish();
    }
  }
  arena.prepare(truck.x,truck.z);
  stage.update(truck,dt,false,{x:truck.vx,z:truck.vz,road:corridor.ahead(truck.s)});
  stage.draw(dt);
}
requestAnimationFrame(frame);
if (params.has('qa')) window.chase={setup,link,get stage(){return stage;},get game(){return game;},get state(){return state;},get route(){return route;},get clip(){return highlight?.clip;}};
