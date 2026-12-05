// The simulator: setup, then shot after shot from the tracker into the world until the target is hit.
// There is no player here to walk, drive or fly: only the ball moves, and the camera goes with it.
//   simulator.html?projectile=golf|frisbee|football|soccer
import './sim.css';
import {toWorld} from '../data/geography.js';
import {loadSettings,TIERS} from '../settings.js';
import {projectileFrom} from './projectiles.js';
import {launchOf,readShot,worldVelocity} from './shot.js';
import {createBall} from './ball.js';
import {createContact} from './contact.js';
import {TARGET,targetHit} from './rules.js';
import {createLink} from './link.js';
import {createSetup} from './setup.js';
import {createHud} from './hud.js';
import {clicking,createCharge} from './charge.js';

const params=new URLSearchParams(location.search),ball=projectileFrom(params.get('projectile')),settings=loadSettings(params),tier=TIERS[settings.quality];
const canvas=document.getElementById('scene');
document.title=`${ball.name} | RebelSmith Simulator`;
// Charged and let go by hand with ?click (a computer without the launcher's camera).
const SAMPLES={
  golf:{type:'shot',x:.53,y:-.025,speed:62,motion:[.2,7,61.6],depth:3.35,height:.11,contactX:.2},
  frisbee:{type:'shot',x:.5,y:.45,speed:16,motion:[0,2.2,15.85],depth:3.35,height:1.5,contactX:0},
  football:{type:'shot',x:.5,y:.9,speed:20,motion:[.1,9.5,17.6],depth:3.35,height:3.2,contactX:0},
  soccer:{type:'shot',x:.5,y:.3,speed:24,motion:[-.2,6.5,23.1],depth:3.35,height:.95,contactX:0},
};

// setup: choosing pins; loading: the place is being built; ready: waiting for a shot; moving: a ball is; rest: it stopped; won: target hit
let state='setup',paused=false,stage=null,arena=null,play=null,ballView=null,targetView=null,follow=null,pins=null,building=null;
let shots=0,yaw=0,aside=0,start=null,next=null,flown=null,hit=false,since=0,last=0,solidBy=0,reach=0;
const target={x:0,y:0,z:0,...TARGET},tee={x:0,z:0};

const link=createLink(receive),CLICK=clicking(params);
const hud=createHud({ball,onAim:aimBy,onMenu:pause,onResume:resume,onRestart:newRound,onSetup:toSetup,
  charge:CLICK?createCharge({sample:SAMPLES[ball.id],word:ball.ground?'shoot':'throw',onShot:receive}):null,onQuiet() {if (state==='ready') ready();}});
const setup=createSetup({ball,onPlay:open});

/** Shots are wanted whenever a round is being played, on screen and not paused. */
function tell() {
  if (['ready','moving','rest'].includes(state) && !hit && !paused && !document.hidden) link.connect();
  else link.pause();
}
function become(name) {state=name;tell();}

// --- a place -----------------------------------------------------------------
async function build() {
  const [{createStage},{createArena},{createBallView},{createTargetView},{createFollow}]=await Promise.all([import('./stage.js'),import('./arena.js'),import('./ball-view.js'),import('./target-view.js'),import('./follow.js')]);
  const made=await createStage({canvas,settings,tier,base:import.meta.env.BASE_URL,radius:Number(params.get('radius')) || 0});
  arena=createArena(made.world);
  play=createBall(ball,createContact(ball,arena));
  ballView=createBallView(made.scene,ball);
  ballView.show(false);
  targetView=createTargetView(made.scene);
  follow=createFollow(made.camera,arena.view,arena.env.leaves);
  // What stands at the target is known exactly once its tile is.
  made.world.onTile((kind,tile)=>{const b=tile.bounds;if (kind==='add' && target.x>=b[0] && target.x<b[2] && target.z>=b[1] && target.z<b[3]) seat();});
  stage=made;
}
async function open(chosen) {
  pins=chosen;
  become('loading');
  setup.show(false);
  hud.loading(pins.start.name ?? `${pins.start.lat.toFixed(5)}, ${pins.start.lon.toFixed(5)}`);
  try {await (building ??= build());} catch (error) {
    building=null;
    console.error(error);
    toSetup();
    setup.say('The world could not start. Reload and try again.',true);
    return;
  }
  if (state!=='loading' || pins!==chosen) return;
  ballView.show(false);targetView.hide();
  solidBy=0;
  stage.open({...pins.start,name:pins.start.name ?? 'Start'});
  [target.x,target.z]=toWorld(pins.target.lat,pins.target.lon,stage.origin);
}
/** The target stands on whatever is at its pin: ground, water or a roof. */
function seat() {
  const top=arena.topAt(target.x,target.z);
  if (top) target.y=top.y;
  if (state!=='loading') targetView.place(target.x,target.y,target.z);
}
function begin() {
  hud.loaded();
  const spot=arena.openNear(0,0);
  start={x:spot.x,y:spot.y,z:spot.z};
  seat();
  targetView.place(target.x,target.y,target.z);
  newRound();
  if (spot.moved>1.5) hud.say('You start beside the pin: something stands on it',4);
}
function newRound() {
  shots=0;hit=false;paused=false;next=null;
  targetView.win(false);
  hud.closed();hud.play(true);hud.shots(0);hud.stats(null);
  play.place(start.x,start.y+ball.radius,start.z);
  ballView.show(true);
  face(false);
}
/** Stand at the ball, facing the target. */
function face(glide) {
  const s=play.state;
  aside=0;
  yaw=Math.atan2(target.x-s.x,target.z-s.z);
  follow.aim(s,yaw,ball.radius,glide);
  become('ready');
  ready();
}
function ready() {hud.keys(true);hud.say(shots?'Ready for your next shot':CLICK?`Hold the button or Space, let go to ${ball.ground?'shoot':'throw'}. Drag up for higher`:'Ready. Take your shot',0,'ready');}
/** A way round what stands between the ball and the target. Right on screen is a smaller yaw. */
function aimBy(way) {
  if (state!=='ready' || paused || follow.blending) return;
  const s=play.state;
  aside=Math.max(-Math.PI,Math.min(Math.PI,aside+way*.012));
  yaw=Math.atan2(target.x-s.x,target.z-s.z)-aside;
  follow.turn(yaw);
}

// --- a shot ------------------------------------------------------------------
function receive(data) {
  const shot=readShot(data);
  if (!shot || state!=='ready' || paused || document.hidden) return false;
  const s=play.state,launch=launchOf(shot,ball);
  shots++;
  tee.x=s.x;tee.z=s.z;reach=0;
  flown={speed:Math.hypot(launch.side,launch.up,launch.forward),angle:Math.atan2(launch.up,Math.hypot(launch.side,launch.forward))*180/Math.PI};
  hud.shots(shots);hud.keys(false);hud.stats(null);hud.say('');
  // Thrown from the hand, above where the last one came to rest.
  if (!ball.ground) play.place(s.x,s.y-ball.radius+launch.release,s.z);
  ballView.trail.clear();
  ballView.trail.add(s.x,s.y,s.z);
  play.launch(worldVelocity(launch,yaw),shots);
  follow.chase();
  since=0;
  become('moving');
  // It has already crossed the room: it appears where the screen is.
  for (let t=launch.time;t>0 && play.moving && !hit;t-=.2) play.update(Math.min(.2,t),track);
  return true;
}
function track(s) {
  ballView.trail.add(s.x,s.y,s.z);
  reach=Math.max(reach,Math.hypot(s.x-tee.x,s.z-tee.z));
  if (hit || !targetHit(target,s.px,s.py,s.pz,s.x,s.y,s.z,ball.width ?? ball.radius)) return false;
  hit=true;since=0;
  targetView.win(true);
  hud.say('Target hit!',0,'hit');
  tell();
  return false;
}
function stopped() {
  const s=play.state,wet=s.end==='water',total=Math.hypot(s.x-tee.x,s.z-tee.z),carry=s.carry || total;
  hud.stats([['Speed',hud.speed(flown.speed)],['Launch',`${flown.angle.toFixed(1)}°`],['Carry',hud.length(carry)],['Total',hud.length(total)]]);
  since=0;
  become('rest');
  if (hit) return;
  if (wet || s.end==='lost') {
    const p=arena.openNear(play.dry.x,play.dry.z);
    next={x:p.x,y:p.y+ball.radius,z:p.z};
    hud.say(wet?'In the water. Next shot from the edge':'Lost. Next shot from where it was last seen');
  } else if (reach<.5 && flown.speed>4) {
    // Struck and gone nowhere: wedged where it lies.
    const p=arena.openNear(s.x,s.z,1.5);
    next={x:p.x,y:p.y+ball.radius,z:p.z};
    hud.say('Stuck. Next shot from open ground');
  } else hud.say(hud.length(total));
}
function carryOn() {
  if (hit) {become('won');hud.keys(false);hud.say('');hud.won(shots,Math.hypot(target.x-start.x,target.z-start.z));return;}
  const p=next ?? play.state;
  play.place(p.x,p.y,p.z);
  next=null;
  ballView.trail.clear();
  face(true);
}

// --- leaving and coming back -------------------------------------------------
function pause() {
  if (paused || hit || !['ready','moving','rest'].includes(state)) return;
  paused=true;
  tell();
  hud.menu(shots);
}
function resume() {
  if (!paused) return;
  paused=false;
  hud.closed();
  tell();
}
function toSetup() {
  paused=false;hit=false;next=null;
  become('setup');
  hud.closed();hud.loaded();hud.play(false);
  setup.show(true);
}
document.addEventListener('visibilitychange',tell);
addEventListener('pagehide',()=>link.pause());
addEventListener('pageshow',event=>{if (event.persisted) tell();});
canvas.addEventListener('webglcontextlost',()=>{toSetup();setup.say('The graphics card was reset. Reload to play again.',true);});
addEventListener('keydown',event=>{
  if (/^(INPUT|TEXTAREA)$/.test(event.target.tagName)) return;
  if (event.code==='Escape' && !event.repeat) {if (paused) resume();else pause();}
  else if (event.code==='ArrowLeft') aimBy(-1);
  else if (event.code==='ArrowRight') aimBy(1);
});

// --- frame -------------------------------------------------------------------
function frame(now) {
  requestAnimationFrame(frame);
  const dt=Math.min(.1,Math.max(.001,(now-last)/1000));
  last=now;
  if (!stage?.origin || state==='setup') return;
  stage.tick(now);
  if (state==='loading') {
    stage.update({x:0,z:0},dt,true);
    arena.prepare(0,0,6);
    const p=stage.loading(now,target);
    hud.progress(p);
    if (!p.ready) return;
    // Everything a ball can meet is indexed before the first one is struck.
    solidBy ||= now+6000;
    if (!arena.view.solids.pending || now>solidBy) begin();
    return;
  }
  const s=play.state;
  if (!paused) {
    since+=dt;
    if (state==='moving') {
      play.update(dt,track);
      // After a hit there is no need to wait for a long roll.
      if (!play.moving || hit && since>3) stopped();
    } else {
      if (hit) play.update(dt,track);
      if (state==='rest' && since>(hit?1.2:2.1)) carryOn();
    }
    arena.prepare(s.x,s.z);
    follow.update(dt,s,ball.radius);
  }
  stage.update(s,dt);
  const far=Math.hypot(target.x-s.x,target.z-s.z);
  hud.distance(far);
  hud.tag(stage.camera,target.x,target.y+TARGET.h+.3,target.z,far);
  hud.update(now);
  ballView.update(paused?0:dt,s,play.plane,stage.camera,state==='ready');
  targetView.update(stage.camera,now);
  stage.draw(dt);
}
requestAnimationFrame(frame);
// The kits load while the pins are being chosen.
setTimeout(()=>{building ??= build();building.catch(()=>{building=null;});},1200);

if (params.has('qa')) window.sim={setup,link,ball,target,receive,open,
  makePlay(id,contact) {const p=projectileFrom(id);return createBall(p,contact?createContact(p,arena):arena.env);},
  get state() {return state;},get shots() {return shots;},get hit() {return hit;},get paused() {return paused;},get yaw() {return yaw;},get start() {return start;},
  get stage() {return stage;},get arena() {return arena;},get play() {return play;},get follow() {return follow;}};
