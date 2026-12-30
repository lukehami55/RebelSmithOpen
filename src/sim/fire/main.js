// simulator.html?mode=fire — a street is catching fire. The player stands in the raised bucket of a fire engine and throws water.
//   simulator.html?mode=fire[&at=lat,lon][&projectile=golf|frisbee|football|soccer][&hour=0..24][&quality=low|balanced|high]
import '../sim.css';
import * as THREE from 'three';
import {loadSettings,TIERS} from '../../settings.js';
import {tierOf} from '../../game/settings.js';
import {withinLower48} from '../../data/geography.js';
import {createArrival} from '../../ui/arrival.js';
import {startFailed} from '../../ui/startup.js';
import {reduced} from '../../ui/dom.js';
import {clamp,wrap} from '../../game/core/math.js';
import {rng} from '../../core/rng.js';
import {env} from '../../render/environment.js';
import {createSetup} from '../setup.js';
import {createLink} from '../link.js';
import {readShot} from '../shot.js';
import {clicking} from '../charge.js';
import {createReach,arcTo,struck,nudge,fillOf} from './aim.js';
import {createBlaze} from './blaze.js';
import {createRound,rate,verdict} from './round.js';
import {openWay} from './ride.js';
import {createHud} from './hud.js';
import {createSound} from './sound.js';
import {createPointer} from './pointer.js';
import {createHighlights,createPlayback,worthOf} from './replay.js';

document.title='Fire Brigade | RebelSmith Simulator';
const params=new URLSearchParams(location.search),settings=loadSettings(params);
const canvas=document.getElementById('scene'),sound=createSound({enabled:settings.sound!=='off'}),FOV=54,GLIDE=2.4;
const link=createLink(receive),arriving=createArrival({onCancel:()=>toSetup()});
document.body.append(arriving.root);
const pointer=!link.hosted || clicking(params)?createPointer({canvas,onShot:receive}):null;
const setup=createSetup({ball:{name:'Fire Brigade'},title:'Fire Brigade',heading:'Select a block',target:false,onPlay:open});
const hud=createHud({onPause:pause,onResume:resume,onRetry:retry,onSetup:()=>toSetup(),onReplay:replay,onExitReplay:endReplay,charge:pointer});

// setup: choosing a place; loading: it is being built; arrival: the eye comes down to the bucket; playing; after: the other crews
// finish it; finished: the sheet is up; restarting and seeking: behind the cover; replay.
let state='setup',visit=0,building=null,kit=null,place=null,game=null,start=null,placedAt=0,glide=0,last=0,changedAt=0,after=0,playback=null,warm=null,survey=null,centre={x:0,z:0},spare=null;
const eye=new THREE.Vector3(),V=new THREE.Vector3(),ray=new THREE.Vector3(),r=(a,b)=>a+Math.random()*(b-a);

/** Metres of street and trees made in full about the block. From a bucket no higher than a roof, what lies past that is horizon. */
const REACH=500;
/** How much more the dusk sky gives here than it does. */
const FILL=.75;

// --- a place -----------------------------------------------------------------
function loadScene() {
  return Promise.all([import('../stage.js'),import('../arena.js'),import('../../game/destruction/index.js'),import('../../game/fx/effects.js'),import('./block.js'),
    import('./engine.js'),import('./ride.js'),import('./water.js'),import('./houses.js'),import('../sandbox/wrecks.js'),import('../sandbox/rehearse.js'),import('../../render/sky.js'),import('../../game/nav/map-source.js'),import('./people.js'),import('./fixtures.js'),import('../../game/assets.js')]);
}
async function build() {
  const [{createStage},{createArena},{createDestruction},{createEffects},{survey,thickest,homesOf},{createEngine},{createRide},{createWater},{createHouses},{createWrecks},{rehearse},{sunAt},{createMapSource},{createResidents},{createFixtures},{createAssets}]=await loadScene();
  const detail=tierOf(settings.quality).detail,tier=TIERS[settings.quality],stage=await createStage({canvas,settings,tier:{...tier,radius:Math.min(REACH,tier.radius)},base:import.meta.env.BASE_URL,initialRadius:420,restShadows:true,reflects:false});
  const arena=createArena(stage.world),{view}=arena,random=rng(977);
  const effects=createEffects(stage.scene,view,{detail});
  const destruct=createDestruction({scene:stage.scene,world:view,effects,events:{on() {},emit:heard},renderer:stage.renderer,camera:stage.camera,detail,burns:{homes:false,max:10}});
  const water=createWater({scene:stage.scene,effects,detail,random}),engine=createEngine(stage.scene);
  engine.show(false);
  // Asking the card what it thinks of a program holds everything up the first time that program draws.
  stage.renderer.debug.checkShaderErrors=import.meta.env.DEV;
  // The halo of the game's own flames ends where its disc does only once the tones are mapped: here the discs are large enough to see.
  const halo=stage.scene.getObjectByName('fire bloom').material;
  halo.fragmentShader=halo.fragmentShader.replace(/(#include <colorspace_fragment>)/,'$1\ngl_FragColor.rgb*=smoothstep(1.,.3,r);');
  // No house number and no one's name over a door that may burn.
  for (const [name,m] of Object.entries(stage.world.materials)) if (/^bldgSign/.test(name) && m?.isMaterial) m.visible=false;
  kit={stage,arena,view,effects,destruct,water,engine,detail,survey,thickest,homesOf,createRide,rehearse,sunAt,
    wrecks:createWrecks({view,fleet:stage.fleet,effects,sound:(kind,gain,rate,x,y,z)=>sound.play(kind,{gain,rate,x,y,z})}),
    fixtures:createFixtures({scene:stage.scene}),people:createResidents({scene:stage.scene,assets:createAssets(stage.renderer,{base:`${import.meta.env.BASE_URL}assets/game/`}),view,random}),
    houses:createHouses({scene:stage.scene,camera:stage.camera,effects,destruct,view,random,detail}),source:createMapSource(stage.world)};
}
/** The clock when the sun is just down, unless the page names an hour. */
function duskAt(lat) {
  if (params.has('hour')) return settings.hour;
  let hour=17;
  while (hour<22 && kit.sunAt(hour,lat).elevation>-2.4) hour+=.05;
  return hour;
}
/**
 * The block as this game lights it. The power is off, as it is wherever a street burns: a window is lit because of fire or not at all.
 * And the sky gives more than a camera would show, so that lawns and crowns keep their colour on a projector; by day nothing changes.
 */
function lightBlock() {
  const {sky,scene,renderer,world}=kit.stage,dark=env.uNight.value;
  env.uHour.value=3.2;
  sky.probe.intensity*=1+FILL*dark;scene.environmentIntensity*=1+FILL*.8*dark;renderer.toneMappingExposure*=1+.16*dark;
  const low=world.plants.prototypes.uniforms.uMinAmbient.value;
  low.multiplyScalar(1+3.2*dark);world.plants.measureSky();
}
async function open(chosen) {
  const id=++visit,{lat,lon,name}=chosen.start;
  become('building');
  place={lat,lon,name:name || `${lat.toFixed(5)}, ${lon.toFixed(5)}`};
  leaveRound();start=survey=warm=spare=null;centre={x:0,z:0};
  hud.warm(false);hud.hide();setup.show(false);
  arriving.begin(place,{fov:kit?.stage.camera.fov ?? FOV});
  try {
    await (building ??= build());
    if (id!==visit) return;
    const {stage,source}=kit;
    stage.sky.setHour(duskAt(lat),lat);
    stage.open(place);source.open(stage.origin);lightBlock();
    become('loading');
  } catch (error) {
    if (!kit) building=null;
    if (id===visit) {toSetup();startFailed(error);}
  }
}
function leaveRound() {
  playback=null;game=null;
  if (!kit) return;
  kit.people.clear(kit.stage.camera);kit.fixtures.clear();kit.houses.clear();kit.water.clear();kit.effects.clear();kit.wrecks.reset();kit.engine.show(false);kit.effects.particles.blow=null;
}
function toSetup(message) {
  visit++;become('setup');
  leaveRound();arriving.cut();hud.hide();setup.show(true);
  if (typeof message==='string') setup.say(message,true);
}
/** One round over the block as surveyed. */
function begin(plan) {
  const {effects,houses,engine,createRide}=kit,blaze=createBlaze({units:plan.units,emit:(type,e)=>burning(type,e)});
  const round=createRound({blaze,stands:plan.stands,hazards:plan.hazards.map(h=>({...h})),emit:(type,e)=>told(type,e),wind:{x:1.6,z:1.2}});
  game={plan,blaze,round,ride:createRide({road:plan.road,stands:plan.stands,still:reduced()}),reach:createReach(),highlights:createHighlights(blaze),
    clock:0,way:null,wayIn:0,stirred:0,lastThrow:-9,lastOut:-99,hint:'',hintFor:0,spoken:new Set(),soaked:0,heat:0,look:null,hydrants:plan.hydrants.map(h=>({...h})),vent:null,brands:[],crews:[{},{},{}]};
  pullTrees();houses.begin(plan.units);kit.people.begin(plan);kit.fixtures.begin([...game.hydrants,...plan.hazards]);
  engine.show(true);
  effects.particles.blow=round.wind;
  round.start();
  hud.begin(plan.units);
  poseEngine(0);
}

// --- what happens --------------------------------------------------------------
/** What the world says happened to it. */
function heard(type,e) {
  if (type==='reset') {kit?.effects.clear();return;}
  if (/^(crackle|collapse|glass|thump|splash)$/.test(type)) sound.event(type,e);
  if (type==='collapse') {game?.ride.kick(.5);kit.houses.shower(e.x,e.y+1,e.z,1.4,Math.min(6,e.size*.4));}
}
const say=(...a)=>hud.call(...a);
/** A hint shown only the first time it is of use. */
function once(key,text) {if (game.spoken.has(key)) return;game.spoken.add(key);game.hint=text;game.hintFor=6;}
const called=({kind,b})=>/barn/.test(kind)?'Barn':b.height>11 || b.area>360 || /mainstreet|strip|shop|store|office|commercial|retail|industrial|school|church/.test(kind)?'Building':'House';
/** What the fire itself did. */
function burning(type,{unit,seat,ember}) {
  if (!game) return;
  if (type==='light') sound.event('light',seat);
  if (type==='lost') {sound.event('lost',unit);kit.houses.lose(unit);say(`${called(unit)} lost`,'bad');}
  if (type==='out' && !ember && !unit.lost && unit.seats.every(s=>s===seat || s.fire<=0 && s.ember<=0)) {
    sound.event(unit.damage>.3?'saved':'out');
    kit.people.glad(unit.damage>.3?1:.75);
    // A home pulled back from the edge is news every time; a small fire put out only now and then.
    const big=unit.damage>.3;
    if (game.round.phase!=='learn' && (big || game.clock-game.lastOut>16)) {game.lastOut=game.clock;say(big?`${called(unit)} saved!`:'Fire out!','good',1.8);}
  }
}
/** What the round decided. */
function told(type,e) {
  if (!game) return;
  const {ride,round}=game;
  if (type==='phase') {
    if (e.phase==='spread') say('It’s spreading');
    else if (e.phase==='last') say('Hold on! Help is coming','',3.4);
  } else if (type==='move') {ride.go(e.to);game.way=null;sound.event('honk');}
  else if (type==='rise') {if (ride.rise()) sound.event('honk');}
  else if (type==='storm') {say('Ember storm!','bad',3);game.storm=1;sound.event('light',game.plan.stands[round.stand].view[0].seats[0]);}
  else if (type==='ember') {
    const s=e.seat,from=e.from ?? {x:s.x-20*Math.sign(round.wind.x),y:s.y+8,z:s.z-12*Math.sign(round.wind.z)};
    game.brands.push({seat:s,flight:e.flight,t:0,from:{x:from.x,y:from.y+1,z:from.z}});
  } else if (type==='settled') {sound.event('ember');once('ember','Embers! Wet that roof');}
  else if (type==='kindled') {if (!round.moving) kit.houses.shower(e.seat.x+e.seat.nx*.4,e.seat.y,e.seat.z+e.seat.nz*.4,.5,.6);}
  else if (type==='wind') say('Wind is turning','warn');
  else if (type==='flare') {
    say('Flare-up!','bad');ride.kick(.2);
    for (const s of e.seats) {kit.houses.shower(s.x,s.y,s.z,1.1,1.2);sound.event('light',s);}
  } else if (type==='hazard') {
    const gas=e.kind==='gas';
    say(gas?'Gas tank! Cool it':'Car on fire! Soak it','bad');
    game.vent=kit.destruct.fire.hold({x:e.x,y:e.y-.3,z:e.z,length:gas?.7:1.6,width:gas?.7:1.2,height:.3,tall:gas?2.1:1.1,size:1.4});
  } else if (type==='cooled') {say('Cooled!','good');stopVent();sound.event('out');}
  else if (type==='boom') blow(e);
  else if (type==='over') {become('after');after=0;say(e.result==='lost'?'Too late':'The crews are here',e.result==='lost'?'bad':'good',4);}
}
function stopVent() {if (game.vent) {kit.destruct.fire.release(game.vent);game.vent=null;}}
function blow(h) {
  const {effects,destruct,wrecks,houses}=kit;
  stopVent();
  effects.explosion(h.x,h.y+.3,h.z,h.kind==='gas'?6.5:5.2,{kind:'fuel'});
  houses.shower(h.x,h.y,h.z,1.6,1.5);
  sound.event('boom',h);game.ride.kick(.8);
  if (h.set) kit.fixtures.drop(h);
  if (h.kind==='gas') {if (h.node) destruct.shatter([h.node],{speed:9,weapon:'blast',at:h});else destruct.fire.bed({x:h.x,y:h.y-.9,z:h.z,length:3.2,width:2.8,size:2.8,height:.2,fuel:40});}
  else {const f=h.car,yaw=f.yaw ?? 0;wrecks.hit({f,x:f.x,y0:f.y,z:f.z,ux:Math.sin(yaw),uz:Math.cos(yaw)},.2,.2,5,.6);}
  say('Boom!','bad',1.6);
}

// --- a throw -------------------------------------------------------------------
function receive(data) {
  const shot=readShot(data);
  if (shot) launch(shot);
}
/** A place in the world on the picture, {x,y} 0..1 with y up, or null outside it. */
function seen(x,y,z) {
  V.set(x,y,z).project(kit.stage.camera);
  return Math.abs(V.z)<1 && Math.abs(V.x)<1 && Math.abs(V.y)<1?{x:(V.x+1)/2,y:(V.y+1)/2}:null;
}
/** Everything a throw may be meant for. */
function marksNow() {
  const list=[],{round,blaze,hydrants}=game,add=(x,y,z)=>{const p=seen(x,y,z);if (p) list.push({...p,at:{x,y,z}});};
  for (const s of blaze.seats) if (!s.unit.lost && (s.fire>0 || s.ember>0)) add(s.x,s.y+.3,s.z);
  if (round.danger) add(round.danger.x,round.danger.y,round.danger.z);
  for (const h of hydrants) if (!h.open && h.stands.includes(round.stand)) add(h.x,h.y,h.z);
  return list;
}
function launch(shot) {
  if (state!=='playing' || document.hidden) return;
  const {stage:{camera},view,water}=kit,{round,ride,reach}=game,aim=nudge(struck(shot),marksNow(),camera.aspect);
  eye.copy(camera.position);
  ray.set(aim.x*2-1,aim.y*2-1,.5).unproject(camera).sub(eye).normalize();
  // What it is thrown at: the first thing along that line, or the fire it passes just in front of.
  const hit=view.raycast(eye.x+ray.x*1.6,eye.y+ray.y*1.6,eye.z+ray.z*1.6,ray.x,ray.y,ray.z,95,{sheer:false});
  let far=hit?hit.t+1.6:ray.y<-.02?Math.min(95,(eye.y-ride.pose.y)/-ray.y):46;
  if (aim.mark) {const m=aim.mark.at,d=(m.x-eye.x)*ray.x+(m.y-eye.y)*ray.y+(m.z-eye.z)*ray.z;if (far>d+3) far=d;}
  const to={x:eye.x+ray.x*far,y:eye.y+ray.y*far,z:eye.z+ray.z*far},s=Math.sin(ride.yaw),c=Math.cos(ride.yaw),side=(aim.x-.5)*1.1;
  const from={x:eye.x+s*.95-c*side,y:eye.y-.5,z:eye.z+c*.95+s*side};
  const speed=shot.speed ?? 9,hard=speed/reach.usual,fill=fillOf(game.clock-game.lastThrow),rising=shot.motion?clamp(shot.motion[1]/Math.max(1,shot.motion[2])*1.6,0,1):0;
  const v=arcTo(from,to,reach.launch(speed),rising);
  reach.note(speed);
  game.lastThrow=game.clock;
  round.thrown();
  water.launch(from,v,.72*Math.cbrt(fill)*(1+.1*clamp(hard-1,-.6,1)),{fill,hard:clamp(hard,.6,1.5),before:game.highlights.still(),from,way:v});
  sound.event('throw');
  ride.kick(.1);
}
/** The first solid thing between two points of its way, the ground included. */
function meets(b,a) {
  const {arena,view}=kit,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz);
  if (b.age<.06 || l<1e-6) return null;
  const h=arena.env.solid(a.x,a.y,a.z,dx/l,dy/l,dz/l,l+b.size*.35);
  if (h) return {x:a.x+dx/l*h.t,y:a.y+dy/l*h.t,z:a.z+dz/l*h.t,nx:h.nx,ny:h.ny,nz:h.nz};
  const g=view.floorAt(b.x,b.z,a.y+.6);
  return g && b.y<g.y+b.size*.2?{x:b.x,y:g.y+.05,z:b.z,nx:g.nx ?? 0,ny:g.ny ?? 1,nz:g.nz ?? 0}:null;
}
function lands(b,h) {
  const {water,destruct,view}=kit;
  water.burst(h.x,h.y,h.z,h.nx,h.ny,h.nz,b.size,b,view.floorAt(h.x+h.nx*.6,h.z+h.nz*.6,h.y+.3)?.y ?? h.y-5);
  sound.event('burst',h);kit.people.splash(h.x,h.y,h.z);
  if (playback) {playback.land();cool(b.seats,h);return;}
  const {round,blaze}=game,radius=4.5+1.3*(b.fill-.5)+.6*(b.hard-1),amount=.62+.42*b.fill;
  const danger=round.danger,done=blaze.douse(h.x,h.y,h.z,radius,amount);
  destruct.fire.douse(h.x,h.y,h.z,radius,amount);
  round.landed(done,h.x,h.y,h.z,radius,amount);
  cool(done.seats,h);
  for (const m of game.hydrants) if (!m.open && Math.hypot(m.x-h.x,(m.y-h.y)*.6,m.z-h.z)<2.1) {
    m.open=true;
    if (m.node) destruct.shatter([m.node],{dx:b.vx*.05,dz:b.vz*.05,speed:6,weapon:'ram'});
    else {kit.fixtures.drop(m);destruct.jets.push({x:m.x,y:m.set.y+.1,z:m.z,t:0,life:45});}
    sound.event('jet',m);say('Hydrant!','good',2);
  }
  const unit=done.seats.filter(o=>!o.seat.unit.lost).sort((p,q)=>q.k-p.k)[0]?.seat.unit;
  const worth=worthOf(done,{harm:unit?.damage ?? 0,last:done.killed>0 && unit.seats.every(s=>s.fire<=0),danger:Boolean(danger && !round.danger)});
  if (worth>1) game.highlights.note({worth,unit,p:b.from,v:b.way,size:b.size,flight:b.age,hit:h,before:b.before,after:game.highlights.still(),seats:done.seats});
}
/** Steam off what was hot, water running off what was not. */
function cool(seats,h) {
  const {water,houses}=kit;
  let loud=0;
  for (const {seat:s,k} of seats) {
    const hot=Math.max(houses.held.get(s)?.k ?? 0,s.fire);
    houses.knock(s,k);
    if (hot>.08) {water.steam(s.x+s.nx*.4,s.y+.3,s.z+s.nz*.4,k*(.4+hot),s.nx,s.nz);water.smoulder(s.x,s.y,s.z,Math.min(1,k*(.5+hot)),s.nx,s.nz);loud+=k*hot;}
    for (let i=0;i<5*k;i++) water.runoff(s.x,s.y,s.z,s.nx,s.nz,k);
  }
  if (loud>.05) sound.event('steam',{x:h.x,y:h.y,z:h.z,k:loud});
}
/** A broken main soaks what stands about it; a tree or a fence alight beside a home heats it, as another home would. */
function soak(dt) {
  if ((game.soaked+=dt)<.4) return;
  const step=game.soaked,{destruct,water}=kit,{blaze,round}=game;
  game.soaked=0;
  for (const j of destruct.jets) {
    const done=blaze.douse(j.x,j.y+3.5,j.z,12,step*.3);
    round.landed(done,j.x,j.y+2,j.z,8,step*.2);
    for (const {seat,k} of done.seats) if (seat.fire>0 && Math.random()<.5) water.steam(seat.x,seat.y,seat.z,k,seat.nx,seat.nz);
  }
  for (const f of destruct.fire.fires) if (!f.held && !f.ended && f.k>.3) blaze.warm(f.x,f.y+f.size*.4,f.z,f.size*f.k*step*.03);
}

// --- each frame ------------------------------------------------------------------
/** What must be in the picture now, and the homes of this stand as the place to look when nothing presses. */
function matters() {
  const {round,plan}=game,points=[],rest={x:0,y:0,z:0};
  let n=0;
  for (const v of plan.stands[round.stand].view) for (const s of v.seats) {
    const w=v.unit.lost?.2:1;
    rest.x+=s.x*w;rest.y+=s.y*w;rest.z+=s.z*w;n+=w;
    if (!v.unit.lost && (s.fire>.05 || s.ember>0)) points.push({x:s.x,y:s.y,z:s.z,w:s.ember>0?1.6:.4+s.fire});
  }
  if (round.danger) points.push({...round.danger,w:3});
  if (!n) return null;
  rest.x/=n;rest.y/=n;rest.z/=n;
  return {rest,points};
}
const TENSE={learn:.12,spread:.45,turn:.75,last:1};
function poseEngine(dt) {
  const {ride}=game;
  kit.engine.pose({...ride.pose,eye:ride.eye,look:ride.yaw,moved:ride.moved,steer:ride.steer,jack:ride.jack,brake:ride.brake,night:env.uNight.value,low:.62*(1-clamp(state==='after' || state==='finished' || state==='replay'?after/2.5:0,0,1))},dt);
}
/** While the bucket is on the move: along the open street, or to the fire it goes to as soon as that shows; never at a wall close by. */
function wayOut(dt) {
  const {ride,round,plan}=game;
  if (ride.mode==='stand' || ride.mode==='up' && ride.lift>.72) return game.way=null;
  if ((game.wayIn-=dt)>0 && game.way) return game.way;
  game.wayIn=.2;
  // On the way down it is where it will sit that counts: from up here every way is open.
  const {view,arena}=kit,e=ride.mode==='down'?ride.cab:ride.eye,next=plan.stands[ride.to],to=Math.atan2(next.rx,next.rz),back=next.s<ride.s-.5,along=ride.pose.yaw+(back?Math.PI:0);
  const free=(yaw,tilt)=>{
    const dx=Math.sin(yaw)*Math.cos(tilt),dz=Math.cos(yaw)*Math.cos(tilt),dy=Math.sin(tilt);
    let d=view.raycast(e.x,e.y,e.z,dx,dy,dz,60,{ground:false,posts:false})?.t ?? 60;
    for (let t=2;t<Math.min(d,26);t+=1.6) if (arena.env.leaves(e.x+dx*t,e.y+dy*t,e.z+dz*t)) {d=t;break;}
    return d;
  };
  // What burns and can be seen from here, whichever home it is on.
  const hot=game.blaze.seats.filter(s=>s.fire>.12 && !s.unit.lost).map(s=>({s,yaw:Math.atan2(s.x-e.x,s.z-e.z),d:Math.hypot(s.x-e.x,s.z-e.z)})).filter(h=>h.d>7 && h.d<90).sort((a,b)=>a.d-b.d).slice(0,14)
    .filter(({s,d})=>{const q=Math.hypot(d,s.y+.6-e.y);return !view.raycast(e.x,e.y,e.z,(s.x+s.nx*.5-e.x)/q,(s.y+.6-e.y)/q,(s.z+s.nz*.5-e.z)/q,q-1.2,{ground:false,posts:false});});
  const ways=[];
  for (let a=-1.5;a<1.51;a+=.15) {
    const yaw=along+a,list=[-.5,-.25,0,.25,.5].map(o=>free(yaw+o,.03)),mean=list.reduce((n,v)=>n+v,0)/5;
    ways.push({yaw,free:Math.min(mean,list[2]*1.6),fire:hot.reduce((n,h)=>n+Math.max(0,1-Math.abs(wrap(h.yaw-yaw))/.62)*h.s.fire*clamp(1.5-h.d/60,.3,1),0)});
  }
  const best=openWay(ways,{along,to,was:game.way?.yaw ?? null}),up=hot.filter(h=>Math.abs(wrap(h.yaw-best.yaw))<.5);
  return game.way={yaw:best.yaw,pitch:up.length?Math.max(...up.map(h=>Math.atan2(h.s.y+1-e.y,h.d)))*.6-.03:-.03};
}
/** The air of a street on fire: sparks drifting by on the wind, more of them as it gets worse, a driven swarm in the ember storm. */
function stir(dt) {
  const {camera}=kit.stage,{round,ride}=game,w=round.wind,calm=reduced()?.35:1;
  game.storm=Math.max(0,(game.storm ?? 0)-dt/9);
  game.stirred+=dt*calm*(({learn:0,spread:5,turn:13,last:20})[round.phase]*Math.min(1,game.heat*.3)+70*game.storm)*kit.detail;
  const sx=Math.sin(ride.yaw),sz=Math.cos(ride.yaw);
  for (;game.stirred>1;game.stirred--) {
    const d=r(5,30),side=r(-.75,.75)*d,up=r(-.42,.4)*d;
    kit.effects.particles.fire({x:camera.position.x+sx*d-sz*side-w.x*.8,y:camera.position.y+up,z:camera.position.z+sz*d+sx*side-w.z*.8,vx:w.x*r(.6,1.5),vy:r(-.3,1.3),vz:w.z*r(.6,1.5),size:r(.025,.06),sizeEnd:.015,r:4.2,g:1.6,b:.3,r2:2,g2:.3,b2:.03,life:r(1,2.4),lift:r(-.3,.4),drag:.25,wind:.8,fadeIn:.2,stretch:.03,weak:true});
  }
}
/** How much of the way there, 0..1, is open air with room to spare, leaves included. */
function airy(x,y,z,dx,dy,dz,far) {
  const {view,arena}=kit;
  let free=(view.raycast(x,y,z,dx,dy,dz,far+1.2,{ground:false})?.t ?? far+1.2)-1.2;
  for (let d=1;d<free;d+=.5) if (arena.env.leaves(x+dx*d,y+dy*d,z+dz*d)) free=d-1;
  return clamp(free/far,0,1);
}
function poseCamera() {
  const {camera}=kit.stage,{ride}=game,k=glide>=1?1:glide*glide*glide*(glide*(6*glide-15)+10),from=game.from ??= arriving.pose;
  let {x,y,z}=ride.eye,{yaw,pitch}=ride;
  if (k<1 && from) {
    x=from.x+(x-from.x)*k;y=from.y+(y-from.y)*k;z=from.z+(z-from.z)*k;yaw=from.yaw+wrap(yaw-from.yaw)*k;pitch=from.pitch+(pitch-from.pitch)*k;
  }
  if (state==='after' || state==='finished') { // the bucket draws back and up to see all of it
    const u=clamp(after/6,0,1),e=u*u*(3-2*u)*(reduced()?.3:1)*(game.behind ??= airy(x,y,z,-Math.sin(yaw)*.82,.57,-Math.cos(yaw)*.82,6.1));
    x-=Math.sin(yaw)*5*e;z-=Math.cos(yaw)*5*e;y+=3.5*e;pitch-=.06*e;
  }
  camera.position.set(x,y,z);
  camera.rotation.set(pitch,yaw+Math.PI,0,'YXZ');
  if (camera.fov!==FOV) {camera.fov=FOV;camera.updateProjectionMatrix();}
  camera.updateMatrixWorld();
}
/** Brands on the wind: a glowing scrap and its sparks, seen all the way to where it settles; there it glows, with a thread of smoke. */
function embers(dt) {
  const {particles}=kit.effects;
  for (let i=game.brands.length-1;i>=0;i--) {
    const b=game.brands[i],u=Math.min(1,(b.t+=dt)/b.flight),s=b.seat;
    const x=b.from.x+(s.x-b.from.x)*u,z=b.from.z+(s.z-b.from.z)*u,y=b.from.y+(s.y-b.from.y)*u+Math.sin(u*Math.PI)*(4+b.flight*1.6);
    for (let k=0;k<3;k++) particles.fire({x:x+r(-.25,.25),y:y+r(-.2,.2),z:z+r(-.25,.25),vx:r(-.5,.5),vy:r(-.4,.7),vz:r(-.5,.5),size:r(.07,.17),sizeEnd:.02,r:4,g:1.7,b:.35,r2:2,g2:.3,b2:.03,life:r(.4,1.1),lift:-.4,drag:.8,wind:.8,stretch:.05,weak:true});
    if (u>=1) game.brands.splice(i,1);
  }
  for (const s of game.blaze.seats) if (s.ember>0 && Math.random()<dt*26) {
    const x=s.x+r(-.4,.4),z=s.z+r(-.4,.4),y=s.y+.08,k=1-s.ember/s.emberFor;
    particles.fire({x,y,z,vx:r(-.15,.15),vy:r(.1,.5+k),vz:r(-.15,.15),size:r(.09,.2)*(1+k),sizeEnd:.03,r:3.4,g:1.1,b:.18,r2:1.8,g2:.2,b2:.02,life:r(.4,1),lift:.2,drag:.6,wind:.5,weak:true});
    if (Math.random()<.35) particles.smoke({x,y:y+.2,z,vx:r(-.1,.1),vy:r(.8,1.5),vz:r(-.1,.1),size:.2,sizeEnd:r(.9,1.5),r:.35,g:.34,b:.33,alpha:.12+.2*k,life:r(1.5,2.8),drag:.4,lift:.3,wind:.7,spin:r(-.5,.5),fadeIn:.15,weak:true});
  }
}
/** One step of everything that moves. */
function live(dt) {
  const {stage,arena,destruct,water,houses,wrecks,effects}=kit,{round,blaze,ride}=game,ended=state==='after' || state==='finished';
  game.clock+=dt;
  if (game.clock<8) pullTrees();
  if (ride.update(dt,matters(),wayOut(dt)) && round.moving) round.arrived();
  if (ended) { // the other crews put out what is left, from the street on both sides
    const {p,rx,rz}=game.plan.stands[round.stand];
    const hot=game.plan.stands[round.stand].view.flatMap(v=>v.seats).filter(s=>s.fire>.12).sort((a,b)=>b.fire-a.fire);
    game.crews.forEach((c,i)=>{
      // Each stays with its fire until that is out, and swings over to the next.
      if (!(c.seat?.fire>.12)) c.seat=hot.find(s=>!game.crews.some(o=>o.seat===s)) ?? null;
      if (!c.seat) return;
      const s=c.seat,side=i%2?-1:1,along=13+i*2,k=c.at?1-Math.exp(-dt*2.2):1,to={x:s.x+s.nx*.2,y:s.y+.2,z:s.z+s.nz*.2};
      c.at=c.at?{x:c.at.x+(to.x-c.at.x)*k,y:c.at.y+(to.y-c.at.y)*k,z:c.at.z+(to.z-c.at.z)*k}:to;
      water.stream(i,{x:p.x-rz*along*side+rx*3.6,y:p.y+1.5,z:p.z+rx*along*side+rz*3.6},c.at,dt);
    });
    if (round.over==='held') kit.people.glad(1);
    for (const s of blaze.seats) {s.ember=0;s.fire=Math.max(s.unit.lost?.12:0,s.fire-dt*(s.unit.lost?.05:.13));}
    for (const u of blaze.units) u.fire=u.seats.reduce((n,s)=>n+s.fire,0);
  } else if (state==='playing' || glide>.6) round.update(dt);
  water.fly(dt,meets,lands);
  for (const j of destruct.jets.slice(0,1)) water.gush(j.x,j.y,j.z,clamp((j.life-j.t)/6,0,1),dt);
  if (state==='playing') soak(dt);
  embers(dt);
  if (!ended) stir(dt);
  if (game.vent && round.danger) game.vent.want=.35+.65*(1-round.danger.left/round.danger.total);
  houses.update(dt);destruct.update(dt);wrecks.update(dt);kit.people.update(dt,stage.camera,blaze,round.over==='lost');
  poseEngine(dt);poseCamera();
  // How much burns within sight, and where: it colours the water and is what is heard.
  let heat=0,x=0,z=0;
  for (const s of blaze.seats) if (s.fire>0) {const w=s.fire/(1+Math.hypot(s.x-ride.eye.x,s.z-ride.eye.z)*.03);heat+=w;x+=s.x*w;z+=s.z*w;}
  game.heat=heat;
  water.update(dt,stage.camera,Math.min(1,heat*.12)*(.25+.75*env.uNight.value));
  effects.update(dt,stage.camera);
  sound.update(dt,{camera:stage.camera,heat,x:heat?x/heat:0,z:heat?z/heat:0,siren:ride.mode==='drive' || state==='after'?1:0,speed:ride.speed,
    lift:ride.mode==='up' || ride.mode==='down'?1:0,k:TENSE[round.phase],playing:state==='playing',hiss:destruct.jets.length?1:0});
  arena.prepare(ride.eye.x,ride.eye.z);
}
/** A ring over a place, at the edge with an arrow when it is out of the picture. */
function ring(p,kind,left) {
  const {camera}=kit.stage;
  V.set(p.x,p.y+.2,p.z).applyMatrix4(camera.matrixWorldInverse);
  const t=Math.tan(FOV*Math.PI/360),depth=Math.max(.1,-V.z),behind=V.z>-.1;
  let x=behind?9*Math.sign(V.x || 1):V.x/(depth*t*camera.aspect),y=behind?0:V.y/(depth*t);
  const off=Math.abs(x)>.93 || Math.abs(y)>.88,turn=Math.atan2(x*camera.aspect,y)*180/Math.PI,k=off?Math.min(.93/Math.max(1e-3,Math.abs(x)),.8/Math.max(1e-3,Math.abs(y))):1;
  return {x:(x*k+1)/2,y:(y*k+1)/2,kind,left,off,turn};
}
/** What the picture says over the play. */
function show(dt) {
  const {round,ride,blaze}=game,w=round.wind,s=Math.sin(ride.yaw),c=Math.cos(ride.yaw),marks=game.plan.stands[round.stand].view.flatMap(v=>v.seats).filter(s=>s.ember>0).map(s=>ring(s,'ember',s.ember/s.emberFor));
  if (round.danger) {marks.push(ring(round.danger,'danger',round.danger.left/round.danger.total));sound.event('warn');}
  // Once there is more than a throw or two can put out, the hydrant is worth one.
  const main=round.phase!=='learn' && round.load>2.4 && !round.moving && game.hydrants.find(h=>!h.open && h.stands.includes(round.stand)),at=main && ring(main,'main',1);
  if (at && !at.off) {marks.push(at);once('hydrant','Hit the hydrant!');}
  if (game.hintFor>0 && (game.hintFor-=dt)<=0) game.hint='';
  const hint=round.begun?game.hint:game.clock<1.2?'':link.hosted?'Throw at the fire':'Point at the fire. Hold, then let go';
  hud.show({progress:round.progress,left:round.left,angle:Math.atan2(w.z*s-w.x*c,w.x*s+w.z*c)*180/Math.PI,strong:Math.hypot(w.x,w.z)>4,hint,marks},dt);
}

// --- states ------------------------------------------------------------------------
function syncTracker() {
  if (state==='playing' && !document.hidden) link.connect();else link.pause();
  sound.setPaused(document.hidden || !['arrival','playing','after','finished','replay'].includes(state));
}
function become(next) {state=next;syncTracker();}
function pause() {
  if (state!=='playing') return;
  become('paused');hud.menu(game.round.tally());
}
function resume() {
  if (state!=='paused' || document.hidden) return;
  hud.hide();become('playing');
}
function finish() {
  const tally=game.round.tally(),{stats}=game.round,rating=rate(tally,stats);
  game.result={tally,stats,rating};
  become('finished');
  hud.finish({tally,stats,rating,verdict:verdict(tally),replay:Boolean(game.highlights.clip)});
  sound.finish(['won','held'].includes(verdict(tally).result));
}
function replay() {
  const clip=game?.highlights.clip;
  if (state!=='finished' || !clip) return;
  const {water,effects,view,arena}=kit;
  hud.hide();hud.cover();
  water.clear();effects.particles.clear();
  playback=createPlayback(clip,{blaze:game.blaze,view,leaves:arena.env.leaves,bucket:game.ride.eye,launch() {water.launch(clip.p,clip.v,clip.size,{seats:clip.seats});sound.event('throw');}});
  changedAt=performance.now();
  become('seeking');
}
function endReplay() {
  if (state!=='replay' && state!=='seeking') return;
  playback.restore();playback=null;kit.water.clear();
  become('finished');hud.hide();hud.endReplay();
}
function playReplay(real) {
  const {stage,water,houses,effects,destruct}=kit,{dt,done}=playback.step(real,stage.camera,water.bombs[0]);
  water.fly(dt,meets,lands);
  houses.update(dt);destruct.update(dt);poseEngine(dt);kit.people.update(dt,stage.camera,game.blaze);
  water.update(dt,stage.camera,Math.min(1,game.heat*.12));effects.update(dt,stage.camera);
  sound.update(dt,{camera:stage.camera,heat:game.heat,x:0,z:0,playing:false});
  hud.scrub(playback.progress);
  if (done) endReplay();
}
/** Again on the same block: what burned or broke is made anew from the world's own data, behind the cover. */
function retry() {
  if (state!=='paused' && state!=='finished') return;
  const {stage:{world},destruct}=kit,{units,stands}=game.plan,keys=new Set(units.map(u=>u.b.tile.key)),home=stands[0].p;
  for (const p of [...units,...(game.plan.felled ?? []),...stands.map(s=>s.p),...destruct.fire.fires]) {const t=world.tileAt(p.x,p.z);if (t) keys.add(t.key);}
  arriving.cut();leaveRound();
  hud.hide();hud.cover();
  destruct.reset();
  for (const key of keys) {const t=world.tiles.get(key);if (t) {t.epoch=-1;world.drop(key);}}
  world.plants?.resetFelled?.();
  world.summon(home.x,home.z);
  survey=null;changedAt=performance.now();start={...start,keys,x:home.x,z:home.z};
  become('restarting');
}
function restarting(now,dt) {
  const {stage,arena}=kit,{world}=stage;
  stage.update(start,dt,true,{x:0,z:0});
  arena.prepare(start.x,start.z,6);
  if (now-changedAt>25000) {open({start:place});return;}
  if (![...start.keys].every(k=>world.tiles.get(k)?.shown) || arena.view.solids.pending) return;
  const plan=look(10);
  if (plan===undefined) return;
  if (!plan) {toSetup('This block could not be rebuilt. Pick another.');return;}
  glide=1;begin(plan);become('playing');hud.reveal();
}
/** A tree that stood between the bucket and the homes was never there: no stump, no trunk to hit. It grows back with the place itself. */
function clearTree(t) {
  for (const c of kit.view.colliders(t.x,t.z,.5)) if (c.type==='cylinder' && !c.gone && /^(tree|saguaro)$/.test(c.kind ?? '') && Math.hypot(c.x-t.x,c.z-t.z)<.5) c.gone=true;
}
/** What is drawn of them goes as soon as it has been planted, which may be a moment after the block was looked over. */
function pullTrees() {
  const {plants}=kit.stage.world;
  for (const t of game.plan.felled ?? []) if (!t.pulled && plants?.fell?.(t.x,t.z,{stump:false,object:false,reach:.6})) t.pulled=true;
}
/** A few milliseconds more of looking the block over; undefined until it is done, then what was found or null. */
function look(ms) {
  const {stage,view,arena,destruct}=kit,end=performance.now()+ms;
  survey ??= {run:kit.survey({world:stage.world,view,arena,destruct,fleet:stage.fleet,random:rng(5),centre,clearTree}),plan:undefined};
  while (survey.plan===undefined && performance.now()<end) {const s=survey.run.next();if (s.done) survey.plan=s.value ?? null;}
  // Open country, or one lone building: the engine is called to the nearest place where several stand together.
  if (survey.plan!==undefined && !centre.moved && (survey.plan?.units.length ?? 0)<3) {
    const to=kit.thickest(kit.homesOf(stage.world));
    centre={x:to?.x ?? 0,z:to?.z ?? 0,moved:true};
    if (to && to.n>(survey.plan?.units.length ?? 0) && Math.hypot(to.x,to.z)>20) {spare=survey.plan;survey=null;return undefined;}
  }
  return survey.plan===null?spare:survey.plan;
}
function loading(now,dt) {
  const {stage,arena,source,rehearse,destruct,water,houses}=kit;
  stage.update(centre,dt,true);
  arena.prepare(centre.x,centre.z,6);
  const p=stage.loading(now,centre);
  if (p.dead) {toSetup(p.note);return;}
  if (!game && p.ready && !stage.world.fresh && !arena.view.solids.pending && [...stage.world.needed(centre.x,centre.z)].every(k=>stage.world.tiles.has(k) || stage.world.failed.has(k))) {
    const plan=look(12);
    if (plan===null) {toSetup('There is nothing to save here. Pick a street with buildings.');return;}
    if (plan) {
      glide=0;begin(plan);
      // Everything the round can draw is made ready while the screen is covered.
      const end=rehearse({stage,destruct,discView:{show() {},broke() {},trail:{add() {}}},ring:1}),mine=warm={done:false,frames:0,end};
      water.warm(true);houses.warm(true);hud.warm(true);
      Promise.resolve(stage.view.warm()).catch(()=>{}).then(()=>{mine.done=true;});
      changedAt=now;
    }
  }
  if (game && !start) {
    poseCamera();kit.people.update(0,stage.camera,game.blaze);stage.draw(dt);
    // Drawn a few times more once all is compiled, so that none of it is met for the first time in play.
    if (warm.done) warm.frames++;
    if (kit.people.ready && (warm.frames>3 || now-changedAt>20000)) {
      warm.end();water.warm(false);houses.warm(false);hud.warm(false);warm=null;
      const {eye:e,yaw}=game.ride;
      start={x:e.x,y:e.y-1,z:e.z,yaw,back:15,up:8};placedAt=now;
    }
  }
  arriving.progress({fraction:start?1:Math.min(.96,p.fraction*(game?.96:.92)),note:game?'':p.ready?'Finding homes to save':p.note});
  arriving.draw(now,dt,{world:stage.world,horizon:stage.horizon,source,start,settling:Boolean(start)});
  if (!start) return;
  poseCamera();stage.draw(dt);
  if (!arriving.ready && now-placedAt<7000) return;
  arriving.leave();become('arrival');
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt=Math.min(.1,Math.max(.001,(now-last)/1000));
  last=now;
  if (!kit || document.hidden || ['setup','building','paused'].includes(state)) return;
  const {stage}=kit;
  stage.tick(now);
  if (state==='loading') {loading(now,dt);return;}
  if (state==='restarting') {restarting(now,dt);if (state!=='playing') return;}
  if (state==='seeking') {
    if (now-changedAt<260) return;
    hud.replay();hud.reveal();become('replay');
  }
  if (state==='replay') playReplay(dt);
  else {
    if (state==='arrival') {
      glide=reduced()?1:Math.min(1,glide+dt/GLIDE);
      arriving.track(stage.camera);
      if (glide===1) become('playing');
    } else if (state==='after' || state==='finished') after+=dt;
    live(dt);
    if (state==='playing' || state==='after') show(dt);
    if (state==='after' && after>5.4) finish();
  }
  stage.update(game.ride.eye,dt,false,{x:0,z:0});
  stage.draw(dt);
}
requestAnimationFrame(frame);

for (const type of ['pointerdown','keydown']) addEventListener(type,sound.unlock,{capture:true});
sound.unlock(); // the launcher may allow it without a gesture
addEventListener('keydown',event=>{
  if (event.code!=='Escape' || event.repeat || /^(INPUT|TEXTAREA)$/.test(event.target.tagName)) return;
  if (state==='paused') resume();
  else if (state==='replay' || state==='seeking') endReplay();
  else if (['building','loading','arrival','restarting'].includes(state)) toSetup();
  else pause();
});
document.addEventListener('visibilitychange',()=>{if (document.hidden) pause();syncTracker();});
addEventListener('pagehide',()=>{pause();link.pause();});
canvas.addEventListener('webglcontextlost',()=>toSetup('The graphics card was reset. Reload to play again.'));
// The kits load while the place is being chosen.
setTimeout(()=>{building ??= build();building.catch(()=>{if (!kit) building=null;});},1200);
const at=params.get('at')?.split(',',3).map(Number);
if (at?.length===2 && withinLower48(...at)) open({start:{lat:at[0],lon:at[1],name:null}});
else if (at) setup.say('This link is outside the lower 48. Pick another location.',true);

if (params.has('qa')) window.fire={setup,link,receive,seen,get kit() {return kit;},get game() {return game;},get state() {return state;},get playback() {return playback;}};
