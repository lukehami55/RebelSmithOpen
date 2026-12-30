// simulator.html?mode=monster — Save the City. A monster walks through the real town toward the building the player chose; what
// they throw brings it down before it gets there. The setup on the map, a flight over the live town (choose.js), then the helicopter and the
// fight in one picture (fight.js). The screens and the player's line are here.
import '../sim.css';
import {loadSettings,TIERS} from '../../settings.js';
import {tierOf} from '../../game/settings.js';
import {computeWorldOrigin,toWorld} from '../../data/geography.js';
import {createMapSource} from '../../game/nav/map-source.js';
import {createArrival} from '../../ui/arrival.js';
import {startFailed} from '../../ui/startup.js';
import {reduced} from '../../ui/dom.js';
import {createSetup} from '../setup.js';
import {el} from '../dom.js';
import {createLink} from '../link.js';
import {readShot} from '../shot.js';
import {clicking} from '../charge.js';
import {BEFORE,createWay} from './approach.js';
import {askApproach} from './ask-approach.js';
import {createCards,createFlyover} from './choose.js';
import {createHand} from './hand.js';
import {createHud} from './hud.js';
import {minutesFor} from './round.js';
import {createSound} from './sound.js';

document.title='Save the City | RebelSmith Simulator';
const params=new URLSearchParams(location.search),settings=loadSettings(params);
const canvas=document.getElementById('scene'),sound=createSound({enabled:settings.sound!=='off'});
const link=createLink(receive),arriving=createArrival({onCancel:()=>toSetup()});
document.body.append(arriving.root);
const cards=createCards();
const setup=createSetup({ball:{name:'Save the City'},title:'Save the City',heading:'Select a building to protect',target:false,plan,onPlay:open,foe:true,extra:[el('h2',{textContent:'Monster'}),cards.node],
  words:{pin:'Protect',hint:'The building the monster is after',find:'Landmark, address or city',play:'Next',ask:'',wait:'',note:'Click a building on the map',near:'',fact:'Route time',drag:'Drag the monster to move its start'}});
const flyover=createFlyover({onPlay:()=>play(),onBack:()=>toSetup()});
const hud=createHud({onPause:pause,onResume:resume,onRetry:retry,onSetup:()=>toSetup(),onReplay:replay,onExitReplay:endReplay});
let state='setup',hourFor,building,stage,arena,source,fight,pins,found,way,pin,name='';
let visit=0,last=0,survey=null,start=null,placedAt=0,rehearsal=null,frames=0,hintAt=0,threw=false,since=0,menu=true,boardedAt=0,minutes=5;
if (!link.hosted || clicking(params)) createHand({canvas,ready:()=>state==='playing',onShot:receive});

async function plan({start:place,from,signal}) {
  loadScene().catch(()=>{}); // the renderer and its effects are fetched while the way is worked out
  const route=await askApproach(place,signal,stage?.world.net,from),time=minutesFor(route.length);
  return {route,path:route.path.map(([lat,lon])=>[lon,lat]),area:route.building?.rings.map(r=>r.map(([lat,lon])=>[lon,lat])),name:route.building?.name || undefined,summary:'',fact:`About ${Math.round(time)} min`};
}
/** The tier this game draws with. A test may change it from the address (with qa): &radius=640&shadows=balanced&ao=Low|off&room=1.5. */
const ROOM=2;
/** The ms a frame the grass may read (blades near a moving eye come over a few frames); no AO is let go before this many s of play. */
const GRASS_MS=4,EASE_AFTER=120;
function tierHere() {
  // On the high tier its town is drawn less far (440 m: the horizon's blocks stand beyond, and the picture is the same) and its
  // shading in corners more cheaply. The ruin of a round's last minute is two thousand draws a frame at 560 m: at 440, on a card of
  // the RTX 3060's kind at 2560x1440, the charge and the end hold their frames (the measures are in the report of 20 December 2026).
  const tier={...TIERS[settings.quality],...(settings.quality==='high'?{radius:440,ao:'Low'}:{})};
  if (params.has('qa')) {
    if (params.has('radius')) tier.radius=Number(params.get('radius'));
    if (params.has('shadows')) tier.shadows=params.get('shadows');
    if (params.has('ao')) tier.ao=params.get('ao')==='off'?false:params.get('ao');
  }
  return tier;
}
/** A cut far away: the grass about the new eye is read over the next frames, unseen for a sixth of a second, and not all in one. */
let seenAt=null,owed=0;
function cutting() {
  if (!stage) return false;
  const p=stage.camera.position,jump=!seenAt || Math.hypot(p.x-seenAt.x,p.y-seenAt.y,p.z-seenAt.z)>20;
  seenAt={x:p.x,y:p.y,z:p.z};
  if (jump) owed=10;
  return owed-->0?5:false;
}
function loadScene() {return Promise.all([import('../stage.js'),import('../arena.js'),import('./fight.js'),import('./light.js')]);}
async function build() {
  const [{createStage},{createArena},{createFight},light]=await loadScene(),base=import.meta.env.BASE_URL;
  // On high the grass is the balanced tier's: the eye is on a roof or a stand, rarely among the blades, and the GPU's time goes to the ruin.
  const made=await createStage({canvas,settings,tier:tierHere(),base,reflects:false,rest:cutting,facades:true,grass:settings.quality==='high'?'balanced':settings.quality});
  made.grass.cap=GRASS_MS;
  arena=createArena(made.world);
  source=createMapSource(made.world);
  fight=await createFight({stage:made,arena,detail:tierOf(settings.quality).detail,quality:settings.quality,base,sound,calm:reduced(),room:Number(params.get('room') ?? ROOM),
    hooks:{round:told,hit:struck,missed,cut:hud.cut,shaken() {hud.say('Hold on!',1.6,'hot');},begin() {hud.begin();become('playing');since=0;hintAt=0;}}});
  hourFor=light.hourFor;
  stage=made;
}

function syncTracker() {
  const live=['boarding','starting','playing'].includes(state) && !document.hidden; // a throw on the way there ends it at once
  if (live) link.connect();else link.pause();
  sound.setPaused(document.hidden || !['choose','boarding','starting','playing','ending','replay'].includes(state));
}
function become(next) {state=next;syncTracker();}

// --- what it says -------------------------------------------------------------------
const WAYS={chest:['Hit the glowing chest!','Fire stopped!'],kneeL:['Hit the glowing knee!','It stumbles!'],kneeR:['Hit the glowing knee!','It stumbles!'],back:['Hit the glowing back!','Direct hit!'],throat:['It charges! Hit the throat!','Stopped it!'],rock:['It grabs the town! Get ready','Blown apart!']};
const opened={id:null,seconds:1};
function told(type,e) {
  if (type==='open') {opened.id=e.id;opened.seconds=e.seconds;hud.say(WAYS[e.id][0],e.seconds,'hot');}
  else if (type==='shut') {if (opened.id===e.id) {opened.id=null;hud.hush(WAYS[e.id][0],'Shoot it down!');}}
  else if (type==='stage' && e.name==='hurl' && e.stage==='air') hud.say('Shoot it down!',e.seconds,'hot');
  else if (type==='temper') hud.say(e.n===1?'Now it is angry!':'Last stand!',3.2);
  else if (type==='reel') hud.say('Choose where it falls',6,'good high');
  else if (type==='lane') {const {under:n,good,kept}=fight.lane;if (n!==undefined) hud.say(kept?'Not on your building! Wait…':!good?`${n===1?'A building':n+' buildings'} there! Wait…`:n?'Least damage here! Throw now':'Clear ground! Throw now',0,good?'good high':'hot high');}
  else if (type==='topple' || type==='ruin') {opened.id=null;hud.say('');become('ending');hud.hide();}
  else if (type==='over') finish(e.result==='won');
}
function struck(out) {hud.struck(out.great);if (out.kind==='open') hud.say(WAYS[out.weak][1],1.8,'good');}
function missed() {if (!opened.id && fight.round.state==='walk') hud.say('Wide!',1.3);}

// --- a round ---------------------------------------------------------------------------
async function open(chosen,route) {
  const id=++visit;
  pins=chosen;found=route;
  become('building');
  hud.hide();setup.show(false);sound.quiet();
  const {lat,lon}=chosen.start,label=chosen.start.name ?? `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  name=shortName(route.building?.name) ?? shortName(chosen.start.name) ?? 'your building';
  // The world is made about the middle of the walk, so that all of it stands and nothing has to come in during the fight.
  const [mlat,mlon]=middleOf(route.path),place={lat:mlat,lon:mlon,name:label};
  arriving.begin(place,{fov:stage?.camera.fov ?? settings.fov});
  try {
    await (building ??= build());
    if (id!==visit) return;
    fight.reset();
    // Unless an hour was asked for, the one whose sun is on the monster's face as it comes.
    if (!params.has('hour')) stage.sky.hour=hourFor(route.path);
    stage.open(place);
    source.open(stage.origin);
    way=createWay(route.path.map(([a,b])=>toWorld(a,b,stage.origin)));minutes=minutesFor(way.length);
    const here=([a,b])=>toWorld(a,b,stage.origin),[x,z]=route.building?here(route.building.at):toWorld(lat,lon,stage.origin);
    pin={x,z,rings:route.building?.rings.map(r=>r.map(here)) ?? null};survey=start=rehearsal=null;frames=0;threw=false;menu=true;
    uneased();become('loading');
  } catch (error) {
    building=null;
    if (id===visit) {toSetup();startFailed(error);}
  }
}
const shortName=text=>text && !/^[-\d., ]+$/.test(text)?text.split(',')[0]:null;
function middleOf(path) {
  const o=computeWorldOrigin(...path[0]),points=path.map(([a,b])=>toWorld(a,b,o)),w=createWay(points),[x,z]=w.point(w.length*.52);
  let best=0,least=Infinity;
  points.forEach(([px,pz],i)=>{const d=Math.hypot(px-x,pz-z);if (d<least) {least=d;best=i;}});
  return path[best];
}
/** The flight over the town, or straight to the same round again. */
function begin() {
  if (menu) {become('choose');flyover.show(name);}
  else become('starting');
}
/** PLAY: the picture goes on from where it is. */
function play() {
  if (state!=='choose') return;
  sound.unlock();flyover.leave();
  menu=false;fight.board(minutes);boardedAt=performance.now();
  become('boarding');
}
/** A throw, a click or a key on the way there: at once at the end of it. The throw is not one of the round's. */
function skip() {
  // The second half of a double click on PLAY, or a ball still rolling, is not meant for it.
  if (state!=='boarding' || performance.now()-boardedAt<900) return;
  fight.skip();become('starting');
}
function retry() {
  if (state!=='paused' && state!=='finished') return;
  arriving.cut();hud.hide();hud.cover();sound.quiet();
  frames=0;uneased();become('restarting');
}
function finish(won) {
  fight.over();
  become('finished');
  hud.finish(won,fight.result);
  sound.finish(won);
}
function replay() {
  if (state!=='finished') return;
  hud.hide();hud.cover();sound.quiet();
  fight.startReplay();
  frames=0;become('seeking');
}
function endReplay() {
  if (state!=='replay' && state!=='seeking') return;
  fight.over();
  become('finished');hud.hide();hud.endReplay();
}
function toSetup(message='') {
  visit++;become('setup');
  sound.quiet();
  arriving.cut();hud.hide();flyover.hide();setup.show(true);
  if (message) setup.say(message,true);
}
const numbers=()=>({hp:fight.round.hp,left:fight.round.left,metres:Math.max(0,way.length-fight.round.s)+BEFORE,name});
function pause() {
  if (state!=='playing') return;
  become('paused');hud.menu(numbers());
}
function resume() {
  if (state!=='paused' || document.hidden) return;
  become('playing');hud.resume();
}
function receive(data) {
  const shot=readShot(data);
  if (shot && state==='boarding' && !document.hidden) {skip();return;}
  if (!shot || state!=='playing' || document.hidden || !fight.launch(shot)) return;
  if (!threw) {threw=true;hud.say('');}
}

for (const type of ['pointerdown','keydown']) addEventListener(type,sound.unlock,{capture:true});
addEventListener('keydown',event=>{
  if (event.repeat || /^(INPUT|TEXTAREA)$/.test(event.target.tagName)) return;
  if (state==='boarding' && ['Escape','Enter','Space'].includes(event.code)) {event.preventDefault();skip();return;}
  if (event.code!=='Escape') return;
  if (state==='paused') resume();
  else if (state==='replay' || state==='seeking') endReplay();
  else if (['building','loading','restarting','choose'].includes(state)) toSetup();
  else pause();
});
document.addEventListener('visibilitychange',()=>{if (document.hidden) pause();syncTracker();});
addEventListener('pagehide',()=>{pause();link.pause();});
canvas.addEventListener('pointerdown',()=>{if (state==='boarding') skip();});
canvas.addEventListener('webglcontextlost',()=>toSetup('The graphics card was reset. Reload to play again.'));

// --- frames -------------------------------------------------------------------------------
const HOME={x:0,z:0},STILL={x:0,z:0};
function loading(now,dt) {
  stage.update(HOME,dt,true);
  arena.prepare(0,0,6);
  const p=stage.loading(now,HOME);
  if (p.dead) {toSetup(p.note);return;}
  let fraction=.9*p.fraction,{note}=p;
  if (!start && p.ready && !stage.world.fresh && !arena.view.solids.pending) {
    survey ??= fight.prepare(way,pin);
    for (const end=performance.now()+9;!survey.done && performance.now()<end;) if (survey.next().done) survey={done:true};
    note='Finding your stand';fraction=.95;
    if (survey.done) {
      if (!rehearsal) {fight.begin(minutes,true);fight.look();rehearsal=fight.rehearse();hud.warm(true);}
      // Then once from every stand, behind the same screen: what is first seen on the ride there is already on the card.
      if (++frames>8+fight.stands) {rehearsal();rehearsal=null;fight.choose();start={...fight.first,back:26,up:15};placedAt=now;}
    }
  }
  arriving.progress({fraction:start?1:Math.min(.97,fraction),note});
  arriving.draw(now,dt,{world:stage.world,horizon:stage.horizon,source,start,settling:Boolean(start)});
  if (rehearsal && frames>8) fight.glance(frames-9);
  if (rehearsal) {fight.destruct.update(dt);fight.effects.update(dt,stage.camera);stage.world.castersDirty=true;} // their shadows' programs too
  if (!rehearsal && !start) return;
  stage.draw(dt);
  if (!start || !arriving.ready && now-placedAt<7000) return;
  hud.warm(false);arriving.leave();begin();
}
/** The town given back behind the cover, and a few frames of it drawn before it is shown again. */
function restarting(dt) {
  if (!frames) {fight.restore();stage.world.plants?.resetFelled?.();fight.begin();fight.look();} // the trees stand again: no stumps
  fight.destruct.update(0);
  arena.prepare(0,0,6);
  stage.update(HOME,dt,true,STILL);stage.draw(dt);
  if (++frames<4 || arena.view.solids.pending && frames<60) return;
  hud.reveal();begin();
}
function marks(now) {
  hud.show(numbers(),now);
  const {id}=opened,w=id && fight.round.spots[id]>0?id==='rock'?fight.hurled.spot:fight.creature.weak().find(q=>q.id===id):null,fall=fight.round.state==='reel'?fight.lane.strike:null;
  const at=w?onScreen(w):null,to=fall?onScreen(fall):null;
  // What flies at the player fills the ring more and more: it opens out with it.
  const near=at && id==='rock'?6.6*stage.camera.projectionMatrix.elements[5]*innerHeight/2/stage.camera.position.distanceTo(w)/(.057*Math.min(innerWidth,innerHeight)):1;
  hud.ring(at && {id,...at,size:Math.max(1,Math.min(5,near))*(id==='rock'?1:fight.round.aim)},w?fight.round.spots[id]/opened.seconds:1);
  // Off the picture's edge it is held to it, so that there is always one.
  hud.sign(to && {x:Math.max(innerWidth*.09,Math.min(innerWidth*.91,to.x)),y:Math.max(innerHeight*.36,Math.min(innerHeight*.94,to.y))},!fight.lane.good);
}
function onScreen(w) {
  const e=stage.camera.matrixWorldInverse.elements,p=stage.camera.projectionMatrix.elements;
  const x=e[0]*w.x+e[4]*w.y+e[8]*w.z+e[12],y=e[1]*w.x+e[5]*w.y+e[9]*w.z+e[13],z=e[2]*w.x+e[6]*w.y+e[10]*w.z+e[14];
  return z>-1?null:{x:(1+x*p[0]/-z)/2*innerWidth,y:(1-y*p[5]/-z)/2*innerHeight};
}
function mix() {
  const r=fight.round,playing=state==='playing',near=1-Math.max(0,way.length-r.s)/way.length;
  return {on:playing || state==='ending' || state==='boarding' || state==='starting',heat:state==='boarding'?.12:playing?Math.min(1,.12+.3*r.temper+.35*near):.3,open:Boolean(opened.id),last:playing && r.state==='reel',
    siren:state==='boarding'?1:state==='choose'?.35:playing?.5:.2,ride:state==='boarding'?.6*fight.rotor:fight.stand.riding?1:0,rotor:state==='replay'?0:fight.rotor,height:40};
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt=Math.min(.1,Math.max(.001,(now-last)/1000));
  last0=last;last=now;
  if (!stage || document.hidden || !['loading','choose','boarding','starting','playing','ending','seeking','replay','restarting'].includes(state)) return;
  stage.tick(now);
  if (state==='loading') {loading(now,dt);return;}
  if (state==='restarting') {restarting(dt);return;}
  let moved=dt;
  if (state==='seeking') {
    const ready=fight.readyReplay();
    if (++frames<4 || !ready && frames<150) return;
    hud.reveal();hud.replay();become('replay');
  }
  if (state==='replay') {
    const shot=fight.replay(Math.min(dt,.05));
    moved=shot.dt;hud.scrub(shot.progress);
    if (shot.done) {endReplay();return;}
  } else moved=fight.update(Math.min(dt,.05));
  if (state==='playing') ease(now-last0,dt);
  if (state==='playing') {
    since+=dt;
    if (!threw && since>1 && !opened.id && now>hintAt) {hintAt=now+6000;hud.say(link.hosted?'Throw at the monster':'Hold and release to throw',5);}
    marks(now);
  }
  sound.update(dt,stage.camera,mix());
  arena.prepare(0,0);
  stage.update(HOME,dt,false,STILL);
  stage.draw(moved);
}
/** Only when the card truly cannot keep up does the ambient occlusion go: never in the first two minutes of a round, and then only
 *  after a tenth of the frames have been late in each of two three-second stretches running (a frame is late at over 20 ms and
 *  half again the shortest of the stretch before, so that a slower screen or a film made a frame at a time does not count). It
 *  fades out over five seconds and stays out for the round (Try Again or a new place brings it back). On an RTX 3060 at 1440p it
 *  costs about 4 ms of a frame whatever its samples, and the ruin of the last minute leaves no room for it there. */
let last0=0,late=0,counted=0,window0=0,easing=0,eased=false,low=Infinity,floor=16.7,over=0;
function ease(gap,dt) {
  const ao=stage?.view.ao;
  if (!ao || since<EASE_AFTER) return;
  if (easing) {easing=Math.max(0,easing-dt/5);ao.configuration.intensity=2.1*easing;if (!easing) ao.enabled=false;return;}
  if (eased) return;
  counted++;low=Math.min(low,gap);if (gap>Math.max(20,floor*1.5)) late++;
  if ((window0+=dt)<3) return;
  over=late>counted*.1?over+1:0;
  if (over>=2) {eased=true;easing=1;}
  window0=late=counted=0;floor=low;low=Infinity;
}
function uneased() {const ao=stage?.view.ao;eased=false;easing=window0=late=counted=over=0;low=Infinity;floor=16.7;if (ao) {ao.enabled=true;ao.configuration.intensity=2.1;}}
requestAnimationFrame(frame);
if (params.has('qa')) window.monster={setup,link,sound,retry,replay,skip,start({minutes:n,skip:now=false}={}) {if (n) minutes=n;play();if (now) {boardedAt=-1e9;skip();}},get stage(){return stage;},get fight(){return fight;},get view(){return arena?.view;},get state(){return state;},get way(){return way;},get pin(){return pin;},get route(){return found;},get opened(){return opened;},get minutes(){return minutes;}};
